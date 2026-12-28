import { promises as fs } from "node:fs";
import path from "node:path";

export type Collection =
  | "reservations"
  | "newsletter"
  | "event-enquiries"
  | "reviews"
  | "payments";

const dataDir = path.join(process.cwd(), ".data");

async function ensureDataDir(): Promise<void> {
  await fs.mkdir(dataDir, { recursive: true });
}

/**
 * Append a submission to a local JSONL file so enquiries survive restarts.
 * Keeps the demo functional without an external database.
 */
export async function appendRecord(
  collection: Collection,
  record: Record<string, unknown>,
): Promise<void> {
  await ensureDataDir();
  await fs.appendFile(
    path.join(dataDir, `${collection}.jsonl`),
    `${JSON.stringify(record)}\n`,
    "utf8",
  );
}

export async function readRecords<T>(collection: Collection): Promise<T[]> {
  try {
    const raw = await fs.readFile(
      path.join(dataDir, `${collection}.jsonl`),
      "utf8",
    );
    return raw
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .flatMap((line) => {
        try {
          return [JSON.parse(line) as T];
        } catch {
          return [];
        }
      });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw error;
  }
}

export async function readJsonFile<T>(
  fileName: string,
  fallback: T,
): Promise<T> {
  try {
    const raw = await fs.readFile(path.join(dataDir, fileName), "utf8");
    return JSON.parse(raw) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return fallback;
    throw error;
  }
}

export async function writeJsonFile(
  fileName: string,
  data: unknown,
): Promise<void> {
  await ensureDataDir();
  const target = path.join(dataDir, fileName);
  const temp = `${target}.tmp`;
  await fs.writeFile(temp, JSON.stringify(data, null, 2), "utf8");
  await fs.rename(temp, target);
}

export function createReference(prefix: string): string {
  const stamp = Date.now().toString(36).toUpperCase().slice(-5);
  const random = Math.random().toString(36).toUpperCase().slice(2, 5);
  return `${prefix}-${stamp}${random}`;
}
