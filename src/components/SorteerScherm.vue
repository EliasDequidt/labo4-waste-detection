<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from 'vue'
import { BAKKEN, CONFIG, isBak, labelVan, type BakKlasse } from '@/config'
import { useCamera } from '@/composables/useCamera'
import { useAfvalModel } from '@/composables/useAfvalModel'
import { useHerkenning } from '@/composables/useHerkenning'
import type { Weergave } from '@/types'
import ResultaatKaart from './ResultaatKaart.vue'

const emit = defineEmits<{
  weggegooid: [bak: BakKlasse, zekerheid: number]
  waarschuw: [tekst: string]
}>()

const video = useTemplateRef<HTMLVideoElement>('video')
const camera = useCamera(video)
const model = useAfvalModel(video, camera.gespiegeld)
const { resultaat, weggegooid, bevestig, scanOpnieuw } = useHerkenning(
  model.voorspellingen,
  model.heeftLegeKlasse,
  model.restafvalTerugval,
)

const fout = ref<string | null>(null)
const geladen = ref(false)
let wakeLock: WakeLockSentinel | null = null

const weergave = computed<Weergave>(() => {
  if (fout.value) return { type: 'fout', melding: fout.value }
  if (!geladen.value) return { type: 'laden' }
  if (weggegooid.value) return { type: 'bedankt', bak: weggegooid.value }
  if (resultaat.value) return { type: 'resultaat', ...resultaat.value }
  const h = model.huidige.value
  if (h && h.className === CONFIG.GEEN_BEELD_KLASSE && h.probability >= 0.6) {
    return { type: 'geenBeeld' }
  }
  if (h && isBak(h.className) && h.probability >= 0.4) {
    return { type: 'twijfel', gok: labelVan(h.className), zekerheid: h.probability }
  }
  return { type: 'zoeken' }
})

const kaderKleur = computed(() => {
  const w = weergave.value
  return w.type === 'resultaat' || w.type === 'bedankt' ? BAKKEN[w.bak].kleur : null
})

// Korte trilling zodra er een vuilbak verschijnt (werkt op Android).
watch(
  () => resultaat.value?.bak,
  (bak) => {
    if (bak) navigator.vibrate?.(25)
  },
)

function opBevestig() {
  const r = bevestig()
  if (!r) return
  navigator.vibrate?.([20, 60, 20])
  emit('weggegooid', r.bak, Math.round(r.zekerheid * 1000) / 1000)
}

async function houdSchermAan() {
  try {
    wakeLock = await navigator.wakeLock?.request('screen')
  } catch {
    // niet ondersteund of geweigerd: geen probleem
  }
}

async function start() {
  fout.value = null
  try {
    await camera.start()
  } catch (err) {
    console.error(err)
    fout.value = 'Geen toegang tot de camera. Geef toestemming in je browser en probeer opnieuw.'
    return
  }
  houdSchermAan()

  if (!geladen.value) {
    try {
      const problemen = await model.laad()
      problemen.forEach((p) => emit('waarschuw', p))
      geladen.value = true
    } catch (err) {
      console.error(err)
      fout.value = `Het AI-model kon niet laden. Staan model.json, metadata.json en weights.bin in public/model/?`
      return
    }
  }
  model.startVoorspellen()
}

async function wisselCamera() {
  try {
    await camera.wissel()
  } catch {
    emit('waarschuw', 'Wisselen van camera lukt niet.')
  }
}

// Wake lock vervalt als je de app verlaat; vraag hem opnieuw bij terugkeer.
function opZichtbaarheid() {
  if (document.visibilityState === 'visible') houdSchermAan()
}

onMounted(() => {
  document.addEventListener('visibilitychange', opZichtbaarheid)
  start()
})
onBeforeUnmount(() => {
  document.removeEventListener('visibilitychange', opZichtbaarheid)
  wakeLock?.release()
})
</script>

<template>
  <div class="scherm">
    <!-- Wat je hier ziet, is exact wat de AI ziet: het middelste vierkant van het camerabeeld. -->
    <div
      class="kader"
      :class="{ herkend: !!kaderKleur }"
      :style="kaderKleur ? { '--kleur': kaderKleur } : undefined"
    >
      <video
        ref="video"
        playsinline
        muted
        autoplay
        :class="{ gespiegeld: camera.gespiegeld.value }"
      ></video>
      <button class="wissel" aria-label="Wissel camera" @click="wisselCamera">⟲</button>
    </div>

    <ResultaatKaart
      :weergave="weergave"
      @bevestig="opBevestig"
      @scan-opnieuw="scanOpnieuw"
      @opnieuw="start"
    />
  </div>
</template>

<style scoped>
.scherm {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding-top: calc(env(safe-area-inset-top) + 64px);
  background: #0b0f0d;
}
.kader {
  --kleur: rgb(255 255 255 / 0.25);
  position: relative;
  width: calc(100% - 24px);
  margin: 0 auto;
  aspect-ratio: 1;
  border-radius: 28px;
  overflow: hidden;
  background: #1a201d;
  outline: 3px solid var(--kleur);
  outline-offset: -3px;
  transition: outline-color 0.2s;
}
.kader.herkend {
  outline-width: 6px;
  outline-offset: -6px;
  box-shadow: 0 0 40px color-mix(in srgb, var(--kleur) 55%, transparent);
}
video {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
video.gespiegeld {
  transform: scaleX(-1);
}
.wissel {
  position: absolute;
  right: 12px;
  bottom: 12px;
  width: 44px;
  height: 44px;
  padding: 0;
  border-radius: 50%;
  background: rgb(0 0 0 / 0.45);
  color: #fff;
  font-size: 1.3rem;
  backdrop-filter: blur(8px);
}
</style>
