import type { FastifyInstance, FastifyRequest, FastifyReply } from 'fastify'
import { config } from '../lib/config.js'
import { verifySession, type SessionPayload } from '../lib/auth.js'

declare module 'fastify' {
  interface FastifyRequest {
    owner?: SessionPayload
  }
}

const PUBLIC_PATHS = new Set(['/health', '/auth/login'])

export async function registerAuthGuard(app: FastifyInstance) {
  app.decorateRequest('owner', undefined)

  app.addHook('preHandler', async (request: FastifyRequest, reply: FastifyReply) => {
    const path = request.url.split('?')[0]
    if (PUBLIC_PATHS.has(path)) return

    const token = request.cookies?.[config.cookieName]
    if (!token) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }

    const session = await verifySession(token)
    if (!session) {
      return reply.status(401).send({ error: 'Unauthorized' })
    }

    request.owner = session
  })
}
