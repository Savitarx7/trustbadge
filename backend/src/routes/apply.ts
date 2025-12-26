import { Router } from "express";
import { z } from "zod";
import { PublicKey } from "@solana/web3.js";
import { upsertApplication } from "../store.js";

export const applyRouter = Router();

applyRouter.post("/", (req, res) => {
  const schema = z.object({
    wallet: z.string().min(32).max(64)
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  let pubkey: PublicKey;
  try {
    pubkey = new PublicKey(parsed.data.wallet);
  } catch {
    return res.status(400).json({ error: "Invalid wallet address" });
  }

  const app = upsertApplication(pubkey.toBase58());
  return res.json({ ok: true, application: app });
});
