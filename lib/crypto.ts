import {
  createCipheriv,
  createDecipheriv,
  randomBytes,
  scryptSync,
} from "node:crypto";

const PREFIX = "enc:v1:";
const DEVELOPMENT_SECRET = "development-only-change-me";
const KDF_SALT = "mess-data-encryption-v1";

export const UNDECRYPTABLE = "[Unable to decrypt]";

let cachedKey: Buffer | null = null;

function encryptionKey(): Buffer {
  if (cachedKey) return cachedKey;
  const configured = process.env.DATA_ENCRYPTION_KEY;
  let secret: string;
  if (configured && configured.length > 0) {
    secret = configured;
  } else if (process.env.NODE_ENV === "production") {
    throw new Error("DATA_ENCRYPTION_KEY must be set in production");
  } else {
    secret = DEVELOPMENT_SECRET;
  }
  cachedKey = scryptSync(secret, KDF_SALT, 32);
  return cachedKey;
}

export function isEncrypted(value: string): boolean {
  return value.startsWith(PREFIX);
}

/**
 * Encrypts a UTF-8 string with AES-256-GCM.
 * Format: enc:v1:<iv b64>:<auth tag b64>:<ciphertext b64>
 */
export function encryptText(plaintext: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64")}:${tag.toString("base64")}:${ciphertext.toString("base64")}`;
}

/**
 * Decrypts values produced by encryptText. Plaintext values (e.g. rows written
 * before encryption was added) are returned unchanged.
 */
export function decryptText(value: string): string {
  if (!isEncrypted(value)) return value;
  try {
    const parts = value.slice(PREFIX.length).split(":");
    if (parts.length !== 3) return UNDECRYPTABLE;
    const [ivRaw, tagRaw, dataRaw] = parts;
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(ivRaw, "base64"),
    );
    decipher.setAuthTag(Buffer.from(tagRaw, "base64"));
    const plaintext = Buffer.concat([
      decipher.update(Buffer.from(dataRaw, "base64")),
      decipher.final(),
    ]);
    return plaintext.toString("utf8");
  } catch {
    return UNDECRYPTABLE;
  }
}
