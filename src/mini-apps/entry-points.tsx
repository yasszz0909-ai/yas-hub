import { createElement, type ReactNode } from "react";
import { generatedEntryPoints } from "./generated/entry-points.generated";
import { getImplementedMiniApps } from "./registry";

// Entry point map is auto-generated from validated manifests + wrapper files.
const miniAppEntryPoints = generatedEntryPoints;

const registeredEntryPoints = new Set(Object.keys(miniAppEntryPoints));
const referencedEntryPoints = new Set<string>();

for (const app of getImplementedMiniApps()) {
  if (!app.entryPoint || app.entryPoint.trim() === "") {
    throw new Error(
      `MiniApp "${app.name}" (slug: ${app.slug}, id: ${app.id}) is implemented but has no entryPoint.`
    );
  }

  if (!miniAppEntryPoints[app.entryPoint]) {
    throw new Error(
      `MiniApp "${app.name}" (slug: ${app.slug}, id: ${app.id}) references an unregistered entryPoint "${app.entryPoint}". Available entryPoints: ${Array.from(registeredEntryPoints).join(", ")}`
    );
  }

  if (referencedEntryPoints.has(app.entryPoint)) {
    throw new Error(
      `Duplicate entryPoint "${app.entryPoint}" referenced by MiniApp "${app.name}" (slug: ${app.slug}). Each entryPoint must be unique.`
    );
  }
  referencedEntryPoints.add(app.entryPoint);
}

for (const entryPoint of registeredEntryPoints) {
  if (!referencedEntryPoints.has(entryPoint)) {
    throw new Error(
      `Unused entryPoint "${entryPoint}" is registered but not referenced by any implemented MiniApp.`
    );
  }
}

export function getMiniAppElement(entryPoint?: string): ReactNode | undefined {
  if (!entryPoint) return undefined;
  const MiniAppComponent = miniAppEntryPoints[entryPoint];
  return MiniAppComponent ? createElement(MiniAppComponent) : undefined;
}
