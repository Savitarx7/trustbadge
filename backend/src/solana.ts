import bs58 from "bs58";
import {
  Connection,
  Keypair,
  PublicKey,
  Transaction,
  sendAndConfirmTransaction,
  SystemProgram
} from "@solana/web3.js";
import {
  ASSOCIATED_TOKEN_PROGRAM_ID,
  TOKEN_2022_PROGRAM_ID,
  ExtensionType,
  getMintLen,
  createInitializeMintInstruction,
  createInitializeNonTransferableMintInstruction,
  createInitializeMetadataPointerInstruction,
  createAssociatedTokenAccountInstruction,
  getAssociatedTokenAddressSync,
  createMintToInstruction,
  tokenMetadataInitializeWithRentTransfer
} from "@solana/spl-token";

import { config } from "./config.js";

export const connection = new Connection(config.rpcUrl, "confirmed");

export function loadTreasury(): Keypair {
  const secret = bs58.decode(config.treasurySecretBase58);
  return Keypair.fromSecretKey(secret);
}

export async function mintNonTransferableBadgeToWallet(opts: {
  badgeMint: PublicKey;
  recipient: PublicKey;
  amount?: bigint; // default 1
}): Promise<string> {
  const treasury = loadTreasury();
  const amount = opts.amount ?? 1n;

  const ata = getAssociatedTokenAddressSync(
    opts.badgeMint,
    opts.recipient,
    false,
    TOKEN_2022_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );

  const ix: any[] = [];

  const ataInfo = await connection.getAccountInfo(ata);
  if (!ataInfo) {
    ix.push(
      createAssociatedTokenAccountInstruction(
        treasury.publicKey,
        ata,
        opts.recipient,
        opts.badgeMint,
        TOKEN_2022_PROGRAM_ID,
        ASSOCIATED_TOKEN_PROGRAM_ID
      )
    );
  }

  ix.push(
    createMintToInstruction(
      opts.badgeMint,
      ata,
      treasury.publicKey,
      Number(amount),
      [],
      TOKEN_2022_PROGRAM_ID
    )
  );

  const tx = new Transaction().add(...ix);
  tx.feePayer = treasury.publicKey;

  const sig = await sendAndConfirmTransaction(connection, tx, [treasury], {
    commitment: "confirmed"
  });

  return sig;
}

export async function createBadgeMint(): Promise<PublicKey> {
  const treasury = loadTreasury();

  const mint = Keypair.generate();
  const mintLen = getMintLen([ExtensionType.NonTransferable, ExtensionType.MetadataPointer]);
  const lamports = await connection.getMinimumBalanceForRentExemption(mintLen);

  const tx = new Transaction();
  tx.add(
    SystemProgram.createAccount({
      fromPubkey: treasury.publicKey,
      newAccountPubkey: mint.publicKey,
      space: mintLen,
      lamports,
      programId: TOKEN_2022_PROGRAM_ID
    }),
    createInitializeNonTransferableMintInstruction(mint.publicKey, TOKEN_2022_PROGRAM_ID),
    createInitializeMetadataPointerInstruction(
      mint.publicKey,
      treasury.publicKey,
      mint.publicKey,
      TOKEN_2022_PROGRAM_ID
    ),
    createInitializeMintInstruction(
      mint.publicKey,
      0,
      treasury.publicKey,
      treasury.publicKey,
      TOKEN_2022_PROGRAM_ID
    )
  );

  tx.feePayer = treasury.publicKey;

  await sendAndConfirmTransaction(connection, tx, [treasury, mint], { commitment: "confirmed" });
  await tokenMetadataInitializeWithRentTransfer(
    connection,
    treasury,
    mint.publicKey,
    treasury.publicKey,
    treasury.publicKey,
    config.badgeName,
    config.badgeSymbol,
    config.badgeUri,
    [],
    { commitment: "confirmed" },
    TOKEN_2022_PROGRAM_ID
  );
  return mint.publicKey;
}

export async function getBadgeBalance(opts: {
  badgeMint: PublicKey;
  owner: PublicKey;
}): Promise<bigint> {
  const ata = getAssociatedTokenAddressSync(
    opts.badgeMint,
    opts.owner,
    false,
    TOKEN_2022_PROGRAM_ID,
    ASSOCIATED_TOKEN_PROGRAM_ID
  );

  const ataInfo = await connection.getAccountInfo(ata);
  if (!ataInfo) return 0n;

  const balance = await connection.getTokenAccountBalance(ata, "confirmed");
  return BigInt(balance.value.amount);
}
