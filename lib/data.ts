import "server-only";
import { promises as fs } from "fs";
import path from "path";
import type { Org, Investor, Landscape, Submission } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(path.join(DATA_DIR, file), "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function getLandscape(): Promise<Landscape> {
  const [orgs, investors] = await Promise.all([
    readJson<Org[]>("orgs.json", []),
    readJson<Investor[]>("investors.json", []),
  ]);
  // Best-effort: surface a generatedAt from a meta file if present.
  const meta = await readJson<{ generatedAt?: string }>("meta.json", {});
  return {
    orgs,
    investors,
    generatedAt: meta.generatedAt ?? new Date(0).toISOString(),
  };
}

export async function getSubmissions(): Promise<Submission[]> {
  return readJson<Submission[]>("submissions.json", []);
}
