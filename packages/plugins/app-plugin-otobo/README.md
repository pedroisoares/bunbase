# @nocobase/app-plugin-otobo

Brings the tickets a service desk triaged in [OTOBO](https://otobo.io) into the application, so that each one can become a ticket of a system built with the visual builder.

In the workflow it serves, people send requests by e-mail to a help desk address; OTOBO turns each e-mail into a ticket, and the level 0 team reads it and moves it to one of a few triage queues. This plugin copies the tickets waiting in those queues, every two minutes, into a visual builder table. The people who check them open a ticket of the application from each one, linked to it. The plugin only reads OTOBO, through a database account that may only `SELECT`, so the routine in OTOBO stays as it is.

## Register the plugin

```ts
// server/plugins.ts, after visualBuilder and scheduler
otobo;

// server/config/index.ts
import { defineOtoboConfig } from '@nocobase/app-plugin-otobo/server';
const otobo = defineOtoboConfig(); // the `otobo` section
```

It needs the visual builder, whose services it writes through, and the scheduler, which runs the copy. The Default template registers it. Without `database.host` the plugin defines no schedule and does nothing.

## Configuration

| `otobo` setting     | Environment variable  | Meaning                                                                                                                      |
| ------------------- | --------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `database.host`     | `OTOBO_DB_HOST`       | OTOBO's MySQL or MariaDB host; the copy runs only when it is set                                                             |
| `database.port`     | `OTOBO_DB_PORT`       | 3306 by default                                                                                                              |
| `database.database` | `OTOBO_DB_DATABASE`   | The database, usually `otobo`                                                                                                |
| `database.user`     | `OTOBO_DB_USERNAME`   | A user that may only read the tables below                                                                                   |
| `database.password` | `OTOBO_DB_PASSWORD`   | Its password, a secret                                                                                                       |
| `queues`            | `OTOBO_QUEUES`        | The triage queues, each an id or `id=Title`, such as `37=Suporte,48=Redes,49=Telefonia`                                      |
| `states`            | `OTOBO_STATES`        | The ticket state ids copied; `1,4` (new and open) by default                                                                 |
| `schedule`          | `OTOBO_SYNC_SCHEDULE` | A cron expression; `*/2 * * * *` by default                                                                                  |
| `table`             | `OTOBO_TABLE`         | The visual builder table; `otoboTickets` by default                                                                          |
| `timeZone`          | `OTOBO_TIME_ZONE`     | The IANA time zone the messages show their dates in; OTOBO keeps UTC                                                         |
| `ticketUrl`         | `OTOBO_TICKET_URL`    | A ticket's address in OTOBO with `{id}`, such as `https://otobo.example/otobo/index.pl?Action=AgentTicketZoom;TicketID={id}` |

The database user needs `SELECT` on four tables only:

```sql
CREATE USER 'app_otobo'@'app-host' IDENTIFIED BY '…';
GRANT SELECT ON otobo.ticket TO 'app_otobo'@'app-host';
GRANT SELECT ON otobo.article TO 'app_otobo'@'app-host';
GRANT SELECT ON otobo.article_data_mime TO 'app_otobo'@'app-host';
GRANT SELECT ON otobo.article_data_mime_attachment TO 'app_otobo'@'app-host';
```

## The table

On its first run the copy creates the visual builder table, titled in Portuguese when the application's default locale is Portuguese and in English otherwise:

| Field      | Kind            | Holds                                                                                    |
| ---------- | --------------- | ---------------------------------------------------------------------------------------- |
| `number`   | text, unique    | The ticket number people quote (`tn`); the table's first text field, so links show it    |
| `subject`  | text            | The ticket's title                                                                       |
| `sender`   | text            | Who sent the first message                                                               |
| `queue`    | text            | The queue's title from `queues`                                                          |
| `openedAt` | date and time   | When OTOBO opened it                                                                     |
| `status`   | choice          | Pending, Ticket opened, Left triage (`Pendente`, `Chamado aberto`, `Saiu da triagem`)    |
| `messages` | long text       | Every message, oldest first, with date, sender, subject, text and the names of its files |
| `link`     | text            | The ticket's address in OTOBO, when `ticketUrl` is set                                   |
| `otoboId`  | integer, unique | The ticket's id in OTOBO                                                                 |

Each run reads the tickets in the configured queues and states, at most 1,000, and:

- adds a ticket it has not seen as pending;
- updates the subject, sender, queue, messages and link of a ticket already copied when OTOBO changed them, leaving the record alone otherwise, so its history shows only real changes;
- marks a pending ticket no longer waiting (moved to another queue or closed in OTOBO) as having left triage, and makes it pending again if it comes back;
- never changes a ticket marked as opened.

Titles, descriptions and the choices' titles can be renamed in the builder; the copy relies on the field names and kinds and on the order of the three status choices, and stops with an error naming what is missing when a field was dropped. Records are written by the system, without running rules, so people should only read this table.

## Opening a ticket from a triaged one

The plugin keeps to the copy; the rest is built in the visual builder:

1. In the application's own tickets table, add a **link** field to the OTOBO tickets table.
2. Add a rule on that tickets table, on **created**, with the action **Change the linked record**: set the linked OTOBO ticket's status to Ticket opened.
3. Build a triage page on the OTOBO tickets table: a table block with a saved view where status is Pending, a details block showing the messages and the link, and a related block of the tickets table through the link field, whose button adds a ticket already linked to the selected OTOBO ticket.
4. Grant the people who triage `read` on the OTOBO tickets table and `create` on the tickets table.

## Runs

The schedule `otobo.sync` is listed under System settings › Schedules with each run's result: `{ waiting, added, changed, left, truncated }`. A run that cannot reach OTOBO fails there and changes nothing. `otoboServiceToken` from `@nocobase/app-plugin-otobo/server/tokens` runs a copy from code.

Writing back to OTOBO (moving an opened ticket to another queue, adding a note, closing it) is not part of this plugin yet.

## Verification

```bash
bun run --filter @nocobase/app-plugin-otobo lint
bun run --filter @nocobase/app-plugin-otobo typecheck
bun run --filter @nocobase/app-plugin-otobo test
bun run --filter @nocobase/app-plugin-otobo build
```
