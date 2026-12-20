export interface PlaylistVideo {
  index: number;
  videoId: string | null;
  title: string | null;
  label: string;
  source: "player" | "audit-count" | "sync";
}
