import { Router } from "express";
import { z } from "zod";
import { config } from "../config.js";
import { loadApps, setStatus } from "../store.js";

export const adminRouter = Router();

function requireAdmin(req: any, res: any, next: any) {
  const key = req.header("x-admin-key");
  if (!key || key !== config.adminKey) return res.status(401).json({ error: "Unauthorized" });
  next();
}

adminRouter.get("/apps", requireAdmin, (_req, res) => {
  return res.json({ ok: true, apps: loadApps() });
});

adminRouter.post("/decision", requireAdmin, (req, res) => {
  const schema = z.object({
    wallet: z.string().min(32).max(64),
    status: z.enum(["APPROVED", "REJECTED"]),
    note: z.string().optional()
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  try {
    const updated = setStatus(parsed.data.wallet, parsed.data.status, parsed.data.note);
    return res.json({ ok: true, application: updated });
  } catch {
    return res.status(404).json({ error: "Application not found" });
  }
});
