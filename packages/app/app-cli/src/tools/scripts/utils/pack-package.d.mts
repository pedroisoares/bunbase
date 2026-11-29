export const PUBLISH_CONFIG_FIELDS: readonly string[];
export function applyPublishConfig<T extends Record<string, unknown>>(
  manifest: T,
): T;
export function bunExecutable(): string;
export function packWorkspacePackage(options: {
  directory: string;
  archivePath: string;
  ignoreScripts?: boolean;
  env?: NodeJS.ProcessEnv;
}): Promise<void>;
