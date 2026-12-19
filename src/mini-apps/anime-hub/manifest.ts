import manifest from "./manifest.json";

/**
 * Kept for backward compatibility. The canonical manifest lives in manifest.json
 * and is discovered by scripts/generate-miniapp-registry.mjs at build time.
 */
export const animeHubManifest = manifest;
