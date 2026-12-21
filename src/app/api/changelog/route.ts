import { NextResponse } from "next/server";
import fs from "node:fs";
import path from "node:path";

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), "CHANGELOG.md");
    const content = fs.readFileSync(filePath, "utf8");
    const lines = content.split(/\r?\n/);
    const versions: { version: string; date: string; changes: string[] }[] = [];
    let current: { version: string; date: string; changes: string[] } | null = null;

    for (const line of lines) {
      const match = line.match(/^##\s+\[?([^\]\s]+)\]?\s*[-–]?\s*(.*)$/);
      if (match && (line.startsWith("## ") || line.startsWith("##["))) {
        if (current) versions.push(current);
        current = { version: match[1], date: match[2].trim(), changes: [] };
        continue;
      }
      if (current && /^\s*[-*]\s+/.test(line)) {
        current.changes.push(line.replace(/^\s*[-*]\s+/, "").trim());
      }
    }
    if (current) versions.push(current);

    return NextResponse.json({ versions });
  } catch {
    return NextResponse.json({ versions: [] });
  }
}