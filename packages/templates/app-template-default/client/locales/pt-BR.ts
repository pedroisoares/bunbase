import fileUi from '../extensions/nocobase-file-component-ui/locales/pt-BR.js';
import type { AppResource } from './en-US.js';
import systemPtBR from './system/pt-BR.js';

const ptBR: AppResource = {
  // The template's own copy; see `./en-US.ts`.
  ...systemPtBR,
  ...fileUi,
};

export default ptBR;
