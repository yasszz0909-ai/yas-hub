# Yas-Hub Supabase RLS Audit

**Audit date:** 2026-12-14  
**Mode:** Read-only source review and non-mutating metadata inspection. No SQL, migration, policy, or Supabase configuration was changed.

## Executive summary

The workspace SQL defines `public.favorites` with four owner-scoped policies. Owner-provided, read-only SQL Editor results confirm that the live table exists and RLS is enabled, but the live configuration does **not** fully match the local SQL: the live UPDATE policy is missing, `anon`, `authenticated`, and `service_role` have no effective SELECT/INSERT/UPDATE/DELETE table privileges, and all three roles have effective TRUNCATE, TRIGGER, and REFERENCES privileges.

The live query outputs were supplied by the project owner; the agent did not have an authenticated Dashboard session. No live SQL or policy was changed. The results should be interpreted for the project selected in the owner's SQL Editor.

## Inventory

| Resource | Evidence in workspace | Finding |
|---|---|---|
| `public.favorites` | [`supabase/archive/favorites.sql`](../../supabase/archive/favorites.sql) | Only application table defined in the checked-in Supabase SQL. |
| `auth.users` | FK in `favorites.sql` | Referenced as the owner identity table. Supabase-managed; its schema and policies were not audited here. |
| Other tables | `.from(...)` usage under `src/` and SQL-file inventory | None found in the application source. Live tables outside the repository remain unknown. |
| Views | SQL/source search | No view definitions or view queries found in the workspace. Live views remain unknown. |
| Functions / RPC | SQL/source search | No database function definitions or `.rpc(...)` calls found in the workspace. Live functions remain unknown. |
| `SECURITY DEFINER` | SQL/source search | No such definitions found in the workspace. Live functions remain unknown. |

### Table shape and relationships from source SQL

`public.favorites` is defined with:

- `id uuid` primary key, defaulting to `gen_random_uuid()`.
- `user_id uuid NOT NULL REFERENCES auth.users` (the script does not specify an `ON DELETE` action).
- `mini_app_id text NOT NULL`.
- `created_at timestamptz NOT NULL`, defaulting to UTC `now()`.
- A unique constraint on `(user_id, mini_app_id)`.
- No declared foreign key from `mini_app_id` to a mini-app table; none is defined in this workspace.

## RLS and policy review

The following describes the SQL file only. It is **not proof** of deployed state.

| Operation | Policy in `favorites.sql` | Predicate | Role declaration | Source-level assessment |
|---|---|---|---|---|
| SELECT | `Users can view own favorites` | `USING (auth.uid() = user_id)` | No `TO` clause; PostgreSQL default is `PUBLIC` | Restricts matching rows to the caller's user ID. |
| INSERT | `Users can insert own favorites` | `WITH CHECK (auth.uid() = user_id)` | No `TO` clause; default `PUBLIC` | Prevents inserting a row owned by another user, if the policy is active. |
| UPDATE | `Users can update own favorites` | `USING (auth.uid() = user_id)` and `WITH CHECK (auth.uid() = user_id)` | No `TO` clause; default `PUBLIC` | Restricts both the row being changed and its resulting owner. |
| DELETE | `Users can delete own favorites` | `USING (auth.uid() = user_id)` | No `TO` clause; default `PUBLIC` | Restricts deletions to matching owner rows. |

The table definition makes `user_id` non-null. Under normal Supabase semantics, `auth.uid()` is null for an unauthenticated request, so equality does not authorize anonymous access. Nevertheless, the policies are not explicitly limited to `authenticated`; using `TO authenticated` is a possible least-privilege improvement after confirming the deployed policies and desired behavior.

### Access paths found in application code

- Browser operations use the public Supabase client in [`src/lib/supabase/favorites.client.ts`](../../src/lib/supabase/favorites.client.ts), including SELECT, INSERT, and DELETE.
- Server operations use the cookie-backed server client in [`src/lib/supabase/favorites.server.ts`](../../src/lib/supabase/favorites.server.ts), with queries also filtered to the current user.
- Both clients are constructed with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in [`src/lib/supabase/client.ts`](../../src/lib/supabase/client.ts) and [`src/lib/supabase/server.ts`](../../src/lib/supabase/server.ts).
- The client-side favorite toggle derives `user_id` from the current authenticated user. RLS remains necessary because browser code and request payloads are user-controlled.

No service-role key reference was found in the checked application source, SQL directory, or Next configuration. A safe environment-name check found the standard service-role environment variables absent from the current process; **no values were printed**. The `NEXT_PUBLIC_` URL and anon key are intentionally public client configuration, not service-role credentials. This does not rule out an unreferenced secret stored under an unknown variable name or elsewhere outside the inspected files.

## Findings by risk

### Important — effective DML privileges are absent for application roles

The owner-provided `has_table_privilege` result is `false` for SELECT, INSERT, UPDATE, and DELETE for `anon`, `authenticated`, and `service_role`. The `role_table_grants` result listed only REFERENCES, TRIGGER, and TRUNCATE for these roles. This means the checked roles currently lack effective table-level access for the application's favorite queries; if these results are from the intended project, favorite operations through the Supabase API are expected to fail at the database privilege layer.

**Status: GAGAL for application-role DML privilege availability, based on the provided live query results.** Actual PostgREST requests were not performed. No GRANT statement was run.

### High — `anon` and `authenticated` have TRUNCATE and TRIGGER privileges

The owner-provided effective-privilege query returned `true` for TRUNCATE, TRIGGER, and REFERENCES for `anon`, `authenticated`, and `service_role`. RLS does not protect `TRUNCATE`; if a SQL execution path can run that operation as `anon` or `authenticated`, it could remove all rows in `favorites`. The TRIGGER privilege is also broader than required for ordinary favorites API operations. The returned metadata confirms the grants, but does not by itself prove a reachable PostgREST/RPC path that can execute DDL or TRUNCATE. Live functions and API behavior were not inspected.

**Status: GAGAL for least-privilege grants; direct exploitability via the exposed API is BELUM DIKETAHUI.** No database change was made.

### Important — live UPDATE policy is missing

The live `pg_policies` output contains SELECT, INSERT, and DELETE only. The local SQL also defines `Users can update own favorites`; that policy is absent from the returned live policy list. Its absence is restrictive (it does not enable cross-user updates), but the live policy set does not match local SQL.

**Status: GAGAL for parity with local SQL.** No policy was changed.

### Low — policies are not explicitly scoped to `authenticated`

All three live policies target `public` (PostgreSQL's `PUBLIC` role), matching the local SQL's omitted `TO` clause. The live SELECT/INSERT/DELETE predicates match the owner checks in the local SQL. `anon` has neither superuser nor `BYPASSRLS` status; its effective DML privileges are also false. If privileges are later granted, the owner predicates are still necessary to keep anonymous requests from accessing rows.

**Status: LULUS for the returned live policy expressions and role metadata; live API behavior was not tested.** No database change was made.

### No confirmed cross-user access path in reviewed code

The SQL predicates and application query filters both use the current user's ID. No service-role usage, view, or RPC bypass was found in the reviewed source.

**Status: LULUS for the reviewed source-level owner predicates; BELUM DIKETAHUI for live cross-user behavior and uninspected database objects.**

## Documentation consistency

The setup guide previously described three favorites policies, while [`supabase/archive/favorites.sql`](../../supabase/archive/favorites.sql) defines four, including UPDATE. [`SUPABASE_SETUP.md`](../../SUPABASE_SETUP.md) has now been corrected to list SELECT, INSERT, UPDATE, and DELETE, matching the local SQL. This documentation correction does not prove which statements have been applied to the live project.

## Stage 5B live verification

The following results came from SELECT-only catalog queries run by the project owner in Supabase SQL Editor. The agent's own Dashboard session was unauthenticated, so the selected project could not be independently confirmed. No live SQL, migration, or policy change was attempted.

| Live check | Status | Evidence |
|---|---|---|
| `public.favorites` exists | LULUS | `pg_class` query returned the public table. |
| RLS enabled | LULUS | `relrowsecurity = true`. |
| FORCE RLS | LULUS: disabled, matching local SQL | `relforcerowsecurity = false`; local SQL enables but does not force RLS. |
| Live SELECT policy | LULUS for local parity | `Users can view own favorites`, permissive, role `public`, `USING (auth.uid() = user_id)`. |
| Live INSERT policy | LULUS for local parity | `Users can insert own favorites`, permissive, role `public`, `WITH CHECK (auth.uid() = user_id)`. |
| Live DELETE policy | LULUS for local parity | `Users can delete own favorites`, permissive, role `public`, `USING (auth.uid() = user_id)`. |
| Live UPDATE policy | GAGAL for local parity | No UPDATE policy returned; the local SQL defines one with owner-scoped `USING` and `WITH CHECK`. |
| Additional policies | LULUS: none returned | The `pg_policies` result contained only the three policies listed above. |
| Anonymous row-level SELECT/INSERT/DELETE | LULUS for current metadata, with API behavior untested | SELECT/INSERT/DELETE DML privileges are false for `anon`; the corresponding live policies also require `auth.uid() = user_id`. |
| Anonymous TRUNCATE / TRIGGER grants | GAGAL for least privilege | Owner-provided `has_table_privilege` returned true for both; RLS does not protect TRUNCATE. Reachable SQL/API execution path was not tested. |
| Per-user access constrained by `auth.uid()` | LULUS for active SELECT/INSERT/DELETE policies | Returned live expressions match owner-scoped predicates; no UPDATE policy exists. |
| Authenticated effective DML privileges | GAGAL: no DML privileges returned | `has_table_privilege` returned false for all four operations for `authenticated`. |
| `anon` / `authenticated` bypass RLS | LULUS | Owner-provided `pg_roles` output showed `rolsuper = false` and `rolbypassrls = false` for both roles. |
| `service_role` bypass RLS | LULUS: privileged role metadata confirmed | `rolbypassrls = true`. This role bypasses RLS, but the effective DML privilege query returned false and no service-role use was found in reviewed application source. Keep its credentials server-only. |
| Effective grants for application roles | GAGAL for DML availability | `has_table_privilege` returned false for all four DML operations for `anon`, `authenticated`, and `service_role`; the grants listing showed only REFERENCES, TRIGGER, and TRUNCATE. |
| Effective TRUNCATE / TRIGGER / REFERENCES grants | GAGAL for least privilege | Owner-provided `has_table_privilege` returned true for all three privileges for `anon`, `authenticated`, and `service_role`. RLS does not constrain TRUNCATE; an exposed SQL execution path was not established. |

## Not verified

- Whether the owner-run SQL Editor was connected to the intended Yas-Hub project; the project identity was not included in the output.
- Actual PostgREST requests and cross-user behavior using live anonymous and authenticated sessions.
- Whether additional tables, views, triggers, or functions exist in the live database outside this repository.
- Direct browser/password-manager autofill behavior still requires verification in the owner's browser profile.

## Recommended next steps

1. Have the project owner urgently review why `anon` and `authenticated` have TRUNCATE/TRIGGER grants, and why all application roles lack DML grants. Do not apply changes without explicit approval.
2. Review the missing UPDATE policy against the intended design, then test the favorites API using a normal authenticated test account only after owner-approved database corrections.
3. Keep `service_role` credentials server-only because its role has `BYPASSRLS`.
4. The setup guide's local policy count is now aligned with `favorites.sql`; this does not assert live schema parity.

## Stage 5C remediation plan

**Scope:** planning only. No database, policy, grant, schema, data, or application source was changed. Live metadata below is based on the owner-provided SQL Editor results; the selected project could not be independently confirmed.

### Current application access requirements

| Operation | Source path | SQL operation | Expected Supabase role |
|---|---|---|---|
| Read favorite status | [`src/components/dashboard/MiniAppCard.tsx`](../../src/components/dashboard/MiniAppCard.tsx) calls `isFavoriteClient`; the helper selects from favorites | SELECT | `authenticated` for a signed-in user |
| Toggle an existing favorite | [`src/lib/supabase/favorites.client.ts`](../../src/lib/supabase/favorites.client.ts), called by `MiniAppCard` | SELECT to find row, then DELETE by `id` | `authenticated` |
| Add a favorite | Same toggle helper | INSERT `{ user_id: user.id, mini_app_id }` | `authenticated` |
| Render favorites page | [`src/app/favorit/page.tsx`](../../src/app/favorit/page.tsx) calls `getFavoritesServer` | SELECT | `authenticated` via the user's Supabase session cookie |

`MiniAppCard` only reaches the client helpers after the UI is used; both client helpers check `auth.getUser()` and return without a database query if there is no user. The favorites page redirects to `/login` without a user. The client and server Supabase factories use the public anon key; a valid user's JWT makes the PostgREST role `authenticated`. No service-role client, `.update(...)`, or `.rpc(...)` call was found in the reviewed application source. `getFavoritesClient` and `isFavoriteServer` are defined but have no call sites in the reviewed source search.

**UPDATE is not currently required by the feature.** The current UI adds and removes favorites; it does not update a row. Do not grant UPDATE or add a live UPDATE policy solely to match the unused policy in `supabase/archive/favorites.sql`. After owner review, align that local SQL file with the actual feature requirements in a later approved change.

### Live state and implications

- RLS is enabled, and `FORCE RLS` is disabled. This matches the local table setup. `anon` and `authenticated` are not superusers and do not have `BYPASSRLS`; `service_role` does have `BYPASSRLS`.
- Live SELECT, INSERT, and DELETE policies target `public` and check `auth.uid() = user_id` in the relevant `USING`/`WITH CHECK` expression. The live UPDATE policy is absent.
- Effective table SELECT/INSERT/UPDATE/DELETE privileges were reported false for all three roles. On these results, normal application favorite reads and writes are expected to fail at the table privilege layer. Existing helper fallbacks can make read errors look like an empty favorites list.
- Effective TRUNCATE, TRIGGER, and REFERENCES privileges were reported true for all three roles. This is a confirmed least-privilege concern, but does **not** by itself prove a callable API path for arbitrary SQL. `TRUNCATE` is not protected by RLS; the existence and reachability of live functions/triggers must be reviewed separately.
- The source of these grants is **BELUM DIKETAHUI**. The earlier query identified effective privileges, not the grantor/ACL entry, role-membership path, or default-privilege rule that produced them.

### Read-only diagnostics to identify privilege sources

These queries are examples for the project owner to run and review. They were **not run by the agent**.

Inspect the current table ACL and grantor (including an ACL entry for `PUBLIC`):

```sql
SELECT n.nspname AS schema_name,
       c.relname AS table_name,
       pg_get_userbyid(c.relowner) AS table_owner,
       CASE
         WHEN acl.grantee = 0 THEN 'PUBLIC'
         ELSE pg_get_userbyid(acl.grantee)
       END AS grantee,
       pg_get_userbyid(acl.grantor) AS grantor,
       acl.privilege_type,
       acl.is_grantable
FROM pg_class AS c
JOIN pg_namespace AS n ON n.oid = c.relnamespace
CROSS JOIN LATERAL aclexplode(
  COALESCE(c.relacl, acldefault('r', c.relowner))
) AS acl
WHERE n.nspname = 'public'
  AND c.relname = 'favorites'
  AND c.relkind IN ('r', 'p')
ORDER BY grantee, acl.privilege_type;
```

Inspect direct and transitive role-membership paths for the API roles:

```sql
WITH RECURSIVE role_paths(start_role, granted_role, path) AS (
  SELECT m.member,
         m.roleid,
         ARRAY[m.member, m.roleid]::oid[]
  FROM pg_auth_members AS m
  WHERE m.member IN (
    SELECT oid FROM pg_roles
    WHERE rolname IN ('anon', 'authenticated', 'service_role')
  )
  UNION ALL
  SELECT rp.start_role,
         m.roleid,
         rp.path || m.roleid
  FROM role_paths AS rp
  JOIN pg_auth_members AS m ON m.member = rp.granted_role
  WHERE NOT m.roleid = ANY(rp.path)
)
SELECT pg_get_userbyid(start_role) AS starting_role,
       pg_get_userbyid(granted_role) AS inherited_role,
       array_to_string(ARRAY(
         SELECT pg_get_userbyid(path_role.role_oid)
         FROM unnest(path) AS path_role(role_oid)
       ), ' -> ') AS membership_path
FROM role_paths
ORDER BY starting_role, membership_path;
```

This lists membership paths; interpret them using the database version's role-inheritance options. The effective `has_table_privilege` results remain the check for what each role can do now.

Inspect default ACL rules for public-schema tables (these affect future objects, not the existing table's ACL):

```sql
SELECT pg_get_userbyid(d.defaclrole) AS default_owner,
       COALESCE(n.nspname, '<global>') AS schema_name,
       CASE
         WHEN acl.grantee = 0 THEN 'PUBLIC'
         ELSE pg_get_userbyid(acl.grantee)
       END AS grantee,
       pg_get_userbyid(acl.grantor) AS grantor,
       acl.privilege_type,
       acl.is_grantable
FROM pg_default_acl AS d
LEFT JOIN pg_namespace AS n ON n.oid = d.defaclnamespace
CROSS JOIN LATERAL aclexplode(d.defaclacl) AS acl
WHERE d.defaclobjtype = 'r'
  AND (d.defaclnamespace = 0 OR n.nspname = 'public')
ORDER BY default_owner, schema_name, grantee, acl.privilege_type;
```

The table ACL identifies the current direct ACL entries and grantors; membership paths identify possible inherited grants. Current default ACLs do not prove which defaults were in effect when this table was created, so historical attribution may require migration or database audit logs.

Inventory live triggers on this table and public functions executable by API roles. Review function definitions securely in the Dashboard; do not paste code containing secrets into reports.

```sql
SELECT t.tgname AS trigger_name,
       t.tgenabled AS enabled_state,
       pn.nspname AS function_schema,
       p.proname AS function_name,
       p.prosecdef AS security_definer
FROM pg_trigger AS t
JOIN pg_proc AS p ON p.oid = t.tgfoid
JOIN pg_namespace AS pn ON pn.oid = p.pronamespace
WHERE t.tgrelid = 'public.favorites'::regclass
  AND NOT t.tgisinternal
ORDER BY t.tgname;
```

```sql
SELECT n.nspname AS function_schema,
       p.proname AS function_name,
       pg_get_function_identity_arguments(p.oid) AS arguments,
       l.lanname AS language,
       p.prosecdef AS security_definer,
       has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_can_execute,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_can_execute
FROM pg_proc AS p
JOIN pg_namespace AS n ON n.oid = p.pronamespace
JOIN pg_language AS l ON l.oid = p.prolang
WHERE n.nspname = 'public'
  AND p.prokind = 'f'
ORDER BY p.proname, arguments;
```

Check whether the runtime roles can use the `public` schema; grant table privileges alone are not sufficient if schema USAGE is absent.

```sql
SELECT role_name,
       has_schema_privilege(role_name, 'public', 'USAGE') AS can_use_public_schema
FROM (VALUES ('anon'), ('authenticated'), ('service_role')) AS roles(role_name)
ORDER BY role_name;
```

### Proposed least-privilege target

Subject to owner confirmation of the correct project and ACL source:

- Grant `USAGE` on schema `public` to `authenticated` only if a read-only `has_schema_privilege` check shows it is missing.
- Grant table SELECT, INSERT, and DELETE to `authenticated`, because these are the only operations the signed-in feature uses.
- Grant no table DML to `anon` or `service_role` for this application feature.
- Revoke unnecessary table TRUNCATE, TRIGGER, and REFERENCES privileges from `PUBLIC`, `anon`, `authenticated`, and `service_role`, including the actual inherited/default source if diagnostics show one.
- Scope the existing SELECT/INSERT/DELETE policies to `authenticated`; keep the owner checks. Do not add UPDATE unless an update feature is designed and reviewed.
- Keep RLS enabled. `FORCE RLS` is not required for the current `anon`/`authenticated` roles; it does not constrain roles with `BYPASSRLS` and may affect owner-maintenance tasks.

### Proposed SQL for owner review only — DO NOT RUN as part of this stage

Run only after identifying the grant source, verifying the target project, and approving the impact. This example assumes the grants are direct table ACL entries and that no separate maintenance client requires the removed privileges.

```sql
BEGIN;

REVOKE ALL PRIVILEGES ON TABLE public.favorites
  FROM PUBLIC, anon, authenticated, service_role;

GRANT SELECT, INSERT, DELETE ON TABLE public.favorites
  TO authenticated;

ALTER POLICY "Users can view own favorites"
  ON public.favorites
  TO authenticated
  USING (auth.uid() = user_id);

ALTER POLICY "Users can insert own favorites"
  ON public.favorites
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

ALTER POLICY "Users can delete own favorites"
  ON public.favorites
  TO authenticated
  USING (auth.uid() = user_id);

COMMIT;
```

This proposal intentionally does not create an UPDATE policy or grant UPDATE. It does not repair inherited privileges or default ACLs unless their actual source is separately addressed. Do not apply a blanket revoke to other objects or schemas.

### Risks, prerequisites, and verification plan

1. **Before any change:** confirm the selected project, current table owner, ACL/grantor output, membership paths, default privileges, schema USAGE, and whether an external maintenance process relies on TRIGGER/REFERENCES/TRUNCATE. Inventory live triggers and executable functions without assuming those privileges are exploitable.
2. **Availability impact:** current DML privileges are false for all tested API roles. Favorites reads/writes may fail; the application can display an empty list on read errors. Test the actual endpoint only after an approved grant change.
3. **Security impact:** RLS controls row-level SELECT/INSERT/UPDATE/DELETE, not TRUNCATE. A role with TRUNCATE is risky if it can reach SQL execution, but the live API path is not yet demonstrated. `service_role` bypasses RLS by role attribute; never expose its credential.
4. **Post-change metadata checks:** verify RLS remains enabled; `anon` has no table DML/TRUNCATE/TRIGGER/REFERENCES; `authenticated` has only SELECT/INSERT/DELETE; `service_role` has no favorites table grants unless a separately approved server feature requires them; policies target only `authenticated` and retain `auth.uid() = user_id`; no UPDATE policy exists for the current feature.
5. **Post-change behavior checks:** with an owner-controlled test account, read an empty list, insert a favorite, read it back, and delete it. Confirm an attempt to insert another user's `user_id` is rejected and an anonymous read/write is denied. Do not test TRUNCATE against production data.
6. **Local SQL alignment:** after owner approval, remove the unused UPDATE policy from `supabase/archive/favorites.sql` and update its setup documentation, or keep it only if a reviewed feature later requires UPDATE. No such local source change was made here.

**Stage 5C status:** plan and SQL proposal documented; root cause/source of the existing ACL grants and direct API exploitability remain **BELUM DIKETAHUI** pending the read-only diagnostics above. No database or application changes were applied.

## Stage 5D final validation

### Application-path review

The current source review confirms:

- `MiniAppCard` reads favorite status with SELECT and toggles by SELECT followed by DELETE or INSERT.
- `/favorit` uses a cookie-backed server client to SELECT rows after confirming a signed-in user.
- Client/server Supabase factories use the public anon key; a signed-in user's JWT is the `authenticated` PostgREST role. Unauthenticated helper calls return before querying, and `/favorit` redirects guests to `/login`.
- No Favorites UPDATE call, `.rpc(...)` call, `route.ts` API handler, or TRUNCATE/CREATE TRIGGER SQL was found in the reviewed `src/` and `supabase/` paths. The `logout` server action only calls Supabase Auth `signOut()`.
- There is no service-role client in the reviewed application source.

Thus, the application itself currently needs only authenticated SELECT, INSERT, and DELETE. No in-repository application path was found that would use the reported TRUNCATE/TRIGGER/REFERENCES privileges. This does not rule out dashboard-created RPC functions, external consumers, or a separately deployed function.

### Remediation SQL validation

The Stage 5C proposal is **conditionally appropriate, not ready to execute**:

- `REVOKE ALL PRIVILEGES` followed by `GRANT SELECT, INSERT, DELETE TO authenticated` describes the desired direct table ACL for the current app, and changing the three existing policies to `TO authenticated` preserves their owner predicates.
- The proposal assumes direct ACL entries. It will not remove privileges inherited through another role, and it does not change default ACLs. The ACL/grantor, membership, and default-privilege queries must identify the actual source first.
- The broad revoke can affect unrelated maintenance consumers of this table. Confirm the selected project, ACL source, owner, and external dependencies first.
- No UPDATE grant or policy should be added for the current feature. The unused UPDATE policy in local `supabase/archive/favorites.sql` should be reconciled in a separately approved source change.
- Keep `FORCE RLS` unchanged for now; it does not constrain `BYPASSRLS` roles and is not required for the current `authenticated` role.

**Status: LULUS as a least-privilege design subject to ACL-source verification and owner approval; SQL was not run.**

### Proven and unresolved

| Question | Status | Result |
|---|---|---|
| Does checked-in app code need only SELECT/INSERT/DELETE? | LULUS | Reviewed call sites use only these operations. |
| Is there an in-repository API/RPC path using the extra privileges? | LULUS for reviewed source | No route handler, `.rpc(...)`, or raw SQL path found in the searched source. |
| Is there a live direct grant to `PUBLIC` or a specific grantor? | BELUM DIKETAHUI | The owner-provided results show effective privileges but not ACL entries/grantors. |
| Are privileges inherited through role membership? | BELUM DIKETAHUI | Membership-chain results have not been supplied. |
| Did default privileges create or may they recreate the grants? | BELUM DIKETAHUI | No `pg_default_acl` result. Current defaults alone may not establish historical origin. |
| Are there live triggers or callable RPC/security-definer functions that expose a path? | BELUM DIKETAHUI | No live trigger/function inventory or API request test. The grant alone is not proof of exploitability. |
| Is the Stage 5C SQL safe to apply as written now? | GAGAL / NOT READY | It assumes direct ACLs and could affect other consumers; identify grant sources and dependencies first. |

### Manual browser/password-manager verification

1. Log out of Yas-Hub.
2. Open `/login` and `/signup`; check whether email or password fields are already populated. Do not copy, save, or send password values.
3. Repeat in an Incognito window using the same project URL.
4. If fields are populated only in the normal profile, check that browser's password manager/autofill settings. This test has not been performed in the owner's browser profile.

### Stage 5D status

Application paths and the intended minimum access were validated from source. The direct/inherited/default source of the live privileges and any live RPC/trigger path remain **BELUM DIKETAHUI** because the relevant read-only catalog results were not provided and the agent has no authenticated Supabase Dashboard session. No database or source changes were made.
