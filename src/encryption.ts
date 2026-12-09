/**
 * Field-level envelope encryption (AES-256-GCM) for Cloudflare Workers & Node Web Crypto.
 *
 * Design:
 * - Each workspace owns a 256-bit Data Encryption Key (DEK) stored wrapped in `workspace_keys`.
 * - The workspace DEK is wrapped using a Key Encryption Key (KEK) derived via HKDF-SHA256
 *   from `ENCRYPTION_MASTER_KEY` (a Worker secret).
 * - Sensitive form fields are encrypted individually into versioned envelopes:
 *     `enc:v1:<base64url-iv>:<base64url-ciphertext-and-tag>`
 *   keeping non-sensitive routing metadata (or unencrypted fields) queryable without exposing PII.
 */

const ENVELOPE_PREFIX = "enc:v1:";
const IV_BYTES = 12;
const DEK_BYTES = 32;

function toBase64Url(bytes: Uint8Array<ArrayBuffer>): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]!);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(input: string): Uint8Array<ArrayBuffer> {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const pad = normalized.length % 4 === 0 ? "" : "=".repeat(4 - (normalized.length % 4));
  const binary = atob(normalized + pad);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

/** Derives a 256-bit AES-GCM Key Encryption Key (KEK) from a deployment master secret. */
async function deriveKek(masterSecret: string, workspaceId: string): Promise<CryptoKey> {
  if (!masterSecret || masterSecret.length < 16) {
    throw new Error("ENCRYPTION_MASTER_KEY must be at least 16 characters");
  }
  const baseKey = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(masterSecret),
    "HKDF",
    false,
    ["deriveKey"]
  );
  return crypto.subtle.deriveKey(
    {
      name: "HKDF",
      hash: "SHA-256",
      salt: new TextEncoder().encode(`formrelay:kek:v1:${workspaceId}`),
      info: new TextEncoder().encode("aes-256-gcm-wrap"),
    },
    baseKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/** Generates a fresh 256-bit workspace Data Encryption Key (DEK). */
export function generateWorkspaceDek(): Uint8Array<ArrayBuffer> {
  return crypto.getRandomValues(new Uint8Array(DEK_BYTES));
}

/** Wraps a raw 256-bit DEK with the workspace-scoped KEK for safe database storage. */
export async function wrapWorkspaceDek(
  dek: Uint8Array<ArrayBuffer>,
  masterSecret: string,
  workspaceId: string
): Promise<string> {
  const kek = await deriveKek(masterSecret, workspaceId);
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const wrapped = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, kek, dek);
  return `${ENVELOPE_PREFIX}${toBase64Url(iv)}:${toBase64Url(new Uint8Array(wrapped))}`;
}

/** Unwraps a stored workspace DEK using the deployment master secret. */
export async function unwrapWorkspaceDek(
  wrappedEnvelope: string,
  masterSecret: string,
  workspaceId: string
): Promise<Uint8Array<ArrayBuffer>> {
  if (!wrappedEnvelope.startsWith(ENVELOPE_PREFIX)) {
    throw new Error("Unsupported wrapped key envelope format");
  }
  const [ivPart, ctPart] = wrappedEnvelope.slice(ENVELOPE_PREFIX.length).split(":");
  if (!ivPart || !ctPart) throw new Error("Malformed wrapped key envelope");
  const kek = await deriveKek(masterSecret, workspaceId);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: fromBase64Url(ivPart) },
    kek,
    fromBase64Url(ctPart)
  );
  return new Uint8Array(plain);
}

async function importDek(dek: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  if (dek.byteLength !== DEK_BYTES) {
    throw new Error(`Workspace DEK must be ${DEK_BYTES} bytes`);
  }
  return crypto.subtle.importKey("raw", dek, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
}

export function isEncryptedValue(value: string): boolean {
  return typeof value === "string" && value.startsWith(ENVELOPE_PREFIX);
}

export async function encryptValue(plaintext: string, dek: Uint8Array<ArrayBuffer>, aad?: string): Promise<string> {
  const key = await importDek(dek);
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const params: { name: string; iv: Uint8Array<ArrayBuffer>; additionalData?: BufferSource } = aad
    ? { name: "AES-GCM", iv, additionalData: new Uint8Array(new TextEncoder().encode(aad)) }
    : { name: "AES-GCM", iv };
  const ct = await crypto.subtle.encrypt(params, key, new TextEncoder().encode(plaintext));
  return `${ENVELOPE_PREFIX}${toBase64Url(iv)}:${toBase64Url(new Uint8Array(ct))}`;
}

export async function decryptValue(envelope: string, dek: Uint8Array<ArrayBuffer>, aad?: string): Promise<string> {
  if (!isEncryptedValue(envelope)) return envelope;
  const [ivPart, ctPart] = envelope.slice(ENVELOPE_PREFIX.length).split(":");
  if (!ivPart || !ctPart) throw new Error("Malformed field ciphertext envelope");
  const key = await importDek(dek);
  const params: { name: string; iv: Uint8Array<ArrayBuffer>; additionalData?: BufferSource } = aad
    ? { name: "AES-GCM", iv: fromBase64Url(ivPart), additionalData: new Uint8Array(new TextEncoder().encode(aad)) }
    : { name: "AES-GCM", iv: fromBase64Url(ivPart) };
  const pt = await crypto.subtle.decrypt(params, key, fromBase64Url(ctPart));
  return new TextDecoder().decode(pt);
}

/**
 * Encrypts selected fields in a submission payload.
 * Pass `["*"]` to encrypt every non-control field (fields not starting with `_`).
 */
export async function encryptSubmissionFields(
  data: Record<string, string>,
  sensitiveFields: string[],
  dek: Uint8Array<ArrayBuffer>,
  formId?: string
): Promise<Record<string, string>> {
  if (!sensitiveFields.length) return { ...data };
  const encryptAll = sensitiveFields.includes("*");
  const targetSet = new Set(sensitiveFields.map((f) => f.toLowerCase()));
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(data)) {
    const shouldEncrypt =
      !k.startsWith("_") &&
      (encryptAll || targetSet.has(k.toLowerCase())) &&
      typeof v === "string" &&
      v.length > 0 &&
      !isEncryptedValue(v);
    out[k] = shouldEncrypt ? await encryptValue(v, dek, formId ? `${formId}:${k}` : k) : v;
  }
  return out;
}

/** Transparently decrypts any `enc:v1:...` values in a submission payload. */
export async function decryptSubmissionFields(
  data: Record<string, string>,
  dek: Uint8Array<ArrayBuffer>,
  formId?: string
): Promise<Record<string, string>> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(data)) {
    out[k] = isEncryptedValue(v) ? await decryptValue(v, dek, formId ? `${formId}:${k}` : k) : v;
  }
  return out;
}

/** Parses `forms.encrypted_fields_json` safely without throwing on malformed values. */
export function parseEncryptedFields(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string" && x.trim().length > 0) : [];
  } catch {
    return [];
  }
}

/** Fetches or provisions a workspace's DEK from `workspace_keys`. */
export async function getOrCreateWorkspaceDek(
  db: D1Database,
  masterSecret: string,
  workspaceId: string
): Promise<Uint8Array<ArrayBuffer>> {
  const row = await db
    .prepare("SELECT wrapped_dek FROM workspace_keys WHERE workspace_id = ?")
    .bind(workspaceId)
    .first<{ wrapped_dek: string }>();
  if (row?.wrapped_dek) {
    return unwrapWorkspaceDek(row.wrapped_dek, masterSecret, workspaceId);
  }
  const dek = generateWorkspaceDek();
  const wrapped = await wrapWorkspaceDek(dek, masterSecret, workspaceId);
  await db
    .prepare(
      "INSERT OR IGNORE INTO workspace_keys (workspace_id, wrapped_dek, key_version, created_at) VALUES (?, ?, 1, ?)"
    )
    .bind(workspaceId, wrapped, Date.now())
    .run();
  // Re-read in case of concurrent provisioning race
  const settled = await db
    .prepare("SELECT wrapped_dek FROM workspace_keys WHERE workspace_id = ?")
    .bind(workspaceId)
    .first<{ wrapped_dek: string }>();
  return settled?.wrapped_dek ? unwrapWorkspaceDek(settled.wrapped_dek, masterSecret, workspaceId) : dek;
}
