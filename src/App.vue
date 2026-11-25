<script setup lang="ts">
import { onMounted, reactive, ref, shallowRef } from 'vue'
import { niveauVan, type BakKlasse } from '@/config'
import { legeStats, maakOpslag } from '@/services/opslag'
import type { Opslag, Stats } from '@/types'
import WelkomScherm from '@/components/WelkomScherm.vue'
import SorteerScherm from '@/components/SorteerScherm.vue'
import StatistiekPaneel from '@/components/StatistiekPaneel.vue'

const gestart = ref(false)
const toonStats = ref(false)
const opslag = shallowRef<Opslag | null>(null)
const stats = reactive<Stats>(legeStats())
const pop = ref(false)

// ---------- Meldingen onderaan het scherm ----------
const melding = ref<string | null>(null)
let meldingTimer = 0
function toon(tekst: string, ms = 3500) {
  melding.value = tekst
  clearTimeout(meldingTimer)
  meldingTimer = window.setTimeout(() => (melding.value = null), ms)
}

// ---------- Punten ----------
function opWeggegooid(bak: BakKlasse, zekerheid: number) {
  const voor = niveauVan(stats.punten).huidig
  stats.punten += 1
  stats.perBak[bak] += 1
  const na = niveauVan(stats.punten).huidig
  if (na !== voor) toon(`🎉 Nieuw niveau: ${na.naam}!`)

  pop.value = false
  requestAnimationFrame(() => (pop.value = true))

  opslag.value?.bewaar(bak, zekerheid).catch((err) => {
    console.error(err)
    toon('Punt kon niet online bewaard worden.')
  })
}

onMounted(async () => {
  // Camera al eerder toegestaan? Dan meteen starten, zonder welkomscherm.
  try {
    const p = await navigator.permissions.query({ name: 'camera' as PermissionName })
    if (p.state === 'granted') gestart.value = true
  } catch {
    // permissions-API niet beschikbaar: welkomscherm tonen
  }

  opslag.value = await maakOpslag((t) => toon(t))
  Object.assign(stats, await opslag.value.laad().catch(() => legeStats()))
})
</script>

<template>
  <div class="app">
    <WelkomScherm v-if="!gestart" @start="gestart = true" />

    <template v-else>
      <SorteerScherm @weggegooid="opWeggegooid" @waarschuw="(t) => toon(t, 6000)" />

      <header>
        <span class="titel">♻️ Waar moet het in?</span>
        <button class="punten" :class="{ pop }" @click="toonStats = true">
          ⭐ <strong>{{ stats.punten }}</strong>
        </button>
      </header>
    </template>

    <Transition name="schuif">
      <StatistiekPaneel
        v-if="toonStats"
        :stats="stats"
        :opslag="opslag?.soort ?? 'dit toestel'"
        @sluit="toonStats = false"
      />
    </Transition>

    <Transition name="vervaag">
      <div v-if="melding" class="melding" role="status">{{ melding }}</div>
    </Transition>
  </div>
</template>

<style scoped>
.app {
  position: relative;
  max-width: 480px;
  margin: 0 auto;
  min-height: 100dvh;
}
header {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: calc(env(safe-area-inset-top) + 12px) 16px 12px;
  color: #fff;
  background: linear-gradient(rgb(0 0 0 / 0.55), transparent);
}
.titel {
  font-weight: 700;
  font-size: 1.05rem;
}
.punten {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 8px 14px;
  border-radius: 99px;
  background: rgb(255 255 255 / 0.18);
  color: #fff;
  backdrop-filter: blur(10px);
}
.punten.pop {
  animation: pop 0.45s ease-out;
}
@keyframes pop {
  40% {
    transform: scale(1.25);
    background: #facc15;
    color: #1c2420;
  }
}
.melding {
  position: fixed;
  left: 50%;
  top: calc(env(safe-area-inset-top) + 70px);
  transform: translateX(-50%);
  z-index: 30;
  width: max-content;
  max-width: calc(100% - 32px);
  padding: 10px 16px;
  border-radius: 14px;
  background: rgb(20 28 24 / 0.92);
  color: #fff;
  font-size: 0.9rem;
  text-align: center;
}

.schuif-enter-active,
.schuif-leave-active {
  transition: opacity 0.2s;
}
.schuif-enter-active :deep(.paneel),
.schuif-leave-active :deep(.paneel) {
  transition: transform 0.25s ease-out;
}
.schuif-enter-from,
.schuif-leave-to {
  opacity: 0;
}
.schuif-enter-from :deep(.paneel),
.schuif-leave-to :deep(.paneel) {
  transform: translateY(100%);
}
.vervaag-enter-active,
.vervaag-leave-active {
  transition: opacity 0.2s;
}
.vervaag-enter-from,
.vervaag-leave-to {
  opacity: 0;
}
</style>
