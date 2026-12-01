import 'dotenv/config'
import Fastify from 'fastify'
import cors from '@fastify/cors'
import cookie from '@fastify/cookie'
import { config } from './lib/config.js'
import { closeDb, runMigrations } from './db/index.js'
import { ensureBootstrap } from './db/seed.js'
import { registerAuthGuard } from './plugins/auth.js'
import { authRoutes } from './routes/auth.js'
import { eccRoutes } from './routes/ecc.js'
import { ownerRoutes } from './routes/owner.js'
import { agentRoutes } from './routes/agent.js'

const app = Fastify({
  logger: {
    transport:
      config.nodeEnv === 'development'
        ? { target: 'pino-pretty' }
        : undefined,
  },
})

await app.register(cors, {
  origin: config.nodeEnv === 'development' ? true : [config.webOrigin],
  credentials: true,
})

await app.register(cookie)

app.get('/health', async () => ({ ok: true, service: 'ai-venture-os-api' }))

await registerAuthGuard(app)
await app.register(authRoutes)
await app.register(eccRoutes)
await app.register(ownerRoutes)
await app.register(agentRoutes)

await runMigrations()
await ensureBootstrap()

try {
  await app.listen({ port: config.port, host: '0.0.0.0' })
  app.log.info(`API running on port ${config.port}`)
} catch (err) {
  app.log.error(err)
  await closeDb()
  process.exit(1)
}

async function shutdown() {
  await app.close()
  await closeDb()
  process.exit(0)
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
