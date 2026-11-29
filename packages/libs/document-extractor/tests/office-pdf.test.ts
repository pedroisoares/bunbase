import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, it } from 'vitest';

// Required as the worker requires it: on Bun, officeparser's ESM entry loses its named exports.
const { OfficeParser } = createRequire(import.meta.url)(
  'officeparser',
) as typeof import('officeparser');

it('reads PDF text through officeparser and its local PDF.js worker', async () => {
  const bytes = readFileSync(new URL('./fixtures/sample.pdf', import.meta.url));
  const ast = await OfficeParser.parseOffice(bytes, {
    ocr: false,
    extractAttachments: false,
    outputErrorToConsole: false,
  });
  expect(ast.toText().toLowerCase()).toContain('quokka pdf marker');
  expect(ast.content.length).toBeGreaterThan(0);
});
