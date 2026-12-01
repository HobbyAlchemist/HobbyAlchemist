<script setup lang="ts">
import type { HomePayload } from '~/composables/useApi'

const { getHome, setKillSwitch } = useApi()

const home = ref<HomePayload | null>(null)
const loading = ref(true)
const error = ref('')
const togglingKill = ref(false)

async function load() {
  loading.value = true
  error.value = ''
  try {
    home.value = await getHome()
  } catch {
    error.value = 'Kunne ikke laste Command Center'
  } finally {
    loading.value = false
  }
}

async function toggleKillSwitch() {
  if (!home.value || togglingKill.value) return
  const next = !home.value.killSwitch.active
  const label = next ? 'Aktivere nødstopp?' : 'Oppheve nødstopp?'
  if (!confirm(label)) return

  togglingKill.value = true
  try {
    const res = await setKillSwitch(next)
    home.value.killSwitch.active = res.killSwitchActive
  } catch {
    alert('Kunne ikke oppdatere nødstopp')
  } finally {
    togglingKill.value = false
  }
}

function formatMoney(value: number, currency: string) {
  return new Intl.NumberFormat('nb-NO', {
    style: 'currency',
    currency,
    maximumFractionDigits: 0,
  }).format(value)
}

onMounted(load)
</script>

<template>
  <main class="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-10">
    <div v-if="loading" class="text-sm text-[color:var(--ink-soft)]">Laster…</div>
    <div v-else-if="error" class="text-sm text-red-700">{{ error }}</div>

    <template v-else-if="home">
      <section class="mb-8 rise">
        <p class="text-xs font-semibold uppercase tracking-[0.18em] text-[color:var(--teal)]">
          Executive Command Center
        </p>
        <h1 class="brand-mark mt-2 text-3xl text-[color:var(--ink)] sm:text-4xl">
          Hei, {{ home.owner.displayName }}
        </h1>
        <p class="mt-2 max-w-xl text-sm leading-relaxed text-[color:var(--ink-soft)] sm:text-base">
          Portefølje, kapital og godkjenninger — mobil først. Create New Venture kommer i fase 1.
        </p>
      </section>

      <section class="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div class="surface rise rise-delay-1 rounded-2xl p-4">
          <p class="text-xs font-medium uppercase tracking-wide text-[color:var(--ink-soft)]">Kapital</p>
          <p class="mt-2 text-2xl font-semibold tabular-nums text-[color:var(--ink)]">
            {{ formatMoney(home.capital.available, home.capital.currency) }}
          </p>
          <p class="mt-1 text-xs text-[color:var(--ink-soft)]">
            Tak {{ formatMoney(home.capital.ceiling, home.capital.currency) }}
          </p>
        </div>

        <div class="surface rise rise-delay-2 rounded-2xl p-4">
          <p class="text-xs font-medium uppercase tracking-wide text-[color:var(--ink-soft)]">Godkjenninger</p>
          <p class="mt-2 text-2xl font-semibold tabular-nums text-[color:var(--ink)]">
            {{ home.pendingApprovals }}
          </p>
          <p class="mt-1 text-xs text-[color:var(--ink-soft)]">venter på beslutning</p>
        </div>

        <div class="surface rise rise-delay-3 rounded-2xl p-4">
          <div class="flex items-center justify-between gap-3">
            <div>
              <p class="text-xs font-medium uppercase tracking-wide text-[color:var(--ink-soft)]">Nødstopp</p>
              <p class="mt-2 flex items-center gap-2 text-lg font-semibold text-[color:var(--ink)]">
                <span
                  class="status-dot"
                  :class="home.killSwitch.active ? 'halt' : 'live'"
                  aria-hidden="true"
                />
                {{ home.killSwitch.active ? 'Aktiv' : 'Av' }}
              </p>
            </div>
            <button
              type="button"
              class="shrink-0 rounded-xl px-3 py-2 text-xs font-semibold transition"
              :class="home.killSwitch.active
                ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                : 'bg-red-100 text-red-800 hover:bg-red-200'"
              :disabled="togglingKill"
              @click="toggleKillSwitch"
            >
              {{ togglingKill ? '…' : (home.killSwitch.active ? 'Opphev' : 'Stopp') }}
            </button>
          </div>
          <p class="mt-2 text-xs text-[color:var(--ink-soft)]">
            Kun eier kan endre — ikke agent-tools
          </p>
        </div>
      </section>

      <section class="surface rise rounded-2xl p-4 sm:p-5">
        <div class="mb-4 flex items-end justify-between gap-3">
          <div>
            <h2 class="text-lg font-semibold text-[color:var(--ink)]">Ventures</h2>
            <p class="text-sm text-[color:var(--ink-soft)]">Ingen aktive enda</p>
          </div>
          <span class="text-xs font-medium text-[color:var(--ink-soft)]">
            {{ home.ventures.length }} totalt
          </span>
        </div>

        <div
          v-if="home.ventures.length === 0"
          class="rounded-xl border border-dashed border-[color:var(--line)] px-4 py-10 text-center"
        >
          <p class="text-sm text-[color:var(--ink-soft)]">
            Tom portefølje. Create New Venture-flyten bygges i fase 1.
          </p>
        </div>

        <ul v-else class="space-y-2">
          <li
            v-for="venture in home.ventures"
            :key="venture.id"
            class="flex items-center justify-between gap-3 rounded-xl border border-[color:var(--line)] bg-white/50 px-3 py-3"
          >
            <div>
              <p class="font-medium text-[color:var(--ink)]">{{ venture.name }}</p>
              <p class="text-xs text-[color:var(--ink-soft)]">
                {{ venture.domain || 'uten domene' }} · {{ venture.status }}
              </p>
            </div>
            <span class="text-xs font-medium uppercase tracking-wide text-[color:var(--teal)]">
              {{ venture.autonomyLevel }}
            </span>
          </li>
        </ul>
      </section>
    </template>
  </main>
</template>
