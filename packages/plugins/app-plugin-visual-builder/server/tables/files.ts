/**
 * The files of the builder tables' attachment fields. The file plugin's server repository stores the bytes on a Drive
 * disk and inserts the row into `FILES_COLLECTION`, stamped with the table, the field, the record and the uploader; the
 * Drive manager reads and deletes the bytes. Both are asked on each use, so an application without the file plugin
 * keeps working and answers 400 `FILES_UNAVAILABLE` only when a file is uploaded.
 *
 * Nothing is served at the repository's access path: the bytes are streamed by the builder's own route, after the
 * caller's grant on the table is checked. Who may read or change the files is decided by the routes, per table, as for
 * the records; this service assumes the caller may.
 */
import { Readable } from 'node:stream';

import { ApiError } from '@nocobase/app-server/router';
import type { DatabaseConnection } from '@nocobase/db';

import { VISUAL_BUILDER_NAMESPACE } from '../../shared/access.js';
import type { RecordFile } from '../../shared/data.js';
import {
  FILES_COLLECTION,
  MAX_FILES_PER_FIELD,
  type TableView,
} from '../../shared/tables.js';

const domain = VISUAL_BUILDER_NAMESPACE;

/** Required by the file repository; nothing is served there. */
export const FILES_ACCESS_PATH = '/uploads/visual-builder';

/** The file plugin's server repository, as far as uploading goes (`ServerFileRepositoryManager`). */
export interface FileUploader {
  repository(
    collection: string,
    options: {
      readonly disk: string;
      readonly accessPath: string;
      readonly policy: {
        readonly read: true;
        readonly create: {
          readonly scope: true;
          readonly defaults: Readonly<Record<string, string | number>>;
        };
        readonly update: false;
        readonly delete: false;
      };
    },
  ): {
    uploadOne(input: { readonly file: File }): Promise<{
      readonly record: { readonly id: string | number };
    }>;
  };
}

/** A Drive manager, as far as reading and deleting go. */
export interface FileDisks {
  use(disk: string): {
    getStream(key: string): Promise<Readable>;
    delete(key: string): Promise<void>;
  };
}

export interface FilesDeps {
  readonly connection: () => DatabaseConnection;
  /** Null when the application registers no file plugin. */
  readonly uploader: () => FileUploader | null;
  readonly disks: () => FileDisks | null;
  /** The Drive disk new files go to. */
  readonly disk: () => string;
  readonly onError?: (error: unknown) => void;
}

/** Raster images a browser shows in place; anything else, SVG included, is downloaded. */
const PREVIEWABLE = new Set([
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/avif',
  'image/bmp',
]);

export function filesUnavailable(): ApiError {
  return new ApiError({
    status: 'FAILED_PRECONDITION',
    reason: 'FILES_UNAVAILABLE',
    domain,
    message: 'This application stores no files.',
  });
}

function fileNotFound(id: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'FILE_NOT_FOUND',
    domain,
    message: `The record has no file "${id}".`,
  });
}

function notAttachment(table: string, field: string): ApiError {
  return new ApiError({
    status: 'NOT_FOUND',
    reason: 'FIELD_NOT_FOUND',
    domain,
    message: `The builder table "${table}" has no attachment field "${field}".`,
  });
}

/** `filename*` per RFC 5987, so any name survives; the plain `filename` is an ASCII fallback. */
export function contentDisposition(
  kind: 'inline' | 'attachment',
  filename: string,
): string {
  const ascii = filename.replace(/[^\x20-\x7e]|["\\]/gu, '_') || 'file';
  const encoded = encodeURIComponent(filename).replace(
    /['()*]/gu,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `${kind}; filename="${ascii}"; filename*=UTF-8''${encoded}`;
}

const MIME = /^[a-z0-9][a-z0-9!#$&^_.+-]*\/[a-z0-9][a-z0-9!#$&^_.+-]*$/iu;

/** The headers a file is served with: in place only for a raster image, unless a download is asked for. */
export function contentHeaders(
  file: RecordFile,
  download: boolean,
): Record<string, string> {
  const inline = file.previewable && !download;
  const type = file.mimeType.split(';')[0]?.trim() ?? '';
  return {
    'Content-Type': MIME.test(type) ? type : 'application/octet-stream',
    'Content-Length': String(file.size),
    'Content-Disposition': contentDisposition(
      inline ? 'inline' : 'attachment',
      file.filename,
    ),
    'X-Content-Type-Options': 'nosniff',
    'Content-Security-Policy': "sandbox; default-src 'none'",
    'Cache-Control': 'private, no-store',
  };
}

interface FileRow {
  readonly id: string;
  readonly disk: string;
  readonly key: string;
  readonly field: string;
  readonly filename: string;
  readonly mimeType: string;
  readonly size: number;
  readonly createdAt: string;
}

function rowOf(row: Record<string, unknown>): FileRow {
  return {
    id: String(row.id),
    disk: String(row.disk),
    key: String(row.key),
    field: String(row.field),
    filename: String(row.filename),
    mimeType: String(row.mimeType),
    size: Number(row.size),
    createdAt: new Date(row.createdAt as string | Date).toISOString(),
  };
}

function viewOf(row: FileRow): RecordFile {
  const type = row.mimeType.split(';')[0]?.trim().toLowerCase() ?? '';
  return {
    id: row.id,
    field: row.field,
    filename: row.filename,
    mimeType: row.mimeType,
    size: row.size,
    createdAt: row.createdAt,
    previewable: PREVIEWABLE.has(type),
  };
}

export class VisualBuilderFiles {
  public constructor(private readonly deps: FilesDeps) {}

  /** The files of one record, oldest first. */
  public async list(table: TableView, id: number): Promise<RecordFile[]> {
    return (await this.rows(table.name, id)).map(viewOf);
  }

  /** Stores `file` in the record's attachment field `field`. */
  public async upload(
    table: TableView,
    id: number,
    field: string,
    file: File,
    uploadedBy: string | undefined,
  ): Promise<RecordFile> {
    if (
      !table.fields.some(
        (item) => item.name === field && item.kind === 'attachment',
      )
    )
      throw notAttachment(table.name, field);
    const held = (await this.rows(table.name, id)).filter(
      (row) => row.field === field,
    ).length;
    if (held >= MAX_FILES_PER_FIELD)
      throw new ApiError({
        status: 'FAILED_PRECONDITION',
        reason: 'TOO_MANY_FILES',
        domain,
        message: `A field holds at most ${MAX_FILES_PER_FIELD} files.`,
        metadata: { max: String(MAX_FILES_PER_FIELD) },
      });
    const uploader = this.deps.uploader();
    if (!uploader) throw filesUnavailable();
    const { record } = await uploader
      .repository(FILES_COLLECTION, {
        disk: this.deps.disk(),
        accessPath: FILES_ACCESS_PATH,
        policy: {
          read: true,
          create: {
            scope: true,
            defaults: {
              builderTable: table.name,
              field,
              recordId: id,
              ...(uploadedBy === undefined ? {} : { uploadedBy }),
            },
          },
          update: false,
          delete: false,
        },
      })
      .uploadOne({ file });
    return viewOf(await this.require(table.name, id, String(record.id)));
  }

  /** One file of the record, and its bytes. */
  public async content(
    table: TableView,
    id: number,
    fileId: string,
  ): Promise<{ file: RecordFile; body: ReadableStream<Uint8Array> }> {
    const row = await this.require(table.name, id, fileId);
    const disks = this.deps.disks();
    if (!disks) throw filesUnavailable();
    const stream = await disks.use(row.disk).getStream(row.key);
    return {
      file: viewOf(row),
      body: Readable.toWeb(stream) as ReadableStream<Uint8Array>,
    };
  }

  /** Deletes one file of the record. */
  public async remove(
    table: TableView,
    id: number,
    fileId: string,
  ): Promise<RecordFile> {
    const row = await this.require(table.name, id, fileId);
    await this.purge([row]);
    return viewOf(row);
  }

  /** Deletes every file of a record, after the record is deleted. */
  public async removeRecord(table: string, id: number): Promise<void> {
    await this.purge(await this.rows(table, id));
  }

  /** Deletes every file of a table's field, or of the whole table, after it is dropped. */
  public async removeAll(table: string, field?: string): Promise<void> {
    const rows = await this.deps
      .connection()
      .repository(FILES_COLLECTION)
      .findMany({
        filter: {
          builderTable: table,
          ...(field === undefined ? {} : { field }),
        } as never,
      });
    await this.purge(rows.map(rowOf));
  }

  private async rows(table: string, id: number): Promise<FileRow[]> {
    const rows = await this.deps
      .connection()
      .repository(FILES_COLLECTION)
      .findMany({
        filter: { builderTable: table, recordId: id } as never,
        sort: (sort) => [sort.field('createdAt').asc(), sort.field('id').asc()],
      });
    return rows.map(rowOf);
  }

  private async require(
    table: string,
    id: number,
    fileId: string,
  ): Promise<FileRow> {
    const row = await this.deps
      .connection()
      .repository(FILES_COLLECTION)
      .findOne({
        filter: { id: fileId, builderTable: table, recordId: id } as never,
      });
    if (!row) throw fileNotFound(fileId);
    return rowOf(row);
  }

  /** Deletes the rows, then their bytes; a byte that cannot be deleted is left behind and only logged. */
  private async purge(rows: readonly FileRow[]): Promise<void> {
    if (!rows.length) return;
    const repository = this.deps.connection().repository(FILES_COLLECTION);
    for (const row of rows)
      await repository.deleteOne({ filter: { id: row.id } as never });
    const disks = this.deps.disks();
    for (const row of rows) {
      try {
        await disks?.use(row.disk).delete(row.key);
      } catch (error) {
        this.deps.onError?.(error);
      }
    }
  }
}
