# Database

## Ownership

`packages/db` exclusively owns Prisma: schema, committed migrations, generated client, `prisma.config.ts`, and Prisma package versions. `packages/db/prisma/schema.prisma` defines the PostgreSQL schema; Prisma generates its client into `packages/db/prisma/generated/` (driver adapter `@prisma/adapter-pg`; preview feature `partialIndexes`).

Applications consume infrastructure only through `@grey-flowers/db` — `createPrismaClient(connectionString)` plus re-exported Prisma types. Never import `packages/db/prisma/generated/*` by filesystem path, and never hand-edit `prisma/generated/` or `prisma/migrations/migration_lock.toml`.

Only `apps/api` depends on `@grey-flowers/db` at runtime (via `createDependencies` in `apps/api/src/bootstrap/dependencies.ts`). `apps/main` has no Prisma access.

## Domain map (schema.prisma)

- **Authoring:** `Article` (raw `content`, slug `to` unique, `revision`, `published`, `publishedAt`, `categoryId`, `coverAssetId`), `Tag`, `Category` (both unique `name`, `articleCount`), `ArticleSnapshot` (per-revision, `@@unique([articleId, revision])`).
- **Interaction:** `User` (`email`/`username` unique, `role` default `USER`), `Session` (refresh-hash sessions with rotation metadata), `Comment` (path tree with `level` PARENT/CHILD), `UserMessage` (comment → receiver notification).
- **Media/activity:** `Asset` (object-storage record: `storageKey` unique, `mediaType`, `byteSize` BigInt, `status`, `deletedAt`), `ArticleInlineAsset` (`@@id([articleId, assetId])`), `Activity`, `ActivityImageAsset` (ordered images, `@@unique([activityId, position])`), `ActivityMusic` (M2M `@@id([activityId, musicId])`), `Music` (`sourceAssetId`/`coverAssetId` nullable).
- **Site links:** `FriendLink` (friend links), `Work` (portfolio). Isomorphic fields (`site`/`owner`/`url` unique/`description`/`image`/`color` nullable/`sortOrder`) in **separate tables by design** — the two evolve differently; rows ship with the `friend_and_work` migration (no seed dependency).

That is **16 models and 5 enums** (`UserRole`, `SessionRevokeReason`, `CommentLevel`, `AssetMediaType`, `AssetStatus`). Session revoke reasons include `REUSE_DETECTED` (refresh-token reuse).

Asset lifecycle rules belong to `apps/api` (`modules/assets/service.ts`): deletion is soft with reference checks — an asset that is still referenced (by article covers, inline assets, category covers, music) returns `ASSET_REFERENCED` (409); relations on `Asset` use `onDelete: Restrict`.

The Prisma domain reference with field detail is in [prisma-domain-model-reference.md](../wiki/design/prisma-domain-model-reference.md).

## Sessions and refresh rotation

`Session` stores `refreshSecretHash` plus `previousRefreshSecretHash` (nullable) for rotation + reuse detection:

```prisma
model Session {
  id                          String               @id @default(cuid())
  userId                      Int
  refreshSecretHash           String
  previousRefreshSecretHash   String?
  createdAt                   DateTime             @default(now())
  lastUsedAt                  DateTime             @default(now())
  expiresAt                   DateTime
  revokedAt                   DateTime?
  revokeReason                SessionRevokeReason?
  user                        User                 @relation(fields: [userId], references: [id], onDelete: Cascade)
}
```

Every successful `POST /auth/refresh` rotates the secret; a presented old credential matches `previousRefreshSecretHash` and revokes the session family (`REUSE_DETECTED`).

## Local synchronization and migrations

- `pnpm prisma:generate` — regenerates `packages/db/prisma/generated/` after a schema change (also runs on `pnpm install`). Because `@grey-flowers/db` is symlinked and dev/typecheck/test resolve `./src/index.ts` via the `@grey-flowers/source` export condition, schema changes take effect immediately in IDE, `pnpm typecheck`, `pnpm test`, and `pnpm dev:api` without rebuilding `dist/` or running `pnpm install --force`. Production builds compile `packages/db/dist/` topologically via `pnpm -F @grey-flowers/api... run build` (or `pnpm build`).
- `pnpm prisma:migrate:dev` — create/apply a migration locally against a disposable database (inspected before running).
- `pnpm prisma:push` — local schema-sync shortcut; does **not** create a migration and is not the shipping path.
- `pnpm prisma:migrate:deploy` — applies the committed SQL under `packages/db/prisma/migrations/` to the configured db. Production schema work needs an intentional, committed migration with reviewed SQL.

The article-search migration creates the `pg_trgm` extension plus partial GIN indexes, including a manually written full-text document index and the expression index on `Article.title (gin_trgm_ops)`. Preserve that SQL when evolving article search; `Prisma` warns that expression indexes need manual handling in migrations. The full-text document index exists only in the migration (not annotatable in `schema.prisma`).

## Environment and safety

Prisma configuration reads `process.env.HANA_DATABASE_URL ?? ''` (`prisma.config.ts`, loaded from the root `.env` when present). That allows `prisma generate` (and `pnpm install`) to succeed before `.env` is configured, while DB-touching commands (`migrate`, `push`, `seed`) still require a valid `HANA_DATABASE_URL`. Use a disposable local database for schema experiments and inspect the target before any schema-mutating command.

`packages/db` contains no application environment validation, request handling, authorization, query policy, or business mutation logic. Business rules, transactions, and projection-to-DTO maps live in `apps/api` modules. The seed script (`scripts/seed.mts`) is destructive (`deleteMany` then re-seed), covers the 14 seeded models, and exits early unless the target is a local/development database. Friend links and works are not seeded — their rows ship with the `friend_and_work` migration.
