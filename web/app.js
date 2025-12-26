const logEl = document.getElementById("log");
const connectBtn = document.getElementById("connect");
const applyBtn = document.getElementById("apply");
const claimBtn = document.getElementById("claim");
const walletEl = document.getElementById("wallet");
const checkBtn = document.getElementById("check");
const checkInput = document.getElementById("check-wallet");
const checkResult = document.getElementById("check-result");
const txLink = document.getElementById("tx-link");
const badgeLink = document.getElementById("badge-link");

const cluster = window.__CLUSTER__ || "devnet";

let pubkey = null;

function log(msg) {
  logEl.textContent = `${msg}\n` + logEl.textContent;
}

function nonce() {
  return Math.random().toString(36).slice(2, 10);
}

function buildMessage(wallet, n) {
  return `TrustBadge Claim\ndomain: ${window.__DOMAIN__}\nwallet: ${wallet}\nnonce: ${n}`;
}

function explorerUrl(type, value) {
  return `https://explorer.solana.com/${type}/${value}?cluster=${cluster}`;
}

function showLink(el, href) {
  el.href = href;
  el.classList.remove("hidden");
}

async function post(path, body) {
  const r = await fetch(`${window.__API__}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const message =
      typeof j.error === "string"
        ? j.error
        : j.error
          ? JSON.stringify(j.error)
          : `HTTP ${r.status}`;
    throw new Error(message);
  }
  return j;
}

connectBtn.onclick = async () => {
  if (!window.solana?.isPhantom) {
    alert("Phantom not found");
    return;
  }
  const resp = await window.solana.connect();
  pubkey = resp.publicKey.toString();
  walletEl.textContent = pubkey;
  applyBtn.disabled = false;
  claimBtn.disabled = false;
  log("Connected: " + pubkey);
};

applyBtn.onclick = async () => {
  try {
    const j = await post("/apply", { wallet: pubkey });
    log("Applied: " + JSON.stringify(j.application, null, 2));
  } catch (e) {
    log("Apply error: " + e.message);
  }
};

claimBtn.onclick = async () => {
  try {
    const n = nonce();
    const msg = buildMessage(pubkey, n);
    const encoded = new TextEncoder().encode(msg);

    const signed = await window.solana.signMessage(encoded, "utf8");
    const sigBase58 = bs58encode(signed.signature);

    const j = await post("/claim", {
      wallet: pubkey,
      nonce: n,
      signatureBase58: sigBase58
    });

    log("Mint tx: " + j.tx);
    if (j.tx) showLink(txLink, explorerUrl("tx", j.tx));
    if (j.badgeMint) showLink(badgeLink, explorerUrl("address", j.badgeMint));
  } catch (e) {
    log("Claim error: " + e.message);
  }
};

checkBtn.onclick = async () => {
  const wallet = checkInput.value.trim();
  if (!wallet) {
    checkResult.textContent = "Enter a wallet address.";
    return;
  }

  checkResult.textContent = "Checking...";
  try {
    const j = await post("/check", { wallet });
    checkResult.textContent = j.hasBadge
      ? "Badge verified: this wallet holds the trust badge."
      : "No badge found for this wallet.";
    if (j.badgeMint) showLink(badgeLink, explorerUrl("address", j.badgeMint));
  } catch (e) {
    checkResult.textContent = "Check error: " + e.message;
  }
};

// Tiny base58 encoder (signature only; avoids deps)
const ALPHABET = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
function bs58encode(bytes) {
  let digits = [0];
  for (let i = 0; i < bytes.length; i++) {
    let carry = bytes[i];
    for (let j = 0; j < digits.length; j++) {
      carry += digits[j] << 8;
      digits[j] = carry % 58;
      carry = (carry / 58) | 0;
    }
    while (carry) {
      digits.push(carry % 58);
      carry = (carry / 58) | 0;
    }
  }
  let str = "";
  for (let k = 0; bytes[k] === 0 && k < bytes.length - 1; k++) str += "1";
  for (let q = digits.length - 1; q >= 0; q--) str += ALPHABET[digits[q]];
  return str;
}
