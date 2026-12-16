import { createElement, type ComponentType, type ReactNode } from "react"
import MiniAppWrapper from "./file-converter/MiniAppWrapper"
import { getImplementedMiniApps } from "./registry"

const miniAppEntryPoints: Readonly<Record<string, ComponentType>> = {
  "file-converter": MiniAppWrapper,
}

for (const app of getImplementedMiniApps()) {
  if (!app.entryPoint.trim()) {
    throw new Error(
      `MiniApp "${app.name}" (slug: ${app.slug}) is implemented but has no entryPoint.`
    )
  }

  if (!miniAppEntryPoints[app.entryPoint]) {
    throw new Error(
      `MiniApp "${app.name}" (slug: ${app.slug}) references an unregistered entryPoint "${app.entryPoint}".`
    )
  }
}

export function getMiniAppElement(entryPoint: string): ReactNode | undefined {
  const MiniAppComponent = miniAppEntryPoints[entryPoint]
  return MiniAppComponent ? createElement(MiniAppComponent) : undefined
}
