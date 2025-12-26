import { Router } from "express";
import { z } from "zod";
import { PublicKey } from "@solana/web3.js";
import { config } from "../config.js";
import { getBadgeBalance } from "../solana.js";

export const checkRouter = Router();

const bodySchema = z.object({
  wallet: z.string().min(32).max(64)
});

async function handleCheck(walletInput: string, res: any) {
  let wallet: PublicKey;
  try {
    wallet = new PublicKey(walletInput);
  } catch {
    return res.status(400).json({ error: "Invalid wallet address" });
  }

  if (!config.badgeMint) return res.status(500).json({ error: "BADGE_MINT not configured" });

  let badgeMint: PublicKey;
  try {
    badgeMint = new PublicKey(config.badgeMint);
  } catch {
    return res.status(500).json({ error: "BADGE_MINT is invalid" });
  }

  const balance = await getBadgeBalance({ badgeMint, owner: wallet });
  return res.json({
    ok: true,
    wallet: wallet.toBase58(),
    badgeMint: badgeMint.toBase58(),
    balance: balance.toString(),
    hasBadge: balance > 0n
  });
}

checkRouter.post("/", async (req, res) => {
  const parsed = bodySchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
  return handleCheck(parsed.data.wallet, res);
});

checkRouter.get("/:wallet", async (req, res) => {
  const wallet = req.params.wallet ?? "";
  return handleCheck(wallet, res);
});
