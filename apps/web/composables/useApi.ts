export type HomePayload = {
  owner: {
    id: string
    displayName: string
    email: string
  }
  killSwitch: {
    active: boolean
    mutableByAgents: boolean
  }
  capital: {
    ceiling: number
    allocated: number
    reserved: number
    spent: number
    available: number
    currency: string
  }
  pendingApprovals: number
  ventures: Array<{
    id: string
    name: string
    domain: string | null
    status: string
    budget: string
    autonomyLevel: string
    updatedAt: string
  }>
  policy: {
    text: string
    mutableByAgents: boolean
  }
}

export function useApi() {
  const config = useRuntimeConfig()
  const base = config.public.apiBase as string

  async function login(password: string, email?: string) {
    return $fetch(`${base}/auth/login`, {
      method: 'POST',
      body: { password, email },
      credentials: 'include',
    })
  }

  async function logout() {
    await $fetch(`${base}/auth/logout`, {
      method: 'POST',
      credentials: 'include',
    })
  }

  async function me() {
    return $fetch<{ ok: boolean; owner: { id: string; email: string; displayName: string; killSwitchActive: boolean } }>(
      `${base}/auth/me`,
      { credentials: 'include' },
    )
  }

  async function getHome(): Promise<HomePayload> {
    return $fetch(`${base}/ecc/home`, { credentials: 'include' })
  }

  async function setKillSwitch(active: boolean) {
    return $fetch<{ ok: boolean; killSwitchActive: boolean }>(`${base}/owner/kill-switch`, {
      method: 'POST',
      body: { active },
      credentials: 'include',
    })
  }

  return { login, logout, me, getHome, setKillSwitch }
}
