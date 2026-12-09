import { describe, expect, it } from 'vitest';

import {
  MAX_MENTIONS,
  commentParts,
  commentText,
  mentionOf,
  mentionsOf,
} from '../../shared/comments.js';

describe('comment mentions', () => {
  it('splits a comment into text and mentions', () => {
    expect(commentParts('Oi @[Ana Souza](u-ana), veja.')).toEqual([
      { at: 0, text: 'Oi ' },
      { at: 3, mention: 'u-ana', name: 'Ana Souza' },
      { at: 22, text: ', veja.' },
    ]);
    expect(commentText('Oi @[Ana Souza](u-ana), veja.')).toBe(
      'Oi @Ana Souza, veja.',
    );
  });

  it('names each person once, up to the limit, and ignores what only looks like a mention', () => {
    expect(
      mentionsOf('@[A](u-1) @[A](u-1) @[B](u-2) @C [x](y) @[](u-3)'),
    ).toEqual(['u-1', 'u-2']);
    const many = Array.from(
      { length: MAX_MENTIONS + 3 },
      (_, index) => `@[P](u-${index})`,
    ).join(' ');
    expect(mentionsOf(many)).toHaveLength(MAX_MENTIONS);
  });

  it('writes a mention a name cannot break', () => {
    expect(mentionOf('u-ana', 'Ana ] (x)\nSouza')).toBe(
      '@[Ana   (x) Souza](u-ana)',
    );
    expect(mentionsOf(mentionOf('u-ana', 'Ana ] (x)\nSouza'))).toEqual([
      'u-ana',
    ]);
    expect(mentionOf('u-ana', ' ] ')).toBe('@[u-ana](u-ana)');
  });
});
