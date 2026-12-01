import { describe, expect, it } from 'vitest';

import { renderDocument } from '../../shared/documents.js';

describe('a printed document', () => {
  it('reads headings, bold, lines and paragraphs, and fills the placeholders', () => {
    const values: Record<string, string> = {
      id: '42',
      resumo: 'Sem **rede**',
      today: '1 de dezembro de 2026',
    };
    expect(
      renderDocument(
        '# Ordem de serviço {{id}}\n\n**Resumo:** {{resumo}}\nData: {{today}}\n---\n## Assinatura\n\n\n{{missing}}',
        (name) => values[name] ?? '',
      ),
    ).toEqual([
      { kind: 'title', spans: [{ text: 'Ordem de serviço 42' }] },
      {
        kind: 'paragraph',
        lines: [
          [{ text: 'Resumo:', bold: true }, { text: ' Sem **rede**' }],
          [{ text: 'Data: 1 de dezembro de 2026' }],
        ],
      },
      { kind: 'rule' },
      { kind: 'heading', spans: [{ text: 'Assinatura' }] },
      { kind: 'paragraph', lines: [[]] },
    ]);
  });
});
