export type ImplementationStatus = "implemented" | "planned";

export type AvailabilityStatus =
  | "active"
  | "hidden"
  | "maintenance"
  | "coming-soon"
  | "disabled"
  | "deprecated";

export type MiniAppCategory =
  | "Productivity"
  | "Utilities"
  | "Developer Tools"
  | "Education"
  | "Finance"
  | "Entertainment"
  | "Media"
  | "Games"
  | "Informasi";

export type MiniAppPermissionId =
  | "storage:local"
  | "storage:cloud"
  | "file:read"
  | "file:write"
  | "notifications"
  | "camera";

export interface MiniAppDependency {
  id: string;
  minVersion?: string;
  optional?: boolean;
  conflictsWith?: string[];
}

export interface MiniAppChangelogEntry {
  version: string;
  date: string;
  summary: string;
  changes: string[];
  breaking?: boolean;
}

export interface MiniAppSourceAttribution {
  type: "in-house" | "open-source";
  name?: string;
  license?: string;
  url?: string;
}

export interface MiniApp {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: MiniAppCategory;
  implementationStatus: ImplementationStatus;
  availabilityStatus: AvailabilityStatus;
  version: string;
  icon: string;
  authRequired: boolean;
  entryPoint?: string;
  tags?: string[];
  permissions?: string[];
  dependencies?: MiniAppDependency[];
  changelog?: MiniAppChangelogEntry[];
  sourceAttribution?: MiniAppSourceAttribution;
  author?: string;
  createdAt: string;
  updatedAt: string;
}