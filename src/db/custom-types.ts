import { customType } from 'drizzle-orm/pg-core';

const HEX_PATTERN = /^[0-9a-fA-F]*$/;

/**
 * Decodes Postgres `bytea` values returned by either `@neondatabase/serverless`
 * or `pg` into a Node `Buffer`. Supports `Buffer`, `Uint8Array`, and Postgres
 * `\x` hex-encoded strings.
 */
export function decodeBytea(value: unknown): Buffer {
  if (Buffer.isBuffer(value)) {
    return Buffer.from(value);
  }

  if (value instanceof Uint8Array) {
    return Buffer.from(value.buffer, value.byteOffset, value.byteLength);
  }

  if (typeof value === 'string') {
    if (!value.startsWith('\\x')) {
      throw new TypeError('Invalid bytea string: expected Postgres \\x hex prefix');
    }
    const hex = value.slice(2);
    if (hex.length % 2 !== 0 || !HEX_PATTERN.test(hex)) {
      throw new TypeError('Invalid bytea hex string: must have even length and valid hex digits');
    }
    return Buffer.from(hex, 'hex');
  }

  throw new TypeError(
    'Invalid bytea value: expected Buffer, Uint8Array, or Postgres \\x hex string',
  );
}

export const bytea = customType<{
  data: Buffer;
  driverData: Buffer | Uint8Array | string;
}>({
  dataType() {
    return 'bytea';
  },
  toDriver(value: Buffer): Buffer {
    return Buffer.isBuffer(value) ? value : Buffer.from(value);
  },
  fromDriver(value: Buffer | Uint8Array | string): Buffer {
    return decodeBytea(value);
  },
});
