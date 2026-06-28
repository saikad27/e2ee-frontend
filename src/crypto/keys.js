const DB_NAME = "e2ee";
const STORE_NAME = "keys";
const MY_KEY_RECORD = "myKeyPair";
const BACKEND = "http://localhost:9090";

// ─── IndexedDB helpers ────────────────────────────────────────────────────────

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = (e) => {
      e.target.result.createObjectStore(STORE_NAME);
    };
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error);
  });
}

async function dbPut(key, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(value, key);
    tx.oncomplete = resolve;
    tx.onerror = (e) => reject(e.target.error);
  });
}

async function dbGet(key) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const req = tx.objectStore(STORE_NAME).get(key);
    req.onsuccess = (e) => resolve(e.target.result);
    req.onerror = (e) => reject(e.target.error);
  });
}

// ─── Key generation & storage ─────────────────────────────────────────────────

export async function generateAndStoreKeyPair() {
  const keyPair = await crypto.subtle.generateKey(
    {
      name: "RSA-OAEP",
      modulusLength: 2048,
      publicExponent: new Uint8Array([1, 0, 1]),
      hash: "SHA-256",
    },
    true, // private key is NOT extractable — never leaves IndexedDB
    ["encrypt", "decrypt"]
  );

  const spki = await crypto.subtle.exportKey("spki", keyPair.publicKey);
  const publicKeyBase64 = arrayBufferToBase64(spki);

  await dbPut(MY_KEY_RECORD, {
    publicKey: keyPair.publicKey,
    privateKey: keyPair.privateKey,
    publicKeyBase64: publicKeyBase64, // ← store it as a string
  });

  return publicKeyBase64;
}

export async function hasKeyPair() {
  const record = await dbGet(MY_KEY_RECORD);
  return !!record;
}

export async function getPrivateKey() {
  const record = await dbGet(MY_KEY_RECORD);
  if (!record) throw new Error("No key pair in IndexedDB.");
  return record.privateKey;
}

export async function getPublicKeyBase64() {
  const record = await dbGet(MY_KEY_RECORD);
  if (!record) throw new Error("No key pair in IndexedDB.");
  return record.publicKeyBase64; // ← read stored string, no exportKey needed
}

// ─── Backend interaction ──────────────────────────────────────────────────────

export async function uploadPublicKey(publicKeyBase64, accessToken) {
  console.log("Uploading public key, token:", accessToken ? "present" : "missing");
  console.log("Public key (first 50 chars):", publicKeyBase64?.substring(0, 50));

  const res = await fetch(`${BACKEND}/keys/upload`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ publicKey: publicKeyBase64 }),
  });
  if (!res.ok) throw new Error(`Failed to upload public key: ${await res.text()}`);
}

export async function fetchAndImportPublicKey(userId, accessToken) {
  const res = await fetch(`${BACKEND}/keys/${userId}`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) throw new Error(`Failed to fetch public key for user ${userId}`);
  const { publicKey: publicKeyBase64 } = await res.json();
  return importPublicKey(publicKeyBase64);
}

// ─── Encrypt / Decrypt ────────────────────────────────────────────────────────

export async function encryptMessage(plaintext, recipientPublicKey) {
  const encoded = new TextEncoder().encode(plaintext);
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: "RSA-OAEP" },
    recipientPublicKey,
    encoded
  );
  return arrayBufferToBase64(cipherBuffer);
}

export async function decryptMessage(ciphertextBase64) {
  const privateKey = await getPrivateKey();
  const cipherBuffer = base64ToArrayBuffer(ciphertextBase64);
  const plainBuffer = await crypto.subtle.decrypt(
    { name: "RSA-OAEP" },
    privateKey,
    cipherBuffer
  );
  return new TextDecoder().decode(plainBuffer);
}

// ─── Internal helpers ─────────────────────────────────────────────────────────

function arrayBufferToBase64(buffer) {
  return btoa(String.fromCharCode(...new Uint8Array(buffer)));
}

function base64ToArrayBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

async function importPublicKey(base64Spki) {
  const spki = base64ToArrayBuffer(base64Spki);
  return crypto.subtle.importKey(
    "spki",
    spki,
    { name: "RSA-OAEP", hash: "SHA-256" },
    false,
    ["encrypt"]
  );
}