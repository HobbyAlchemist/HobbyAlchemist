export default defineNuxtRouteMiddleware(async (to) => {
  if (to.path === '/login') return

  const config = useRuntimeConfig()
  try {
    await $fetch(`${config.public.apiBase}/auth/me`, {
      credentials: 'include',
    })
  } catch {
    return navigateTo('/login')
  }
})
