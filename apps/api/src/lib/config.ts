import 'dotenv/config'

function required(key: string): string {
  const value = process.env[key]
  if (!value) throw new Error(`Missing required env var: ${key}`)
  return value
}

function optional(key: string, fallback: string): string {
  return process.env[key] ?? fallback
}

export const config = {
  port: parseInt(optional('PORT', '3000'), 10),
  nodeEnv: optional('NODE_ENV', 'development'),
  databaseUrl: required('DATABASE_URL'),
  ownerEmail: optional('OWNER_EMAIL', 'owner@localhost'),
  ownerPassword: required('OWNER_PASSWORD'),
  sessionSecret: optional('SESSION_SECRET', 'change-me-in-production-32-chars!!'),
  webOrigin: optional('WEB_ORIGIN', 'http://localhost:8080'),
  cookieName: 'avo_session',
  /** Set COOKIE_SECURE=true behind HTTPS; keep false for local HTTP Compose */
  cookieSecure: optional('COOKIE_SECURE', 'false') === 'true',
}
