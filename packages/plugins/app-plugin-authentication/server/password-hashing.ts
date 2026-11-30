import * as nodeCrypto from 'node:crypto';
import { promisify } from 'node:util';
import { hashPassword, verifyPassword } from 'better-auth/crypto';

/** How new password hashes are made: argon2id (`Bun.password` on Bun) or scrypt (Better Auth's own format). */
export type PasswordHashAlgorithm = 'argon2id' | 'scrypt';

/** Chooses the algorithm of new password hashes; existing hashes of either kind keep verifying. */
export const PASSWORD_HASH_ENV = 'APP_PASSWORD_HASH';

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(input: { hash: string; password: string }): Promise<boolean>;
}

// The part of `Bun.password` used here, declared so the package builds on Node.js without `@types/bun`.
interface BunPassword {
  hash(
    password: string,
    options: {
      algorithm: 'argon2id';
      memoryCost: number;
      timeCost: number;
    },
  ): Promise<string>;
  verify(password: string, hash: string): Promise<boolean>;
}

// Node.js 24.7 added crypto.argon2; the module namespace is read so an older Node.js only loses argon2id.
type Argon2 = (
  algorithm: 'argon2id',
  parameters: {
    message: string | Buffer;
    nonce: Buffer;
    parallelism: number;
    tagLength: number;
    memory: number;
    passes: number;
  },
  callback: (error: Error | null, key: Buffer) => void,
) => void;

/** Bun.password's argon2id defaults, which every new argon2id hash here uses on either runtime. */
const ARGON2ID = {
  memoryCost: 65536,
  timeCost: 2,
  parallelism: 1,
  tagLength: 32,
};

function bunPassword(): BunPassword | undefined {
  return (globalThis as { Bun?: { password?: BunPassword } }).Bun?.password;
}

function nodeArgon2(): ((...args: Parameters<Argon2>) => void) | undefined {
  const argon2 = (nodeCrypto as { argon2?: Argon2 }).argon2;
  return argon2;
}

/**
 * The algorithm of new hashes: argon2id on Bun unless `APP_PASSWORD_HASH=scrypt`, scrypt on Node.js unless
 * `APP_PASSWORD_HASH=argon2id`, which needs Node.js 24.7 or newer there.
 */
export function resolvePasswordHashAlgorithm(
  env: Readonly<Record<string, string | undefined>> = process.env,
  onBun: boolean = bunPassword() !== undefined,
): PasswordHashAlgorithm {
  const requested = env[PASSWORD_HASH_ENV]?.trim().toLowerCase();
  if (!requested) return onBun ? 'argon2id' : 'scrypt';
  if (requested === 'scrypt') return 'scrypt';
  if (requested === 'argon2id') {
    if (onBun || nodeArgon2()) return 'argon2id';
    throw new Error(
      `${PASSWORD_HASH_ENV}=argon2id needs Bun or Node.js 24.7 or newer; this is Node.js ${process.version}.`,
    );
  }
  throw new Error(
    `${PASSWORD_HASH_ENV} must be argon2id or scrypt, not ${JSON.stringify(env[PASSWORD_HASH_ENV])}.`,
  );
}

const base64 = (bytes: Buffer): string =>
  bytes.toString('base64').replace(/=+$/u, '');

/** A PHC string (`$argon2id$v=19$m=…,t=…,p=…$salt$hash`), as Bun.password and the argon2 reference write it. */
function parseArgon2id(hash: string):
  | {
      memory: number;
      passes: number;
      parallelism: number;
      salt: Buffer;
      key: Buffer;
    }
  | undefined {
  const match =
    /^\$argon2id\$v=19\$m=(\d+),t=(\d+),p=(\d+)\$([A-Za-z0-9+/]+)\$([A-Za-z0-9+/]+)$/u.exec(
      hash,
    );
  if (!match) return undefined;
  return {
    memory: Number(match[1]),
    passes: Number(match[2]),
    parallelism: Number(match[3]),
    salt: Buffer.from(match[4], 'base64'),
    key: Buffer.from(match[5], 'base64'),
  };
}

async function argon2idKey(
  argon2: Argon2,
  password: string,
  parameters: {
    salt: Buffer;
    memory: number;
    passes: number;
    parallelism: number;
    tagLength: number;
  },
): Promise<Buffer> {
  return promisify(argon2)('argon2id', {
    message: password,
    nonce: parameters.salt,
    parallelism: parameters.parallelism,
    tagLength: parameters.tagLength,
    memory: parameters.memory,
    passes: parameters.passes,
  });
}

async function hashArgon2id(password: string): Promise<string> {
  const bun = bunPassword();
  if (bun)
    return bun.hash(password, {
      algorithm: 'argon2id',
      memoryCost: ARGON2ID.memoryCost,
      timeCost: ARGON2ID.timeCost,
    });
  const argon2 = nodeArgon2();
  if (!argon2)
    throw new Error(
      `argon2id password hashes need Bun or Node.js 24.7 or newer; this is Node.js ${process.version}.`,
    );
  const salt = nodeCrypto.randomBytes(16);
  const key = await argon2idKey(argon2, password, {
    salt,
    memory: ARGON2ID.memoryCost,
    passes: ARGON2ID.timeCost,
    parallelism: ARGON2ID.parallelism,
    tagLength: ARGON2ID.tagLength,
  });
  return `$argon2id$v=19$m=${ARGON2ID.memoryCost},t=${ARGON2ID.timeCost},p=${ARGON2ID.parallelism}$${base64(salt)}$${base64(key)}`;
}

async function verifyArgon2id(
  hash: string,
  password: string,
): Promise<boolean> {
  const bun = bunPassword();
  if (bun) return bun.verify(password, hash);
  const parsed = parseArgon2id(hash);
  if (!parsed) throw new Error('Invalid password hash');
  const argon2 = nodeArgon2();
  if (!argon2)
    throw new Error(
      `This password was hashed with argon2id, which needs Bun or Node.js 24.7 or newer to verify; this is Node.js ${process.version}.`,
    );
  const key = await argon2idKey(argon2, password, {
    ...parsed,
    tagLength: parsed.key.length,
  });
  return (
    key.length === parsed.key.length &&
    nodeCrypto.timingSafeEqual(key, parsed.key)
  );
}

/**
 * Better Auth's `emailAndPassword.password`. New hashes use `algorithm`; a stored hash is verified by its own format,
 * so scrypt hashes made before (and by seeds that call Better Auth's `hashPassword`) keep working after the switch to
 * argon2id, and argon2id hashes made on Bun verify on Node.js 24.7 or newer. Passwords are NFKC-normalized first, as
 * Better Auth's scrypt does.
 */
export function createPasswordHasher(
  algorithm: PasswordHashAlgorithm = resolvePasswordHashAlgorithm(),
): PasswordHasher {
  return {
    hash: (password) =>
      algorithm === 'argon2id'
        ? hashArgon2id(password.normalize('NFKC'))
        : hashPassword(password),
    verify: ({ hash, password }) =>
      hash.startsWith('$argon2id$')
        ? verifyArgon2id(hash, password.normalize('NFKC'))
        : verifyPassword({ hash, password }),
  };
}
