# FINAL SUPABASE MIGRATION GUIDE

**Project:** Yas-Hub MultiApp  
**Migration File:** `supabase/archive/security-final.sql`  
**Version:** 1.0 (Final)  
**Date:** 2026-12-18  
**Target:** Supabase Production (Owner/Service Role)

> **Berkas ini sudah pindah ke arsip.** Panduan disimpan sebagai catatan prosedur lama. Untuk pemasangan baru, jalankan migrasi berurutan di `supabase/migrations/` sesuai `README.md`, bukan berkas arsip.

---

## 1. OVERVIEW

This guide documents the complete manual execution and verification procedure for the Yas-Hub MiniApp Registry and Admin Center database security migration.

**Migration File:** `supabase/archive/security-final.sql` (v1.0 Final)  
**Target Environment:** Supabase Production  
**Required Role:** Owner or Service Role (via Supabase Dashboard → SQL Editor)  
**Estimated Execution Time:** < 30 seconds

---

## 2. PRE-MIGRATION CHECKLIST

### 2.1 Required Access
- [ ] **Supabase Dashboard** access with **Owner** or **Service Role** permissions
- [ ] **SQL Editor** access in Supabase Dashboard
- [ ] **Read access** to `auth.users` table (for bootstrap verification)

### 2.2 Pre-Migration Verification
- [ ] Confirm `yasszz0909@gmail.com` has logged in via Google OAuth at least once
- [ ] Verify email is confirmed: `SELECT email_confirmed_at FROM auth.users WHERE email = 'yasszz0909@gmail.com';` → must not be null
- [ ] Backup current database (Supabase Dashboard → Database → Backups → Create backup)
- [ ] Review migration file: `supabase/archive/security-final.sql` (read completely)

### 2.3 Environment
- [ ] No active deployments in progress
- [ ] No other team members running migrations
- [ ] Staging environment available for verification (optional but recommended)

---

## 3. MIGRATION EXECUTION

### 3.1 Execute Migration

1. Open **Supabase Dashboard** → **SQL Editor**
2. Click **New Query**
3. Copy **entire contents** of `supabase/archive/security-final.sql`
4. Paste into SQL Editor
5. Click **Run** (or press Ctrl+Enter)

### 3.2 Expected Output
- No errors
- Notice: `Pre-flight checks passed. All existing tables have compatible schemas.`
- All tables, functions, policies, triggers, indexes, seed data, and grants created/updated

### 3.3 If Errors Occur
| Error Type | Action |
|------------|--------|
| Pre-flight schema mismatch | **DO NOT FORCE**. Compare existing schema with requirements. Create separate repair script. |
| Duplicate policy/trigger | Re-run migration (idempotent) |
| Slug conflict in seed | Resolve manually: delete/rename conflicting MiniApp, then re-run seed block |
| Function/trigger already exists | Migration is idempotent - safe to re-run |

---

## 4. POST-MIGRATION VERIFICATION

### 4.1 Schema Verification

Run each query and confirm expected results:

#### 4.1.1 Tables Exist
```sql
SELECT tablename, rowsecurity, forcerowsecurity
FROM pg_tables
WHERE schemaname = 'public' 
  AND tablename IN ('profiles', 'mini_apps', 'admin_audit_logs');
```
**Expected:** All three tables listed, `rowsecurity = t`, `forcerowsecurity = t`

#### 4.1.2 Columns & Constraints
```sql
-- Profiles
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'profiles'
ORDER BY ordinal_position;

-- Verify FK to auth.users
SELECT c.conname, c.contype, pg_get_constraintdef(c.oid)
FROM pg_constraint c
JOIN pg_class t ON t.oid = c.conrelid
JOIN pg_namespace n ON n.oid = c.conrelid
WHERE n.nspname = 'public' AND c.conrelid = 'profiles'::regclass;
```

#### 4.1.3 Functions
```sql
SELECT routine_name, security_type, routine_definition
FROM information_schema.routines
WHERE routine_schema = 'public' 
  AND routine_name IN ('is_admin', 'profiles_protect_role_column', 'update_mini_apps_updated_at');
```
**Expected:**
- `is_admin`: `security_type = DEFINER`, no `current_user` in definition
- `profiles_protect_role_column`: `security_type = INVOKER`
- `update_mini_apps_updated_at`: `security_type = DEFINER`

#### 4.1.4 Triggers
```sql
SELECT trigger_name, event_manipulation, event_object_table, action_timing
FROM information_schema.triggers
WHERE trigger_schema = 'public'
  AND trigger_name IN ('trigger_profiles_protect_role', 'trigger_update_mini_apps_updated_at');
```

#### 4.1.5 RLS Policies
```sql
SELECT schemaname, tablename, policyname, cmd, roles, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;
```
**Expected policies:**
- `profiles`: 4 policies (view own, update own, insert user, admin all)
- `mini_apps`: 2 policies (public read active, admin all)
- `admin_audit_logs`: 2 policies (admin read, admin insert with admin_user_id check)

#### 4.1.6 Triggers
```sql
SELECT trigger_name, event_manipulation, event_object_table, action_timing
FROM information_schema.triggers
WHERE trigger_schema = 'public';
```
**Expected:** `trigger_profiles_protect_role` (BEFORE UPDATE on profiles), `trigger_update_mini_apps_updated_at` (BEFORE UPDATE on mini_apps)

#### 4.1.7 Seed Data
```sql
SELECT id, slug, name, implementation_status, availability_status
FROM public.mini_apps
ORDER BY sort_order;
```
**Expected:** `weather` (planned/coming-soon), `file-converter` (implemented/active)

#### 4.1.7 Privileges
```sql
-- Function privileges
SELECT grantee, privilege_type
FROM information_schema.routine_privileges
WHERE routine_schema = 'public' 
  AND routine_name IN ('is_admin', 'profiles_protect_role_column', 'update_mini_apps_updated_at');

-- Table privileges
SELECT grantee, table_name, privilege_type
FROM information_schema.table_privileges
WHERE table_schema = 'public' 
  AND table_name IN ('profiles', 'mini_apps', 'admin_audit_logs');
```

---

## 5. ADMIN BOOTSTRAP PROCEDURE

### 5.1 Prerequisites
- [ ] Migration executed successfully
- [ ] `yasszz0909@gmail.com` has logged in via Google OAuth
- [ ] Email verified (`email_confirmed_at` NOT NULL)
- [ ] Access to Supabase Dashboard → SQL Editor as **Owner** or **Service Role**

### 5.2 Bootstrap Steps

#### Step 1: Find Admin UUID
```sql
SELECT id, email, email_confirmed_at, created_at
FROM auth.users
WHERE email = 'yasszz0909@gmail.com';
```
**Validation:**
- Exactly 1 row returned
- `email_confirmed_at` IS NOT NULL
- Copy the `id` (UUID)

#### Step 2: Ensure Profile Exists
```sql
-- Check if profile exists
SELECT id, role, full_name, created_at
FROM public.profiles
WHERE id = '<UUID_FROM_STEP_1>';
```

**If profile exists:** Confirm `role = 'user'`, proceed to Step 3.

**If profile does NOT exist:** Create it:
```sql
INSERT INTO public.profiles (id, role, full_name, created_at, updated_at)
VALUES ('<UUID>', 'user', 'Full Name from Google', now(), now())
ON CONFLICT (id) DO NOTHING;
```

#### Step 3: Grant Admin Role (RUN AS OWNER/SERVICE ROLE)
```sql
UPDATE public.profiles
SET role = 'admin', updated_at = now()
WHERE id = '<UUID>'
  AND role = 'user';  -- Safety: only upgrade from user
```

**Why this works:** The `profiles_protect_role_column` trigger runs with `SECURITY INVOKER`. In Supabase SQL Editor as Owner/Service Role, `current_user = 'postgres'`, so the trigger allows the role change.

#### Step 4: Verify
```sql
SELECT id, role, updated_at
FROM public.profiles
WHERE id = '<UUID>';
```
**Expected:** `role = 'admin'`

---

## 6. POST-BOOTSTRAP VERIFICATION

### 6.1 Application Access Test
1. Log in to Yas-Hub as `yasszz0909@gmail.com` (Google OAuth)
2. Visit `/admin` → Should show Admin Overview
3. Visit `/admin/mini-apps` → Should show CRUD interface
4. Visit `/admin/audit-logs` → Should show audit log viewer
4. Test API: `GET /api/admin/mini-apps` → Returns JSON (not 401)

### 6.2 Normal User Security Test
1. Create new Google account (or use test account)
2. Log in to application
3. Verify:
   - `/admin` → Redirects to `/login?next=/admin`
   - `/api/admin/mini-apps` → Returns 401 Unauthorized
   - `/api/admin/audit-logs` → Returns 401 Unauthorized
3. Attempt role escalation:
   ```sql
   -- As normal user (via app or SQL with user session)
   UPDATE public.profiles SET role = 'admin' WHERE id = auth.uid();
   -- Expected: ERROR: Cannot modify role column. Only admins can change roles.
   ```

### 6.3 Admin API Tests
| Endpoint | Method | Expected (Admin) | Expected (Normal User) |
|----------|--------|------------------|------------------------|
| `/api/admin/mini-apps` | GET | 200 + JSON | 401 |
| `/api/admin/mini-apps` | POST | 201 + JSON | 401 |
| `/api/admin/mini-apps/[id]` | GET | 200 + JSON | 401 |
| `/api/admin/mini-apps/[id]` | PATCH | 200 + JSON | 401 |
| `/api/admin/mini-apps/[id]` | DELETE | 200 + JSON | 401 |
| `/api/admin/audit-logs` | GET | 200 + JSON | 401 |

### 6.4 Audit Log Integrity Test
```sql
-- As admin, create a MiniApp via API
-- Then verify audit log:
SELECT action, resource_type, resource_id, admin_user_id, created_at
FROM public.admin_audit_logs
ORDER BY created_at DESC
LIMIT 5;
```
**Verify:** `admin_user_id` matches the admin's UUID, not spoofed.

---

## 7. ROLLBACK STRATEGY

### 7.1 If Migration Fails Mid-Execution
1. Check error message
2. Re-run migration (idempotent) after fixing root cause
3. If pre-flight check failed: **DO NOT BYPASS**. Create separate repair script.

### 7.2 If Bootstrap Fails
```sql
-- Revert admin role
UPDATE public.profiles
SET role = 'user', updated_at = now()
WHERE id = '<UUID>'
  AND role = 'admin';
```

### 7.3 Full Rollback (Emergency Only)
```sql
-- WARNING: Destroys all MiniApp Registry and Admin data
DROP TRIGGER IF EXISTS trigger_profiles_protect_role ON public.profiles;
DROP TRIGGER IF EXISTS trigger_update_mini_apps_updated_at ON public.mini_apps;
DROP FUNCTION IF EXISTS public.is_admin();
DROP FUNCTION IF EXISTS public.profiles_protect_role_column();
DROP FUNCTION IF EXISTS public.update_mini_apps_updated_at();
DROP TABLE IF EXISTS public.admin_audit_logs;
DROP TABLE IF EXISTS public.mini_apps;
DROP TABLE IF EXISTS public.profiles;
-- Note: Does NOT drop auth.users or auth schema
```

---

## 8. RECOVERY PROCEDURES

### 8.1 Migration Timeout
- Supabase SQL Editor has no explicit timeout for single statements
- If connection drops, re-run migration (idempotent)

### 8.2 Partial Application State
If some objects created but others failed:
1. Re-run full migration (idempotent)
2. Verify all objects exist post-re-run

### 8.3 Accidental Data Loss
- Restore from Supabase backup (Dashboard → Database → Backups)
- Point-in-time recovery available (PITR)

---

## 9. CONTACT & ESCALATION

- **Primary:** Project Owner (yasszz0909@gmail.com)
- **Documentation:** `docs/security/ADMIN_BOOTSTRAP_GUIDE.md` (for bootstrap details)
- **Migration Source:** `supabase/archive/security-final.sql`
- **Security Report:** `reports/YAS_HUB_FINAL_DATABASE_SECURITY_REPORT.md`

---

## 10. SIGN-OFF

**Pre-Migration:** ________________ Date: __________  
**Post-Migration:** ________________ Date: __________  
**Bootstrap Complete:** ________________ Date: __________  
**Verification Complete:** ________________ Date: __________  

---

## 11. ORDERED MIGRATION SEQUENCE (EXTENDED — 2026-12-18)

Jalankan secara **manual** di Supabase Dashboard → SQL Editor **setelah** meninjau setiap file SQL:

1. `supabase/archive/security-final.sql` — Schema inti (`profiles`, `mini_apps`, `admin_audit_logs`, `is_admin()`, triggers, grants, FORCE RLS).
2. `supabase/archive/favorites.sql` — Tabel `favorites` (hardened: `ON DELETE CASCADE`, `FORCE RLS`, least-privilege grants).
3. `supabase/migrations/20261218_001_announcements.sql` — Tabel `announcements` & `announcement_reads`.
4. `supabase/migrations/20261218_002_user_miniapp_status.sql` — Tabel `user_miniapp_status` (install/enable/version/last_used_at).
5. `supabase/migrations/20261218_003_user_permissions.sql` — Tabel `user_miniapp_permissions` (explicit consent, no auto-grant).
6. `supabase/migrations/20261218_004_miniapp_versions.sql` — Tabel `mini_app_versions` (semver changelog history).
7. `supabase/migrations/20261218_005_audit_log_retention.sql` — Fungsi manual `prune_expired_audit_logs(interval)` (default 1 tahun, minimum 90 hari, tidak dijadwalkan otomatis).
8. `supabase/migrations/20261218_006_analytics_events.sql` — Tabel `mini_app_events` (allowlisted event types tanpa PII/konten file/chat).

> **Catatan:** Jangan jalankan migration otomatis di CI/agent sebelum backup dan tinjauan manual selesai.

---

**Document Version:** 1.1  
**Last Updated:** 2026-12-18  
**Migration Files:** `supabase/archive/security-final.sql`, `supabase/archive/favorites.sql`, `supabase/migrations/20261218_001..006_*.sql`