# @nocobase/app-plugin-visual-builder

The visual builder: building systems through the interface, without code and without AI, for teams that have no access to AI models, paid or self-hosted. The AI assistant stays the default way to build a NocoBase 3 application; the visual builder is the fallback, and like the assistant it is reserved for the people an administrator trusts to design systems.

It provides the permission, the entry page, a table manager on the database builder, and the records of each table behind a permission per table. Later versions add pages assembled from blocks and simple rules.

## Register the plugin

```ts
// server/plugins.ts
visualBuilder;

// client/plugins.ts
visualBuilder();
```

Register Authentication and Authorization before it on both runtimes; the routes resolve both. Both application templates register it.

## Access

The plugin registers one settings item, `visualBuilder.studio`, listed under a Visual builder subsection of administration in the permission workspace:

| Action   | Title in the permission workspace | What it allows                                                                            |
| -------- | --------------------------------- | ----------------------------------------------------------------------------------------- |
| `use`    | Use                               | System settings › Data › Visual builder and every `/api/visualBuilder` route              |
| `manage` | Manage tables                     | Creating, altering and dropping the tables the builder owns, checked in addition to `use` |

No permission set holds either action by default, the default member set included; an unrestricted set (root) always holds both. Grant them to the IT systems team and to technical users who design systems, never to every member. Hiding the page is not the protection: every route requires `use` before it reads anything and answers 403 without it.

The client entry exports `BUILDER_USE` and `BUILDER_MANAGE`, so an application page built on the builder declares its route with the same grant.

## Tables

System settings › Data › Visual builder lists the builder's tables; each opens over the list at `visual-builder/tables/:table` with its fields. A holder of `manage` creates a table with its first fields, edits titles and descriptions, adds, edits and drops fields, and drops tables. The rules keep a change from surprising the data already stored:

- **Kept apart.** The builder owns only the collections it created: a table named `loanRequests` is the collection `bbLoanRequests` and the physical table `bb_loan_requests`. It never lists, reads or changes a collection the application's code defines, whatever its name.
- **Names.** A table or field name starts with a lowercase letter and holds only letters and digits (`dueDate`), at most 40 characters; it cannot be renamed. Titles and descriptions can change at any time.
- **Field types.** `text` (255 characters), `longText`, `integer`, `decimal` (14 digits, 2 after the point), `boolean`, `date`, `datetime` and `choice` (a fixed list of values). Every table also gets `id`, `createdAt` and `updatedAt`, which cannot be changed or dropped.
- **Added fields are optional.** A field created with the table may be required; a field added later never is, because existing records have no value for it.
- **Choices only grow.** A choice field's choices can be added, never removed, because records may hold them.
- **Drops are confirmed.** Before a table or field is dropped, the page shows how many records lose data, from a dry run on the database builder, and the drop runs only with `confirm` set to the exact name.

Relations between tables are not in this version.

## Records and their permission

Building a table grants nothing on its data. Each builder table is a record of the `visualBuilder.table` resource type, with the actions `read`, `create`, `update` and `delete`; a permission set holds them on one table (`id` is the table name) or on every table (`id: '*'`, which covers the tables created later). No permission set holds any of them by default; an unrestricted one (root) holds them all. The client adds a **Builder tables** tab to each role in Roles and permissions, where the actions are ticked per table and saved with the rest of the role; ticking `create`, `update` or `delete` ticks `read` too. A grant on a table that was deleted stays listed there until it is cleared.

The table page has a **Records** tab that lists the records, newest first, and adds, changes and deletes them as the viewer's grants on that table allow. Values are checked against the table's fields as they are now: kind, whether the field is required, and its choices. `id`, `createdAt` and `updatedAt` are filled by the server.

The `shared/data.ts` export carries the resource type, its actions, `tableAccess(table, action)` for a check, and the record types.

## Endpoints

The builder routes require `use`; those marked _manage_ also require `manage`. `GET /api/visualBuilder/tables` also answers a holder of `authorization.permission-sets` `read`, so the role editor can list the tables. The data routes require only the named action on the table in the path.

| Method and path                                                               | Returns                                                                                |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `GET /api/visualBuilder/me`                                                   | `{ data: { manageTables } }`: whether the caller also holds `manage`.                  |
| `GET /api/visualBuilder/tables`                                               | `{ data: TableSummary[], meta: { total } }`, sorted by title.                          |
| `POST /api/visualBuilder/tables` (_manage_)                                   | 201 with the created table and its fields.                                             |
| `GET /api/visualBuilder/tables/{table}`                                       | The table and its fields.                                                              |
| `PATCH /api/visualBuilder/tables/{table}` (_manage_)                          | The table, with its new `title` and `description`.                                     |
| `DELETE /api/visualBuilder/tables/{table}?confirm=` (_manage_)                | 204 once `confirm` equals the table's name.                                            |
| `POST /api/visualBuilder/tables/{table}/fields` (_manage_)                    | 201 with the table, the field added as optional.                                       |
| `PATCH /api/visualBuilder/tables/{table}/fields/{field}` (_manage_)           | The table, with the field's new `title`, `description` or added `choices`.             |
| `DELETE /api/visualBuilder/tables/{table}/fields/{field}?confirm=` (_manage_) | 204 once `confirm` equals the field's name.                                            |
| `POST /api/visualBuilder/previewChange` (_manage_)                            | `{ destructive, affectedRecords?, sql, warnings }` for a change, without applying it.  |
| `GET /api/visualBuilder/data`                                                 | The tables the caller may `read`, as `{ data: TableSummary[], meta: { total } }`.      |
| `GET /api/visualBuilder/data/{table}` (`read`)                                | The table's fields and `permissions: { create, update, delete }` for the caller.       |
| `GET /api/visualBuilder/data/{table}/records?page=&pageSize=` (`read`)        | `{ data: Record[], meta: { page, pageSize, total } }`, newest first, up to 100 a page. |
| `POST /api/visualBuilder/data/{table}/records` (`create`)                     | 201 with the record, from `{ values }`.                                                |
| `GET /api/visualBuilder/data/{table}/records/{id}` (`read`)                   | The record.                                                                            |
| `PATCH /api/visualBuilder/data/{table}/records/{id}` (`update`)               | The record, with the fields `values` names changed.                                    |
| `DELETE /api/visualBuilder/data/{table}/records/{id}` (`delete`)              | 204.                                                                                   |

Failures use the standard `/api` error body: 401 without a sign-in, 403 (`AUTHORIZATION_DENIED`) without the action, 404 (`TABLE_NOT_FOUND`, `FIELD_NOT_FOUND`, `RECORD_NOT_FOUND`), 409 (`TABLE_EXISTS`, `FIELD_EXISTS`), and 400 with the reason `INVALID_INPUT` (naming each refused value in `fieldViolations`), `CHOICES_REMOVED` or `CONFIRMATION_REQUIRED`. A data route checks the grant before anything else, so a caller without it gets 403 whether or not the table exists.

## Verification

```bash
bun run --filter @nocobase/app-plugin-visual-builder lint
bun run --filter @nocobase/app-plugin-visual-builder typecheck
bun run --filter @nocobase/app-plugin-visual-builder test
bun run --filter @nocobase/app-plugin-visual-builder build
```
