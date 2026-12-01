import { db } from '../db/index.js'
import { auditEvents } from '../db/schema.js'

type WriteAuditInput = {
  ownerId?: string | null
  ventureId?: string | null
  actorType: 'owner' | 'system' | 'agent'
  actorId?: string
  action: string
  entityType?: string
  entityId?: string
  metadata?: Record<string, unknown>
}

/** Append-only — never update/delete */
export async function writeAudit(input: WriteAuditInput) {
  await db.insert(auditEvents).values({
    ownerId: input.ownerId ?? null,
    ventureId: input.ventureId ?? null,
    actorType: input.actorType,
    actorId: input.actorId,
    action: input.action,
    entityType: input.entityType,
    entityId: input.entityId,
    metadata: input.metadata ?? {},
  })
}
