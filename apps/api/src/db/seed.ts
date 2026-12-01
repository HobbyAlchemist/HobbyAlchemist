import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { db } from './index.js'
import { engineRoutes, owners } from './schema.js'
import { config } from '../lib/config.js'
import { writeAudit } from '../lib/audit.js'

/** Ensure single owner exists and seed default engine routes. */
export async function ensureBootstrap() {
  const existing = await db.select().from(owners).limit(1)
  let ownerId: string

  if (existing.length === 0) {
    const passwordHash = await bcrypt.hash(config.ownerPassword, 12)
    const [owner] = await db
      .insert(owners)
      .values({
        email: config.ownerEmail,
        passwordHash,
        displayName: 'Eier',
        capitalCeiling: '0',
        killSwitchActive: false,
      })
      .returning()
    ownerId = owner.id
    await writeAudit({
      ownerId,
      actorType: 'system',
      action: 'owner.bootstrap',
      entityType: 'owner',
      entityId: ownerId,
      metadata: { email: config.ownerEmail },
    })
  } else {
    ownerId = existing[0].id
    // Keep password in sync with env for single-owner bootstrap (dev-friendly)
    const passwordHash = await bcrypt.hash(config.ownerPassword, 12)
    await db
      .update(owners)
      .set({
        email: config.ownerEmail,
        passwordHash,
        updatedAt: new Date(),
      })
      .where(eq(owners.id, ownerId))
  }

  const routes = await db.select().from(engineRoutes).limit(1)
  if (routes.length === 0) {
    await db.insert(engineRoutes).values([
      {
        taskType: 'llm.plan',
        primaryEngine: 'hosted_llm',
        backupEngine: 'ollama',
        model: 'default',
      },
      {
        taskType: 'llm.summarize',
        primaryEngine: 'hosted_llm',
        backupEngine: 'ollama',
        model: 'default',
      },
      {
        taskType: 'noop',
        primaryEngine: 'noop',
        backupEngine: null,
        model: null,
      },
    ])
  }

  return ownerId
}
