import type { FastifyInstance } from 'fastify'
import { eq } from 'drizzle-orm'
import { db } from '../db/index.js'
import { owners } from '../db/schema.js'
import { writeAudit } from '../lib/audit.js'

/**
 * Owner-only mutations for security-critical state.
 * Kill-switch, policy text and capital ceiling are NEVER exposed on agent routes.
 */
export async function ownerRoutes(app: FastifyInstance) {
  app.get('/owner/security', async (request, reply) => {
    const [owner] = await db.select().from(owners).where(eq(owners.id, request.owner!.ownerId)).limit(1)
    if (!owner) return reply.status(404).send({ error: 'Owner not found' })

    return {
      killSwitchActive: owner.killSwitchActive,
      policyText: owner.policyText,
      capitalCeiling: owner.capitalCeiling,
      mutableByAgents: false,
    }
  })

  app.post<{ Body: { active: boolean } }>('/owner/kill-switch', {
    schema: {
      body: {
        type: 'object',
        required: ['active'],
        properties: { active: { type: 'boolean' } },
      },
    },
  }, async (request, reply) => {
    const ownerId = request.owner!.ownerId
    const { active } = request.body

    const [updated] = await db
      .update(owners)
      .set({ killSwitchActive: active, updatedAt: new Date() })
      .where(eq(owners.id, ownerId))
      .returning()

    await writeAudit({
      ownerId,
      actorType: 'owner',
      actorId: ownerId,
      action: active ? 'kill_switch.engage' : 'kill_switch.release',
      entityType: 'owner',
      entityId: ownerId,
      metadata: { killSwitchActive: active },
    })

    return { ok: true, killSwitchActive: updated.killSwitchActive }
  })

  app.put<{ Body: { policyText: string } }>('/owner/policy', {
    schema: {
      body: {
        type: 'object',
        required: ['policyText'],
        properties: { policyText: { type: 'string' } },
      },
    },
  }, async (request, reply) => {
    const ownerId = request.owner!.ownerId
    const policyText = request.body.policyText.trim()
    if (!policyText) return reply.status(400).send({ error: 'policyText required' })

    const [updated] = await db
      .update(owners)
      .set({ policyText, updatedAt: new Date() })
      .where(eq(owners.id, ownerId))
      .returning()

    await writeAudit({
      ownerId,
      actorType: 'owner',
      actorId: ownerId,
      action: 'policy.update',
      entityType: 'owner',
      entityId: ownerId,
    })

    return { ok: true, policyText: updated.policyText }
  })
}
