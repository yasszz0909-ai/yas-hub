import { createElement, type ComponentType, type ReactNode } from "react";
import FileConverterWrapper from "./file-converter/MiniAppWrapper";
import JsonFormatterWrapper from "./json-formatter/MiniAppWrapper";
import RegexTesterWrapper from "./regex-tester/MiniAppWrapper";
import QrGeneratorWrapper from "./qr-generator/MiniAppWrapper";
import { getImplementedMiniApps } from "./registry";

const miniAppEntryPoints: Readonly<Record<string, ComponentType>> = {
  "file-converter": FileConverterWrapper,
  "json-formatter": JsonFormatterWrapper,
  "regex-tester": RegexTesterWrapper,
  "qr-generator": QrGeneratorWrapper,
};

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