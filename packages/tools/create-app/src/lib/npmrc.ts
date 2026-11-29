export interface BuildNpmrcOptions {
  readonly nocobaseRegistry?: string;
}

/**
 * Persist only an explicit NocoBase scope override; inherit other package-manager settings. Bun reads scoped
 * registries from a project's `.npmrc`. Without an override there is nothing to write, and the file is left out.
 */
export function buildNpmrcFile(options: BuildNpmrcOptions): string {
  return options.nocobaseRegistry === undefined
    ? ''
    : `@nocobase:registry=${options.nocobaseRegistry}\n`;
}
