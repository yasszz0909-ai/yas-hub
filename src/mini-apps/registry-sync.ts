import type { MiniApp, AvailabilityStatus } from "./types";

/**
 * Pure planning logic for server-side MiniApp registry synchronization.
 *
 * Rules:
 * - Identity is the slug (one slug = one MiniApp record).
 * - New code apps are inserted with initial availability status "disabled"
 *   (never auto-published). Existing admin status is never modified by sync.
 * - Code-managed technical fields may be updated on existing rows.
 * - DB rows whose slug is no longer in code are reported as `missing_from_code`;
 *   they are never deleted automatically.
 */

export type RegistryDbRow = {
  id: string;
  slug: string;
  name?: string | null;
  description?: string | null;
  category?: string | null;
  implementation_status?: string | null;
  availability_status?: string | null;
  version?: string | null;
  icon?: string | null;
  auth_required?: boolean | null;
  entry_point?: string | null;
  tags?: string[] | null;
  permissions?: string[] | null;
  author?: string | null;
};

export type RegistryInsert = {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  implementation_status: string;
  availability_status: Extract<AvailabilityStatus, "disabled" | "coming-soon">;
  version: string;
  icon: string;
  auth_required: boolean;
  entry_point: string | null;
  tags: string[];
  permissions: string[];
  author: string;
  sort_order: number;
};

export type RegistryUpdate = {
  id: string;
  slug: string;
  payload: Partial<RegistryInsert>;
  changedFields: string[];
};

export type RegistrySyncPlan = {
  inserts: RegistryInsert[];
  updates: RegistryUpdate[];
  unchanged: string[];
  missingFromCode: Array<{ id: string; slug: string; availability_status: string | null }>;
  duplicateSlugsInCode: string[];
  duplicateSlugsInDb: string[];
};

export function getInitialAvailabilityStatus(app: Pick<MiniApp, "implementationStatus">): "disabled" | "coming-soon" {
  // New apps from code never auto-publish. Planned apps start as coming-soon, implemented as disabled.
  return app.implementationStatus === "planned" ? "coming-soon" : "disabled";
}

function normalizeTags(list: unknown): string[] {
  return Array.isArray(list) ? list.map(String).filter(Boolean) : [];
}

function sameStringArray(a: unknown, b: unknown): boolean {
  const left = normalizeTags(a);
  const right = normalizeTags(b);
  return left.length === right.length && left.every((value, i) => value === right[i]);
}

export function buildInsertPayload(app: MiniApp, sortOrder = 0): RegistryInsert {
  return {
    id: app.id,
    slug: app.slug,
    name: app.name,
    description: app.description,
    category: app.category,
    implementation_status: app.implementationStatus,
    availability_status: getInitialAvailabilityStatus(app),
    version: app.version,
    icon: app.icon,
    auth_required: Boolean(app.authRequired),
    entry_point: app.entryPoint ?? null,
    tags: app.tags ?? [],
    permissions: app.permissions ?? [],
    author: app.author ?? "Yas-Hub Team",
    sort_order: sortOrder,
  };
}

/**
 * Computes the code-managed field differences for an existing DB row.
 * NEVER includes availability_status: admin owns publication status.
 */
export function buildUpdatePayload(app: MiniApp, row: RegistryDbRow): RegistryUpdate {
  const payload: Partial<RegistryInsert> = {};
  const changedFields: string[] = [];

  const setIfChanged = (field: keyof RegistryInsert, dbValue: unknown, codeValue: unknown) => {
    if (dbValue !== codeValue) {
      (payload as Record<string, unknown>)[field] = codeValue;
      changedFields.push(field);
    }
  };

  setIfChanged("name", row.name ?? "", app.name);
  setIfChanged("description", row.description ?? "", app.description);
  setIfChanged("category", row.category ?? "", app.category);
  setIfChanged("implementation_status", row.implementation_status ?? "", app.implementationStatus);
  setIfChanged("version", row.version ?? "", app.version);
  setIfChanged("icon", row.icon ?? "", app.icon);
  setIfChanged("auth_required", Boolean(row.auth_required), Boolean(app.authRequired));
  setIfChanged("entry_point", row.entry_point ?? null, app.entryPoint ?? null);
  setIfChanged("author", row.author ?? "Yas-Hub Team", app.author ?? "Yas-Hub Team");
  if (!sameStringArray(row.tags, app.tags ?? [])) {
    payload.tags = app.tags ?? [];
    changedFields.push("tags");
  }
  if (!sameStringArray(row.permissions, app.permissions ?? [])) {
    payload.permissions = app.permissions ?? [];
    changedFields.push("permissions");
  }

  return { id: row.id, slug: row.slug, payload, changedFields };
}

export function planRegistrySync(
  codeApps: readonly MiniApp[],
  dbRows: readonly RegistryDbRow[]
): RegistrySyncPlan {
  const duplicateSlugsInCode = findDuplicates(codeApps.map((a) => a.slug));
  const duplicateSlugsInDb = findDuplicates(dbRows.map((r) => r.slug));

  const rowsBySlug = new Map<string, RegistryDbRow>();
  for (const row of dbRows) {
    if (!rowsBySlug.has(row.slug)) rowsBySlug.set(row.slug, row);
  }
  const codeSlugs = new Set(codeApps.map((a) => a.slug));

  const inserts: RegistryInsert[] = [];
  const updates: RegistryUpdate[] = [];
  const unchanged: string[] = [];

  const maxSortOrder = dbRows.length + codeApps.length;
  let nextSort = maxSortOrder;

  for (const app of codeApps) {
    if (duplicateSlugsInCode.includes(app.slug)) continue;
    const row = rowsBySlug.get(app.slug);
    if (!row) {
      inserts.push(buildInsertPayload(app, ++nextSort));
      continue;
    }
    const update = buildUpdatePayload(app, row);
    if (update.changedFields.length > 0) {
      updates.push(update);
    } else {
      unchanged.push(app.slug);
    }
  }

  const missingFromCode = dbRows
    .filter((row) => !codeSlugs.has(row.slug))
    .map((row) => ({
      id: row.id,
      slug: row.slug,
      availability_status: row.availability_status ?? null,
    }));

  return {
    inserts,
    updates,
    unchanged,
    missingFromCode,
    duplicateSlugsInCode,
    duplicateSlugsInDb,
  };
}

export function findDuplicates(values: readonly string[]): string[] {
  const seen = new Set<string>();
  const dup = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) dup.add(value);
    seen.add(value);
  }
  return Array.from(dup).sort();
}

export type RegistryHealth = {
  codeCount: number;
  dbCount: number;
  synced: boolean;
  insertsPending: number;
  updatesPending: number;
  missingFromCode: Array<{ id: string; slug: string; availability_status: string | null }>;
  duplicateSlugsInCode: string[];
  duplicateSlugsInDb: string[];
  validationErrors: Array<{ folder: string; slug: string | null; errors: string[] }>;
  brokenEntryPoints: Array<{ folder: string; slug: string | null; errors: string[] }>;
  versionMismatch: Array<{ slug: string; codeVersion: string; dbVersion: string | null }>;
};

export function buildRegistryHealth(
  codeApps: readonly MiniApp[],
  dbRows: readonly RegistryDbRow[],
  validationErrors: Array<{ folder: string; slug: string | null; errors: string[] }> = []
): RegistryHealth {
  const plan = planRegistrySync(codeApps, dbRows);
  const rowsBySlug = new Map(dbRows.map((r) => [r.slug, r]));
  const versionMismatch: RegistryHealth["versionMismatch"] = [];
  for (const app of codeApps) {
    const row = rowsBySlug.get(app.slug);
    if (row && (row.version ?? null) !== app.version) {
      versionMismatch.push({ slug: app.slug, codeVersion: app.version, dbVersion: row.version ?? null });
    }
  }
  const brokenEntryPoints = validationErrors.filter((e) =>
    e.errors.some((msg) => /entry point|wrapper|entryPoint/i.test(msg))
  );
  return {
    codeCount: codeApps.length,
    dbCount: dbRows.length,
    synced:
      plan.inserts.length === 0 &&
      plan.updates.length === 0 &&
      plan.duplicateSlugsInCode.length === 0 &&
      plan.duplicateSlugsInDb.length === 0 &&
      validationErrors.length === 0,
    insertsPending: plan.inserts.length,
    updatesPending: plan.updates.length,
    missingFromCode: plan.missingFromCode,
    duplicateSlugsInCode: plan.duplicateSlugsInCode,
    duplicateSlugsInDb: plan.duplicateSlugsInDb,
    validationErrors,
    brokenEntryPoints,
    versionMismatch,
  };
}
