import { describe, expect, it } from 'vitest';

import { crc32, zipFiles } from '../../client/lib/zip.js';

describe('zipFiles', () => {
  it('computes the CRC-32 ZIP stores', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('writes each file with its UTF-8 name and a central directory that finds it', () => {
    const archive = zipFiles([
      { path: 'server/loans/config.ts', content: 'export const A = 1;\n' },
      { path: 'EXPORT-empréstimos.md', content: '# Empréstimos\n' },
    ]);
    const view = new DataView(archive.buffer);
    expect(view.getUint32(0, true)).toBe(0x04034b50);
    const end = archive.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(2);
    const directory = view.getUint32(end + 16, true);
    expect(view.getUint32(directory, true)).toBe(0x02014b50);
    const nameLength = view.getUint16(directory + 28, true);
    expect(
      new TextDecoder().decode(
        archive.slice(directory + 46, directory + 46 + nameLength),
      ),
    ).toBe('server/loans/config.ts');
    const second = new TextDecoder().decode(archive);
    expect(second).toContain('EXPORT-empréstimos.md');
    expect(second).toContain('# Empréstimos');
  });
});
