<script setup lang="ts">
definePageMeta({ layout: false })

const { login } = useApi()
const password = ref('')
const loading = ref(false)
const error = ref('')

async function handleLogin() {
  if (!password.value || loading.value) return
  loading.value = true
  error.value = ''
  try {
    await login(password.value)
    await navigateTo('/')
  } catch {
    error.value = 'Feil passord'
    password.value = ''
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <main class="relative flex min-h-dvh items-end justify-center px-4 pb-10 pt-16 sm:items-center sm:pb-0 sm:pt-0">
    <div
      class="pointer-events-none absolute inset-0 opacity-70"
      aria-hidden="true"
      style="background:
        radial-gradient(700px 420px at 20% 15%, rgba(20,184,166,0.22), transparent 60%),
        radial-gradient(600px 380px at 90% 80%, rgba(11,31,58,0.16), transparent 55%);"
    />

    <section class="relative w-full max-w-md rise">
      <p class="brand-mark mb-3 text-4xl leading-none text-[color:var(--ink)] sm:text-5xl">
        AI Venture OS
      </p>
      <p class="mb-8 max-w-sm text-sm leading-relaxed text-[color:var(--ink-soft)] sm:text-base">
        Executive Command Center. Én eier, full kontroll over kapital, godkjenninger og nødstopp.
      </p>

      <form class="surface rounded-2xl p-5 sm:p-6" @submit.prevent="handleLogin">
        <label class="mb-2 block text-sm font-medium text-[color:var(--ink)]" for="password">
          Eierpassord
        </label>
        <input
          id="password"
          v-model="password"
          type="password"
          autocomplete="current-password"
          autofocus
          :disabled="loading"
          placeholder="••••••••"
          class="mb-4 w-full rounded-xl border border-[color:var(--line)] bg-white/70 px-4 py-3 text-base outline-none ring-[color:var(--teal-bright)] transition focus:ring-2 disabled:opacity-50"
        />

        <p
          v-if="error"
          class="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
          role="alert"
        >
          {{ error }}
        </p>

        <button
          type="submit"
          :disabled="loading || !password"
          class="flex w-full items-center justify-center rounded-xl bg-[color:var(--ink)] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[color:var(--ink-soft)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          {{ loading ? 'Logger inn…' : 'Logg inn' }}
        </button>
      </form>
    </section>
  </main>
</template>
