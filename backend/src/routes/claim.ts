import { Router } from "express";
import { z } from "zod";
import bs58 from "bs58";
import nacl from "tweetnacl";
import { PublicKey } from "@solana/web3.js";
import { config } from "../config.js";
import { getApplication } from "../store.js";
import { checkTokenHold } from "../eligibility.js";
import { getBadgeBalance, mintNonTransferableBadgeToWallet } from "../solana.js";

export const claimRouter = Router();

function buildMessage(wallet: string, nonce: string) {
  return `TrustBadge Claim\ndomain: ${config.signDomain}\nwallet: ${wallet}\nnonce: ${nonce}`;
}

claimRouter.post("/", async (req, res) => {
  const schema = z.object({
    wallet: z.string().min(32).max(64),
    nonce: z.string().min(6).max(64),
    signatureBase58: z.string().min(40).max(200)
  });

  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

  const { wallet, nonce, signatureBase58 } = parsed.data;

  let pubkey: PublicKey;
  try {
    pubkey = new PublicKey(wallet);
  } catch {
    return res.status(400).json({ error: "Invalid wallet address" });
  }

  const walletBase58 = pubkey.toBase58();

  const app = getApplication(walletBase58);
  if (!app) return res.status(403).json({ error: "No application found" });
  if (app.status !== "APPROVED") return res.status(403).json({ error: `Not approved (${app.status})` });

  const msg = buildMessage(walletBase58, nonce);
  const msgBytes = new TextEncoder().encode(msg);

  let sigBytes: Uint8Array;
  try {
    sigBytes = bs58.decode(signatureBase58);
  } catch {
    return res.status(400).json({ error: "Invalid signature encoding" });
  }
  if (sigBytes.length !== nacl.sign.signatureLength) {
    return res.status(400).json({ error: "Invalid signature length" });
  }

  const ok = nacl.sign.detached.verify(msgBytes, sigBytes, pubkey.toBytes());
  if (!ok) return res.status(401).json({ error: "Invalid signature" });

  const hold = await checkTokenHold(pubkey);
  if (!hold.ok) return res.status(403).json({ error: hold.reason ?? "Eligibility failed" });

  if (!config.badgeMint) return res.status(500).json({ error: "BADGE_MINT not configured" });
  let badgeMint: PublicKey;
  try {
    badgeMint = new PublicKey(config.badgeMint);
  } catch {
    return res.status(500).json({ error: "BADGE_MINT is invalid" });
  }

  const existing = await getBadgeBalance({ badgeMint, owner: pubkey });
  if (existing > 0n) return res.status(409).json({ error: "Badge already minted" });

  const sig = await mintNonTransferableBadgeToWallet({
    badgeMint,
    recipient: pubkey,
    amount: 1n
  });

  return res.json({ ok: true, tx: sig, badgeMint: badgeMint.toBase58() });
});
