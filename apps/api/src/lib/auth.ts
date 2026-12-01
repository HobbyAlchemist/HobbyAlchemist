import { SignJWT, jwtVerify } from 'jose'
import { config } from './config.js'

const SESSION_SECRET = new TextEncoder().encode(config.sessionSecret)

export type SessionPayload = {
  ownerId: string
  email: string
  role: 'owner'
}

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(SESSION_SECRET)
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, SESSION_SECRET)
    if (payload.role !== 'owner' || typeof payload.ownerId !== 'string' || typeof payload.email !== 'string') {
      return null
    }
    return {
      ownerId: payload.ownerId,
      email: payload.email,
      role: 'owner',
    }
  } catch {
    return null
  }
}
