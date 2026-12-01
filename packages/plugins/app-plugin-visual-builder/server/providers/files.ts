/**
 * Lists the files of the builder tables' attachment fields on the file storage settings page, with the disk they go to
 * and how many there are, when the application has the file plugin. Without it the builder still keeps attachment
 * fields, and an upload answers `FILES_UNAVAILABLE`.
 */
import { serverFileRepositoryManagerToken } from '@nocobase/app-plugin-file/server';
import type { AppPluginApplication } from '@nocobase/app-server/plugins';
import { ServiceProvider } from '@nocobase/service-provider';

import { VISUAL_BUILDER_PACKAGE } from '../../shared/access.js';
import { FILES_COLLECTION } from '../../shared/tables.js';

export class VisualBuilderFilesProvider extends ServiceProvider<AppPluginApplication> {
  public readonly name: string = `${VISUAL_BUILDER_PACKAGE}/files`;

  public override boot(): Promise<void> {
    const { container } = this.app;
    if (container.has(serverFileRepositoryManagerToken))
      container.resolve(serverFileRepositoryManagerToken).registerUsage({
        id: 'visualBuilder.attachments',
        title: {
          key: 'files.usage',
          ns: VISUAL_BUILDER_PACKAGE,
          defaultValue: 'Visual builder attachments',
        },
        plugin: VISUAL_BUILDER_PACKAGE,
        collection: FILES_COLLECTION,
        disk: { default: true },
        download: 'authenticated',
      });
    return Promise.resolve();
  }
}
