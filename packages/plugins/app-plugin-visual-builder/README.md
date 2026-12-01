# @nocobase/app-plugin-visual-builder

The visual builder: building systems through the interface, without code and without AI, for teams that have no access to AI models, paid or self-hosted. The AI assistant stays the default way to build a NocoBase 3 application; the visual builder is the fallback, and like the assistant it is reserved for the people an administrator trusts to design systems.

It provides the permission, the entry page, a table manager on the database builder, the records of each table behind a permission per table, pages assembled from blocks for the people who use a system, and simple rules that notify people when records change.

## Register the plugin

```ts
// server/plugins.ts
visualBuilder;

// client/plugins.ts
visualBuilder();
```

Register Authentication and Authorization before it on both runtimes; the routes resolve both. Rules send through Notification, and find people through Users; without Notification rules are kept and send nothing, and without Users a rule can notify roles only. Both application templates register it.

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
- **Field types.** `text` (255 characters), `longText`, `integer`, `decimal` (14 digits, 2 after the point), `boolean`, `date`, `datetime`, `choice` (a fixed list of values) and `link` (a record of another builder table, or of the same one, named by `target`). Every table also gets `id`, `createdAt` and `updatedAt`, which cannot be changed or dropped.
- **Unique values.** A text, integer, decimal, date, datetime or choice field may be `unique`: no two records hold the same value. Adding a unique field to a table whose records already repeat a value is refused with `VALUES_NOT_UNIQUE`.
- **Added fields are optional.** A field created with the table may be required; a field added later never is, because existing records have no value for it.
- **Choices only grow.** A choice field's choices can be added, never removed, because records may hold them.
- **Drops are confirmed.** Before a table or field is dropped, the page shows how many records lose data, from a dry run on the database builder, and the drop runs only with `confirm` set to the exact name.

A `link` field stores the `id` of the linked record in the column `{field}Id`, indexed, without a database foreign key: the records API checks that the linked record exists, and refuses to delete a record other records link to (`RECORD_LINKED`; a record that links only to itself may go). A table other tables link to cannot be dropped (`TABLE_LINKED`) until those link fields are. A linked record is named by the first text field of its table, otherwise `#id`.

## Records and their permission

Building a table grants nothing on its data. Each builder table is a record of the `visualBuilder.table` resource type, with the actions `read`, `create`, `update` and `delete`; a permission set holds them on one table (`id` is the table name) or on every table (`id: '*'`, which covers the tables created later). No permission set holds any of them by default; an unrestricted one (root) holds them all. The client adds a **Builder tables** tab to each role in Roles and permissions, where the actions are ticked per table and saved with the rest of the role; ticking `create`, `update` or `delete` ticks `read` too. A grant on a table that was deleted stays listed there until it is cleared.

The table page has a **Records** tab that lists the records, newest first, and adds, changes and deletes them as the viewer's grants on that table allow. Values are checked against the table's fields as they are now: kind, whether the field is required, its choices, unique values and linked records. A link field is chosen from a search over the linked table's names, and the list shows the linked record's name. `id`, `createdAt` and `updatedAt` are filled by the server.

The `shared/data.ts` export carries the resource type, its actions, `tableAccess(table, action)` for a check, and the record types.

## Pages

A page shows one builder table to the people who use a system, through blocks shown from top to bottom:

| Block     | Shows                                                                                                                               |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `table`   | The records, newest first, with the chosen fields as columns; a row is selected for a details block                                 |
| `form`    | A form with the chosen fields that adds a record; it must offer every required field                                                |
| `details` | The chosen fields of the selected record, with edit (of those fields) and delete as the grants allow                                |
| `related` | The records of another table whose link field `via` points to the selected record, with a button that adds one already linked to it |

A holder of `use` builds pages under System settings › Data › Visual builder: a new page starts on its table with a table block and a form block, and its editor at `visual-builder/pages/:page` adds, orders, titles and removes blocks and picks their fields. A form never offers `id`, `createdAt` or `updatedAt`; the other blocks may show them. Pages are stored in the `visualBuilderPages` collection, which the plugin's migration creates.

People open pages under **Pages** in the application's menu (`/pages`, and a page at `/pages/:page`), behind the page grant `visual-builder-pages` (Page access in the role editor; `PAGES_PAGE_ID` in `shared/pages.ts`). The grant only opens the menu entry: a page is listed, and opens, only for someone who may `read` its table, and its form, edit and delete follow the same grants on the table as the records API. A page grants nothing, so the IT team builds pages and the administrator decides who uses each table.

A page whose table loses a field keeps working with the fields left; a form that then misses a required field is refused by the records API until the page is fixed. A page whose table is dropped is no longer listed.

## Rules

A rule notifies people when a record of a builder table is `created`, `updated` or `deleted`, optionally only when one field holds a value (a text, choice, number, yes or no, or date field). For a change, a rule with a condition fires when the record comes to meet it: the record before the change did not, the record after it does («when Status becomes Approved»), and later changes while it still does send nothing. A rule without a condition fires on every change.

A rule notifies the members of the roles it names (the people a permission set is assigned to directly) and the people it names, once each. Only those who may `read` the table receive it, checked as they would be when signed in, because the message shows record values; the person who made the change never does. The message has a title and an optional text in which `{{field}}` is replaced by the record's value (`{{id}}` too); yes or no is written ✓ or ✗ and an instant as `YYYY-MM-DD HH:mm UTC`. A rule may name a page of the same table, which the notification opens. A rule can be switched off.

Rules send through the notification plugin as the kind `visualBuilder.rule` (in-app required, push on, email off by default, as each person chooses), listed in the notification settings. They fire after the record routes have saved the change, so a failure to notify is logged and never fails the change. A holder of `use` builds rules under System settings › Data › Visual builder; rules are stored in the `visualBuilderRules` collection, which the plugin's second migration creates. A rule is checked against its table when saved; a rule whose condition field is later dropped never fires, and a placeholder whose field is dropped is left empty.

## Export to code

A holder of `use` and `manage` exports tables, and the pages that show them, as TypeScript for an application made from the default template, so a system that grew in the builder can move to the code path, with or without AI, without being rebuilt. System settings › Data › Visual builder › Export to code asks for a module name (camel case: the folders, the API path `/api/{module}` and the role editor section), the section's title and the tables, and downloads a ZIP archive the browser builds. Nothing changes in the running application until a developer adds the files and runs the migrations.

The archive holds, relative to the application root:

- `database/main/migrations/{stamp}_create_{table}.ts`, one per table, a linked table before the tables that link to it, irreversible: it creates the table and, where the builder made it, copies the builder table's records in (oldest first, with their dates, numbered again from 1, and links following the records they linked to). A copy rather than a rename, because a collection with stored titles cannot be renamed atomically. A last migration, `{stamp}_drop_builder_tables.ts`, drops the builder tables, so the builder stops listing them. A table that links to another must be exported with it (`LINK_TARGET_NOT_EXPORTED`).
- `server/{module}/`: `config.ts` with the tables, and `records.ts`, `routes.ts` and `provider.ts`, the same in every export. Each table becomes the composite business object `{module}.{table}` with `view`, `create`, `edit` and `delete` in the module's section, and the routes `GET`/`POST /api/{module}/{table}` and `GET`/`PATCH`/`DELETE /api/{module}/{table}/{id}`, which check values as the builder does and read and write only through the policy the action grants.
- `client/pages/{module}/`: one page per exported page with its blocks, their routes (each its own page grant), `permissions.ts` for `client/pages/settings/permission-workspace.ts`, and `locales.ts` in English, Portuguese and Chinese.
- `EXPORT-{module}.md`: the lines to add to the application, the commands to run, and what is left out.

Rules and related blocks are not exported: the generated code sends no notifications, and `EXPORT-{module}.md` names the pages whose related blocks were left out. Grants on the builder tables do not carry over to the business objects.

## Endpoints

The builder routes require `use`; those marked _manage_ also require `manage`. `GET /api/visualBuilder/tables` also answers a holder of `authorization.permission-sets` `read`, so the role editor can list the tables. The data routes require only the named action on the table in the path, and the `pageViews` routes only a sign-in, answering what the caller may read.

| Method and path                                                                | Returns                                                                                                                                                                                                                |
| ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET /api/visualBuilder/me`                                                    | `{ data: { manageTables } }`: whether the caller also holds `manage`.                                                                                                                                                  |
| `GET /api/visualBuilder/tables`                                                | `{ data: TableSummary[], meta: { total } }`, sorted by title.                                                                                                                                                          |
| `POST /api/visualBuilder/tables` (_manage_)                                    | 201 with the created table and its fields.                                                                                                                                                                             |
| `GET /api/visualBuilder/tables/{table}`                                        | The table and its fields.                                                                                                                                                                                              |
| `PATCH /api/visualBuilder/tables/{table}` (_manage_)                           | The table, with its new `title` and `description`.                                                                                                                                                                     |
| `DELETE /api/visualBuilder/tables/{table}?confirm=` (_manage_)                 | 204 once `confirm` equals the table's name.                                                                                                                                                                            |
| `POST /api/visualBuilder/tables/{table}/fields` (_manage_)                     | 201 with the table, the field added as optional.                                                                                                                                                                       |
| `PATCH /api/visualBuilder/tables/{table}/fields/{field}` (_manage_)            | The table, with the field's new `title`, `description` or added `choices`.                                                                                                                                             |
| `DELETE /api/visualBuilder/tables/{table}/fields/{field}?confirm=` (_manage_)  | 204 once `confirm` equals the field's name.                                                                                                                                                                            |
| `POST /api/visualBuilder/previewChange` (_manage_)                             | `{ destructive, affectedRecords?, sql, warnings }` for a change, without applying it.                                                                                                                                  |
| `GET /api/visualBuilder/data`                                                  | The tables the caller may `read`, as `{ data: TableSummary[], meta: { total } }`.                                                                                                                                      |
| `GET /api/visualBuilder/data/{table}` (`read`)                                 | The table's fields and `permissions: { create, update, delete }` for the caller.                                                                                                                                       |
| `GET /api/visualBuilder/data/{table}/records?page=&pageSize=&filter=` (`read`) | `{ data: Record[], meta: { page, pageSize, total, labels } }`, newest first, up to 100 a page; `filter` is a JSON object of field values the records equal, and `labels` names the linked records the caller may read. |
| `GET /api/visualBuilder/data/{table}/options?search=` (`read`)                 | Up to 20 records as `{ id, label }`, for choosing a link.                                                                                                                                                              |
| `POST /api/visualBuilder/data/{table}/records` (`create`)                      | 201 with the record, from `{ values }`.                                                                                                                                                                                |
| `GET /api/visualBuilder/data/{table}/records/{id}` (`read`)                    | The record.                                                                                                                                                                                                            |
| `GET /api/visualBuilder/data/{table}/records/{id}/labels` (`read`)             | The names of the records it links to, by field and id.                                                                                                                                                                 |
| `PATCH /api/visualBuilder/data/{table}/records/{id}` (`update`)                | The record, with the fields `values` names changed.                                                                                                                                                                    |
| `DELETE /api/visualBuilder/data/{table}/records/{id}` (`delete`)               | 204.                                                                                                                                                                                                                   |
| `GET /api/visualBuilder/pages`                                                 | `{ data: Page[], meta: { total } }`, sorted by title.                                                                                                                                                                  |
| `POST /api/visualBuilder/pages`                                                | 201 with the page, its blocks checked against its table.                                                                                                                                                               |
| `GET /api/visualBuilder/pages/{page}`                                          | The page and its blocks.                                                                                                                                                                                               |
| `PATCH /api/visualBuilder/pages/{page}`                                        | The page, with its new `title`, `description`, `table` or `blocks`.                                                                                                                                                    |
| `DELETE /api/visualBuilder/pages/{page}`                                       | 204; the table and records stay.                                                                                                                                                                                       |
| `GET /api/visualBuilder/pageViews`                                             | The pages whose table exists and the caller may `read`.                                                                                                                                                                |
| `GET /api/visualBuilder/pageViews/{page}` (`read` on its table)                | `{ data: { page, table } }`, the table with the caller's `permissions`.                                                                                                                                                |
| `GET /api/visualBuilder/rules`                                                 | `{ data: Rule[], meta: { total } }`, sorted by title.                                                                                                                                                                  |
| `POST /api/visualBuilder/rules`                                                | 201 with the rule, checked against its table.                                                                                                                                                                          |
| `GET /api/visualBuilder/rules/{rule}`                                          | The rule.                                                                                                                                                                                                              |
| `PATCH /api/visualBuilder/rules/{rule}`                                        | The rule, changed as the request names; `null` clears `condition` or `page`.                                                                                                                                           |
| `DELETE /api/visualBuilder/rules/{rule}`                                       | 204.                                                                                                                                                                                                                   |
| `GET /api/visualBuilder/recipients?search=&ids=`                               | `{ data: { roles, users } }`: every role, and the people matching or named.                                                                                                                                            |
| `POST /api/visualBuilder/exportCode` (_manage_)                                | `{ data: { files, warnings } }`: the code of `tables` for `module`, changing nothing.                                                                                                                                  |

Failures use the standard `/api` error body: 401 without a sign-in, 403 (`AUTHORIZATION_DENIED`) without the action, 404 (`TABLE_NOT_FOUND`, `FIELD_NOT_FOUND`, `RECORD_NOT_FOUND`, `PAGE_NOT_FOUND`, `RULE_NOT_FOUND`), 409 (`TABLE_EXISTS`, `FIELD_EXISTS`, `PAGE_EXISTS`, `RULE_EXISTS`), and 400 with the reason `INVALID_INPUT` (naming each refused value in `fieldViolations`), `CHOICES_REMOVED` or `CONFIRMATION_REQUIRED`. A data route checks the grant before anything else, so a caller without it gets 403 whether or not the table exists.

## Verification

```bash
bun run --filter @nocobase/app-plugin-visual-builder lint
bun run --filter @nocobase/app-plugin-visual-builder typecheck
bun run --filter @nocobase/app-plugin-visual-builder test
bun run --filter @nocobase/app-plugin-visual-builder build
```
