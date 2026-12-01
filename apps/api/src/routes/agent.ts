import type { FastifyInstance } from 'fastify'

/**
 * Future agent-tool surface (fase 1+).
 *
 * Hard contract (§6 sikkerhet):
 * - Agents MUST NOT mutate kill-switch, owner policy, capital ceiling,
 *   or capital ledger increases / transfers.
 * - Those capabilities live only under /owner/*.
 *
 * This module refuses such writes so the contract is enforced in code
 * before any agent adapters are wired.
 */
const FORBIDDEN_ACTIONS = [
  'kill_switch.set',
  'kill_switch.release',
  'policy.update',
  'capital.ceiling.set',
  'capital.transfer',
  'capital.allocate',
  'autonomy.self_raise',
] as const

export async function agentRoutes(app: FastifyInstance) {
  app.get('/agent/capabilities', async () => ({
    writable: [] as string[],
    forbidden: [...FORBIDDEN_ACTIONS],
    note: 'Agent tools cannot mutate policy, kill-switch or capital. Owner approval required.',
  }))

  app.post<{ Body: { action?: string } }>('/agent/tools', async (request, reply) => {
    const action = request.body?.action ?? ''
    if ((FORBIDDEN_ACTIONS as readonly string[]).includes(action)) {
      return reply.status(403).send({
        error: 'Forbidden',
        reason: 'Agents cannot mutate policy, kill-switch or capital',
        action,
      })
    }

    return reply.status(501).send({
      error: 'Not implemented',
      message: 'Agent tools arrive in fase 1+',
    })
  })
}
