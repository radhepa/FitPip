// Builds the two starter-exercise SQL migrations from src/config/catalog.
//
//   node scripts/build-catalog-migration.ts
//
// The catalogue (what is in it, and why) lives in src/config/catalog/*.ts. Edit those files, run this,
// and commit both. scripts/catalogMigration.test.ts fails if the migration is out of date.
import { writeFileSync } from 'node:fs'
import { EXTRA_CATALOG } from '../src/config/catalog/index.ts'
import { CATALOG_MIGRATION_FILE, STARTER_MIGRATION_FILE, renderCatalogMigration, renderStarterMigration } from '../src/config/catalog/renderSql.ts'
import { STARTER_LIFTS } from '../src/config/catalog/starterLifts.ts'

writeFileSync(STARTER_MIGRATION_FILE, renderStarterMigration(STARTER_LIFTS))
console.log(`wrote ${STARTER_LIFTS.length} exercises to ${STARTER_MIGRATION_FILE}`)
writeFileSync(CATALOG_MIGRATION_FILE, renderCatalogMigration(EXTRA_CATALOG))
console.log(`wrote ${EXTRA_CATALOG.length} exercises to ${CATALOG_MIGRATION_FILE}`)
