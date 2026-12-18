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
  author?: string;
  createdAt: string;
  updatedAt: string;
}