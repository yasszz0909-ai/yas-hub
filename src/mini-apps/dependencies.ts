import type { MiniApp } from "./types";
import { satisfiesMinVersion } from "./versioning";

export interface DependencyIssue {
  type: "missing" | "version_mismatch" | "circular" | "conflict";
  miniAppId: string;
  targetId: string;
  message: string;
}

export interface DependencyGraphReport {
  valid: boolean;
  issues: DependencyIssue[];
  loadOrder: string[];
}

/**
 * Validates registered MiniApp dependencies without executing or fetching external packages.
 * Detects missing dependencies, version mismatches, conflicts, and circular references.
 */
export function analyzeDependencyGraph(
  apps: readonly MiniApp[]
): DependencyGraphReport {
  const byId = new Map<string, MiniApp>();
  for (const app of apps) {
    byId.set(app.id, app);
  }

  const issues: DependencyIssue[] = [];
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const loadOrder: string[] = [];

  for (const app of apps) {
    for (const dep of app.dependencies ?? []) {
      const target = byId.get(dep.id);
      if (!target) {
        if (!dep.optional) {
          issues.push({
            type: "missing",
            miniAppId: app.id,
            targetId: dep.id,
            message: `MiniApp "${app.id}" memerlukan dependensi "${dep.id}" yang tidak terdaftar.`,
          });
        }
      } else if (dep.minVersion && !satisfiesMinVersion(target.version, dep.minVersion)) {
        issues.push({
          type: "version_mismatch",
          miniAppId: app.id,
          targetId: dep.id,
          message: `MiniApp "${app.id}" memerlukan "${dep.id}" >= v${dep.minVersion} (tersedia v${target.version}).`,
        });
      }

      for (const conflictId of dep.conflictsWith ?? []) {
        if (byId.has(conflictId)) {
          issues.push({
            type: "conflict",
            miniAppId: app.id,
            targetId: conflictId,
            message: `MiniApp "${app.id}" memiliki konflik terdaftar dengan "${conflictId}".`,
          });
        }
      }
    }
  }

  const dfs = (appId: string, stack: string[]) => {
    if (visiting.has(appId)) {
      const cycleStart = stack.indexOf(appId);
      const cycle = [...stack.slice(cycleStart), appId].join(" -> ");
      issues.push({
        type: "circular",
        miniAppId: appId,
        targetId: appId,
        message: `Dependensi melingkar terdeteksi: ${cycle}.`,
      });
      return;
    }
    if (visited.has(appId)) return;

    visiting.add(appId);
    const app = byId.get(appId);
    if (app) {
      for (const dep of app.dependencies ?? []) {
        if (byId.has(dep.id)) {
          dfs(dep.id, [...stack, appId]);
        }
      }
    }
    visiting.delete(appId);
    visited.add(appId);
    loadOrder.push(appId);
  };

  for (const app of apps) {
    dfs(app.id, []);
  }

  return {
    valid: issues.length === 0,
    issues,
    loadOrder,
  };
}

export function resolveMiniAppDependencies(
  appId: string,
  apps: readonly MiniApp[]
): string[] {
  const byId = new Map(apps.map((a) => [a.id, a]));
  const seen = new Set<string>();
  const resolved: string[] = [];

  const visit = (id: string) => {
    if (seen.has(id)) return;
    seen.add(id);
    const app = byId.get(id);
    if (!app) return;
    for (const dep of app.dependencies ?? []) {
      if (byId.has(dep.id)) {
        visit(dep.id);
      }
    }
    if (id !== appId) {
      resolved.push(id);
    }
  };

  visit(appId);
  return resolved;
}
