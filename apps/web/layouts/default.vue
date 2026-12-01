<script setup lang="ts">
const route = useRoute()
const { logout } = useApi()
const loggingOut = ref(false)

async function handleLogout() {
  loggingOut.value = true
  try {
    await logout()
  } finally {
    await navigateTo('/login')
    loggingOut.value = false
  }
}
</script>

<template>
  <div class="min-h-dvh">
    <header
      v-if="route.path !== '/login'"
      class="sticky top-0 z-20 border-b border-[color:var(--line)] bg-[color:color-mix(in_srgb,var(--foam)_82%,transparent)] backdrop-blur-md"
    >
      <div class="mx-auto flex h-14 max-w-3xl items-center justify-between px-4 sm:h-16 sm:px-6">
        <NuxtLink to="/" class="brand-mark text-lg text-[color:var(--ink)] sm:text-xl">
          AI Venture OS
        </NuxtLink>
        <button
          type="button"
          class="text-sm font-medium text-[color:var(--ink-soft)] transition hover:text-[color:var(--ink)]"
          :disabled="loggingOut"
          @click="handleLogout"
        >
          {{ loggingOut ? 'Logger ut…' : 'Logg ut' }}
        </button>
      </div>
    </header>
    <slot />
  </div>
</template>
