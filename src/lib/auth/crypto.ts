import {
  createHash,
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
} from 'node:crypto';

const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const SCRYPT_KEYLEN = 64;
const SALT_BYTES = 16;
const HEX_PATTERN = /^[0-9a-f]+$/i;

function deriveKey(plain: string, salt: string): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCb(
      plain,
      salt,
      SCRYPT_KEYLEN,
      { N: SCRYPT_N, r: SCRYPT_R, p: SCRYPT_P },
      (err, derivedKey) => {
        if (err) {
          reject(err);
          return;
        }
        resolve(derivedKey);
      },
    );
  });
}

export async function hashSecret(plain: string): Promise<string> {
  if (!plain) {
    throw new Error('Secret must be a non-empty string');
  }
  const salt = randomBytes(SALT_BYTES).toString('hex');
  const derived = await deriveKey(plain, salt);
  return `scrypt$${salt}$${derived.toString('hex')}`;
}

export async function verifySecret(plain: string, stored: string): Promise<boolean> {
  if (!plain || !stored) {
    return false;
  }

  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }

  const salt = parts[1];
  const expectedHex = parts[2];
  if (
    !salt ||
    !expectedHex ||
    !HEX_PATTERN.test(salt) ||
    !HEX_PATTERN.test(expectedHex) ||
    expectedHex.length !== SCRYPT_KEYLEN * 2
  ) {
    return false;
  }

  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const actualBuf = await deriveKey(plain, salt);

  if (actualBuf.length !== expectedBuf.length) {
    return false;
  }

  return timingSafeEqual(actualBuf, expectedBuf);
}

export function generateOpaqueToken(): string {
  return randomBytes(32).toString('base64url');
}

export function hashToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}
