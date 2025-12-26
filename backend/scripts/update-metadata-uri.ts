import { PublicKey } from "@solana/web3.js";
import { TOKEN_2022_PROGRAM_ID, tokenMetadataUpdateFieldWithRentTransfer } from "@solana/spl-token";

import { config } from "../src/config.js";
import { connection, loadTreasury } from "../src/solana.js";

async function main(): Promise<void> {
  if (!config.badgeMint) {
    throw new Error("BADGE_MINT is not set.");
  }
  if (!config.badgeUri) {
    throw new Error("BADGE_URI is not set.");
  }

  const treasury = loadTreasury();
  const mint = new PublicKey(config.badgeMint);

  const sig = await tokenMetadataUpdateFieldWithRentTransfer(
    connection,
    treasury,
    mint,
    treasury.publicKey,
    "uri",
    config.badgeUri,
    [],
    { commitment: "confirmed" },
    TOKEN_2022_PROGRAM_ID
  );

  console.log(`Updated metadata URI to ${config.badgeUri}`);
  console.log(`Signature: ${sig}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
