import type { FastifyInstance } from 'fastify'
import { eq } from 'drizzle-orm'
import bcrypt from 'bcryptjs'
import { db } from '../db/index.js'
import { owners } from '../db/schema.js'
import { config } from '../lib/config.js'
import { signSession, verifySession } from '../lib/auth.js'
import { writeAudit } from '../lib/audit.js'

const COOKIE_MAX_AGE = 60 * 60 * 24 * 7

export async function authRoutes(app: FastifyInstance) {
  app.post<{ Body: { email?: string; password: string } }>('/auth/login', {
    schema: {
      body: {
        type: 'object',
        required: ['password'],
        properties: {
          email: { type: 'string' },
          password: { type: 'string' },
        },
      },
    },
  }, async (request, reply) => {
    const email = (request.body.email?.trim() || config.ownerEmail).toLowerCase()
    const { password } = request.body

    const [owner] = await db.select().from(owners).where(eq(owners.email, email)).limit(1)
    if (!owner) {
      return reply.status(401).send({ error: 'Ugyldig innlogging' })
    }

    const ok = await bcrypt.compare(password, owner.passwordHash)
    if (!ok) {
      return reply.status(401).send({ error: 'Ugyldig innlogging' })
    }

    const token = await signSession({
      ownerId: owner.id,
      email: owner.email,
      role: 'owner',
    })

    reply.setCookie(config.cookieName, token, {
      httpOnly: true,
      secure: config.cookieSecure,
      sameSite: 'lax',
      maxAge: COOKIE_MAX_AGE,
      path: '/',
    })

    await writeAudit({
      ownerId: owner.id,
      actorType: 'owner',
      actorId: owner.id,
      action: 'auth.login',
      entityType: 'owner',
      entityId: owner.id,
    })

    return {
      ok: true,
      owner: {
        id: owner.id,
        email: owner.email,
        displayName: owner.displayName,
      },
    }
  })

  app.get('/auth/me', async (request, reply) => {
    const token = request.cookies?.[config.cookieName]
    if (!token) return reply.status(401).send({ error: 'Unauthorized' })

    const session = await verifySession(token)
    if (!session) return reply.status(401).send({ error: 'Unauthorized' })

    const [owner] = await db.select().from(owners).where(eq(owners.id, session.ownerId)).limit(1)
    if (!owner) return reply.status(401).send({ error: 'Unauthorized' })

    return {
      ok: true,
      owner: {
        id: owner.id,
        email: owner.email,
        displayName: owner.displayName,
        killSwitchActive: owner.killSwitchActive,
      },
    }
  })

  app.post('/auth/logout', async (request, reply) => {
    const ownerId = request.owner?.ownerId
    reply.clearCookie(config.cookieName, { path: '/' })
    if (ownerId) {
      await writeAudit({
        ownerId,
        actorType: 'owner',
        actorId: ownerId,
        action: 'auth.logout',
        entityType: 'owner',
        entityId: ownerId,
      })
    }
    return { ok: true }
  })
}
