import { hashPassword } from 'better-auth/crypto';
import * as nodeCrypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import {
  createPasswordHasher,
  resolvePasswordHashAlgorithm,
} from '../../password-hashing.js';

const onBun = typeof process.versions.bun === 'string';
const argon2Available =
  onBun || typeof (nodeCrypto as { argon2?: unknown }).argon2 === 'function';

describe('password hashing', () => {
  it('hashes with argon2id on Bun and scrypt on Node.js unless APP_PASSWORD_HASH says otherwise', () => {
    expect(resolvePasswordHashAlgorithm({}, true)).toBe('argon2id');
    expect(resolvePasswordHashAlgorithm({}, false)).toBe('scrypt');
    expect(
      resolvePasswordHashAlgorithm({ APP_PASSWORD_HASH: ' SCRYPT ' }, true),
    ).toBe('scrypt');
    expect(() =>
      resolvePasswordHashAlgorithm({ APP_PASSWORD_HASH: 'bcrypt' }, true),
    ).toThrow('APP_PASSWORD_HASH must be argon2id or scrypt');
  });

  it.runIf(argon2Available)(
    'writes argon2id PHC strings and verifies them with NFKC-normalized passwords',
    async () => {
      const hasher = createPasswordHasher('argon2id');
      const hash = await hasher.hash('Sénha-forte-1');
      expect(hash).toMatch(/^\$argon2id\$v=19\$m=65536,t=2,p=1\$/u);
      await expect(
        hasher.verify({ hash, password: 'Sénha-forte-1' }),
      ).resolves.toBe(true);
      await expect(
        hasher.verify({ hash, password: 'Senha-forte-1' }),
      ).resolves.toBe(false);
    },
  );

  it.runIf(argon2Available)(
    'verifies an argon2id hash written by the reference format on either runtime',
    async () => {
      // `Bun.password.hash('correct horse', { algorithm: 'argon2id' })` on Bun 1.4.4.
      const fromBun =
        '$argon2id$v=19$m=65536,t=2,p=1$MgUApz3A4hUpHL1fdvb11XzaFyMgN7Xs89FvLfYgSHU$sRPCyFX6y5kMm3/XEESEmvrM+u2E/K2qk/ye73ZPS60';
      const hasher = createPasswordHasher('scrypt');
      await expect(
        hasher.verify({ hash: fromBun, password: 'correct horse' }),
      ).resolves.toBe(true);
      await expect(
        hasher.verify({ hash: fromBun, password: 'correct horses' }),
      ).resolves.toBe(false);
    },
  );

  it('keeps verifying Better Auth scrypt hashes after switching to argon2id', async () => {
    const legacy = await hashPassword('admin123');
    for (const algorithm of ['scrypt', 'argon2id'] as const) {
      const hasher = createPasswordHasher(algorithm);
      await expect(
        hasher.verify({ hash: legacy, password: 'admin123' }),
      ).resolves.toBe(true);
      await expect(
        hasher.verify({ hash: legacy, password: 'admin1234' }),
      ).resolves.toBe(false);
    }
    const scrypt = await createPasswordHasher('scrypt').hash('admin123');
    expect(scrypt).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/u);
  });
});
