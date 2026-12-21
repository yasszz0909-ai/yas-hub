import { neon } from "@neondatabase/serverless";

export function isNeonConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL || process.env.NEON_DATABASE_URL);
}

export function getNeonSql() {
  const url = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL;
  if (!url) throw new Error("Neon DATABASE_URL is not configured");
  return neon(url);
}