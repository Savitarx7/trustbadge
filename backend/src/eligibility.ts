import { PublicKey } from "@solana/web3.js";
import { connection } from "./solana.js";
import { config } from "./config.js";
import { TOKEN_PROGRAM_ID } from "@solana/spl-token";

export async function checkTokenHold(wallet: PublicKey): Promise<{ ok: boolean; reason?: string }> {
  if (!config.requireTokenHold) return { ok: true };
  if (!config.tokenMint) return { ok: false, reason: "TOKEN_MINT not configured" };

  const mint = new PublicKey(config.tokenMint);

  const res = await connection.getParsedTokenAccountsByOwner(wallet, { programId: TOKEN_PROGRAM_ID });

  let total = 0n;
  for (const a of res.value) {
    const info: any = a.account.data.parsed.info;
    if (info?.mint === mint.toBase58()) {
      const amt = BigInt(info?.tokenAmount?.amount ?? "0");
      total += amt;
    }
  }

  if (total < config.minTokenHold) {
    return { ok: false, reason: `Insufficient token hold: ${total} < ${config.minTokenHold}` };
  }

  return { ok: true };
}
