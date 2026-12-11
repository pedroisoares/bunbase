import { COLOR_KINDS, LIST_KINDS, type PageBlock } from '../../shared/pages.js';

/**
 * The groups the settings of a block fall in, as the object inspector lists them: what the block is and where it sits
 * (`general`), what it shows (`data`), how it looks (`appearance`) and what it does (`behaviour`).
 */
export const SETTINGS_SECTIONS = [
  'general',
  'data',
  'appearance',
  'behaviour',
] as const;

export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

/**
 * The groups of settings a block of `kind` has: every block has a general and a data group, a block that colours badges
 * or rows an appearance group, and a block that opens a page or changes its record a behaviour group. An external block
 * keeps all its settings in one group.
 */
export function blockSections(
  block: Pick<PageBlock, 'kind'>,
  hasPages: boolean,
): readonly SettingsSection[] {
  if (block.kind === 'external') return ['general'];
  return SETTINGS_SECTIONS.filter((section) => {
    if (section === 'appearance')
      return COLOR_KINDS.includes(block.kind) || block.kind === 'table';
    if (section === 'behaviour')
      return (
        block.kind === 'details' ||
        (hasPages && LIST_KINDS.includes(block.kind))
      );
    return true;
  });
}
