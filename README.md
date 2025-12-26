# Trust Badge (All-in-one folder)

This repo includes:
- `backend/` Express API that manages applications + mints a Token-2022 Non-Transferable badge.
- `web/` Static claim site (Phantom) to Apply + Claim badge.

## Requirements
- Node.js 18+
- Solana CLI (recommended) to generate treasury key
- A funded Solana wallet (treasury) with SOL for mint + mints

Note: `.env.example` defaults `SOLANA_RPC_URL` to devnet for testing. Switch to mainnet only when you are ready.

## Quick start

### 1) Backend
```bash
cd backend
npm i
cp .env.example .env
```

Create a treasury key:
```bash
solana-keygen new --outfile treasury.json
```

Convert `treasury.json` (number array) -> base58 secret:
```bash
node -e "const fs=require('fs'); const bs58=require('bs58'); const a=JSON.parse(fs.readFileSync('treasury.json','utf8')); console.log(bs58.encode(Uint8Array.from(a)));"
```

Paste into `TREASURY_SECRET_BASE58` in `backend/.env`.

Fund the treasury (devnet):
```bash
solana airdrop 2 <treasury_pubkey>
```

### 2) Create the badge mint (one-time)

Optional: customize metadata in `backend/.env`:
- `BADGE_NAME`
- `BADGE_SYMBOL`
- `BADGE_URI` (defaults to `http://localhost:5173/metadata/badge.json`)

Note: metadata requires mint extensions. If you already created a mint before adding metadata, create a new mint.
You can edit the local metadata files in `web/metadata/badge.json` and `web/metadata/badge.svg`.

Run:
```bash
npm run build
node -e "import('./dist/solana.js').then(async m=>{ const pk=await m.createBadgeMint(); console.log(pk.toBase58()); process.exit(0); });"
```

Put printed address into `BADGE_MINT` in `backend/.env`.

### 3) Optional: require holding your Pump.fun token
Set these in `backend/.env`:
- `REQUIRE_TOKEN_HOLD=true`
- `TOKEN_MINT=<your pump.fun token mint>`
- `MIN_TOKEN_HOLD=<raw units>` (amount in smallest units; respects decimals)

### 4) Run backend
```bash
npm run dev
```

### 5) Run the web claim site
From repo root:
```bash
npx serve web -l 5173
```

Open: http://localhost:5173

Make sure `web/index.html` points `window.__API__` to your backend.

## Testing (devnet)
1) Confirm Phantom is on devnet and your wallet has SOL.
2) Apply from the web UI.
3) Approve the wallet via `/admin/decision`.
4) Claim from the web UI. A wallet can only mint once; use a fresh wallet for repeat tests.

Example approve:
```bash
curl -X POST http://localhost:8787/admin/decision \
  -H "x-admin-key: <ADMIN_KEY>" \
  -H "content-type: application/json" \
  -d "{\"wallet\":\"<pubkey>\",\"status\":\"APPROVED\"}"
```

## Admin approve flow

List apps:
- GET `/admin/apps`
- Header: `x-admin-key: <ADMIN_KEY>`

Approve / Reject:
- POST `/admin/decision`
- Header: `x-admin-key: <ADMIN_KEY>`
- Body:
```json
{ "wallet":"<pubkey>", "status":"APPROVED", "note":"optional" }
```

## Public badge check

Check any wallet without Phantom:
- POST `/check`
```json
{ "wallet":"<pubkey>" }
```
- GET `/check/<pubkey>`

## Notes / Next upgrades
- Replace JSON store with Postgres/Firestore
- Add nonce tracking to prevent replay (store used nonces)
- Add stronger eligibility (wallet age, denylist checks, etc.)
- Add a "Verify Wallet" public checker page (reads mint holdings)
