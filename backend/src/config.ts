import dotenv from "dotenv";
dotenv.config();

function must(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

export const config = {
  port: Number(process.env.PORT ?? "8787"),
  corsOrigin: process.env.CORS_ORIGIN ?? "*",
  rpcUrl: process.env.SOLANA_RPC_URL ?? "https://api.devnet.solana.com",
  adminKey: must("ADMIN_KEY"),
  treasurySecretBase58: must("TREASURY_SECRET_BASE58"),
  badgeMint: process.env.BADGE_MINT ?? "",
  badgeName: process.env.BADGE_NAME ?? "ProofMark Verified",
  badgeSymbol: process.env.BADGE_SYMBOL ?? "PMARK",
  badgeUri: process.env.BADGE_URI ?? "http://localhost:5173/metadata/badge.json",
  requireTokenHold: (process.env.REQUIRE_TOKEN_HOLD ?? "false").toLowerCase() === "true",
  tokenMint: process.env.TOKEN_MINT ?? "",
  minTokenHold: BigInt(process.env.MIN_TOKEN_HOLD ?? "0"),
  signDomain: process.env.SIGN_DOMAIN ?? "trustbadge"
} as const;
