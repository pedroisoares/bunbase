# `@nocobase/db` Examples

The examples are executable documentation for complete public API workflows. They create SQLite databases under `examples/tmp/`, retain each result by default, and print the absolute SQLite filename so it can be inspected after the command finishes. The `tmp/` directory is ignored by Git.

```bash
bun run db:example list
bun run db:example managed
bun run db:example external
bun run db:example all

# Run an example and remove this run's result when it finishes.
bun run db:example managed --cleanup
bun run db:example all --cleanup

# Remove every retained example result.
bun run db:example clean
```

Available examples:

- `managed`: Migration, Database Metadata Store, Seed, Collection resolution,
  Metadata compare-and-swap, transaction rollback, persistence, and Migration
  rollback in cleanup mode.
- `external`: external physical Schema, Module Metadata Store, Collection
  resolution, record DML, and read-only Schema/Metadata boundaries.

Examples are not another source of runtime Collection truth. Migrations create physical Schema, Metadata Stores provide supplemental application semantics, and `connection.collections` resolves the two at runtime.
