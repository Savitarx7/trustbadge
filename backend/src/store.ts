import fs from "node:fs";
import path from "node:path";

export type AppStatus = "PENDING" | "APPROVED" | "REJECTED";
export type Application = {
  wallet: string;
  submittedAt: number;
  status: AppStatus;
  note?: string;
};

const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "applications.json");

function ensure() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, JSON.stringify({ apps: [] }, null, 2));
}

export function loadApps(): Application[] {
  ensure();
  const raw = fs.readFileSync(FILE, "utf8");
  const parsed = JSON.parse(raw) as { apps: Application[] };
  return parsed.apps ?? [];
}

export function saveApps(apps: Application[]) {
  ensure();
  fs.writeFileSync(FILE, JSON.stringify({ apps }, null, 2));
}

export function upsertApplication(wallet: string): Application {
  const apps = loadApps();
  const existing = apps.find(a => a.wallet === wallet);
  if (existing) return existing;

  const app: Application = { wallet, submittedAt: Date.now(), status: "PENDING" };
  apps.push(app);
  saveApps(apps);
  return app;
}

export function setStatus(wallet: string, status: AppStatus, note?: string): Application {
  const apps = loadApps();
  const idx = apps.findIndex(a => a.wallet === wallet);
  if (idx === -1) throw new Error("Application not found");
  apps[idx] = { ...apps[idx], status, note };
  saveApps(apps);
  return apps[idx];
}

export function getApplication(wallet: string): Application | undefined {
  return loadApps().find(a => a.wallet === wallet);
}
