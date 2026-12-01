import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import postgres from 'postgres'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import * as schema from './schema.js'
import { config } from '../lib/config.js'

const queryClient = postgres(config.databaseUrl, { max: 10 })
export const db = drizzle(queryClient, { schema })

const migrationClient = postgres(config.databaseUrl, { max: 1 })

export async function runMigrations() {
  const here = dirname(fileURLToPath(import.meta.url))
  // dist/db → ../../drizzle  |  src/db (tsx) → ../../drizzle
  const migrationsFolder = resolve(here, '../../drizzle')
  const migrator = drizzle(migrationClient)
  await migrate(migrator, { migrationsFolder })
}

export async function closeDb() {
  await queryClient.end({ timeout: 5 })
  await migrationClient.end({ timeout: 5 })
}
