import type { FastifyInstance } from 'fastify'
import { and, eq, sql } from 'drizzle-orm'
import { db } from '../db/index.js'
import { approvals, capitalLedger, owners, ventures } from '../db/schema.js'

/**
 * Executive Command Center read APIs for the empty shell (fase 0).
 * Create Venture and write flows come in fase 1.
 */
export async function eccRoutes(app: FastifyInstance) {
  app.get('/ecc/home', async (request, reply) => {
    const ownerId = request.owner!.ownerId

    const [owner] = await db.select().from(owners).where(eq(owners.id, ownerId)).limit(1)
    if (!owner) return reply.status(404).send({ error: 'Owner not found' })

    const ventureRows = await db
      .select({
        id: ventures.id,
        name: ventures.name,
        domain: ventures.domain,
        status: ventures.status,
        budget: ventures.budget,
        autonomyLevel: ventures.autonomyLevel,
        updatedAt: ventures.updatedAt,
      })
      .from(ventures)
      .where(eq(ventures.ownerId, ownerId))
      .orderBy(ventures.updatedAt)

    const [pending] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(approvals)
      .where(and(eq(approvals.ownerId, ownerId), eq(approvals.status, 'pending')))

    const ledger = await db
      .select({
        entryType: capitalLedger.entryType,
        amount: capitalLedger.amount,
      })
      .from(capitalLedger)
      .where(eq(capitalLedger.ownerId, ownerId))

    let allocated = 0
    let reserved = 0
    let spent = 0
    for (const row of ledger) {
      const amount = Number(row.amount)
      if (row.entryType === 'allocated') allocated += amount
      if (row.entryType === 'reserved') reserved += amount
      if (row.entryType === 'spent') spent += amount
      if (row.entryType === 'released') reserved -= amount
    }

    return {
      owner: {
        id: owner.id,
        displayName: owner.displayName,
        email: owner.email,
      },
      killSwitch: {
        active: owner.killSwitchActive,
        // Agents cannot mutate; only owner routes may
        mutableByAgents: false,
      },
      capital: {
        ceiling: Number(owner.capitalCeiling),
        allocated,
        reserved,
        spent,
        available: Number(owner.capitalCeiling) - allocated,
        currency: 'NOK',
      },
      pendingApprovals: pending?.count ?? 0,
      ventures: ventureRows,
      policy: {
        text: owner.policyText,
        mutableByAgents: false,
      },
    }
  })
}
