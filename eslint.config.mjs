import { defineConfig, globalIgnores } from "eslint/config"
import nextVitals from "eslint-config-next/core-web-vitals"

export default defineConfig([
  ...nextVitals,
  {
    rules: {
      // Pola membaca localStorage / media query saat mount memang disengaja di app ini.
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  globalIgnores([
    ".next/**",
    "node_modules/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Berkas pihak ketiga (Live2D) yang disalin apa adanya, bukan kode kita.
    "public/**",
  ]),
])
