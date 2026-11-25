import { computed, onBeforeUnmount, ref, shallowRef, type Ref } from 'vue'
import * as tmImage from '@teachablemachine/image'
import { BAK_KLASSEN, CONFIG, gebruiktRestafvalTerugval, isBak } from '@/config'
import type { Voorspelling } from '@/types'

/**
 * Laadt het Teachable Machine-model en voorspelt continu wat de camera ziet.
 * Alles draait in de browser: de beelden verlaten het toestel nooit.
 */
export function useAfvalModel(
  video: Readonly<Ref<HTMLVideoElement | null>>,
  gespiegeld: Readonly<Ref<boolean>>,
) {
  // Het model hoort niet in reactieve state: een Vue-proxy rond TensorFlow.js maakt het traag.
  let model: tmImage.CustomMobileNet | null = null
  let frame = 0
  let bezig = false
  let laatste = 0

  const klassen = ref<string[]>([])
  const voorspellingen = shallowRef<Voorspelling[]>([])

  const uitsnede = document.createElement('canvas')
  uitsnede.width = uitsnede.height = 224
  const ctx = uitsnede.getContext('2d')!

  const huidige = computed<Voorspelling | null>(() =>
    voorspellingen.value.length
      ? voorspellingen.value.reduce((a, b) => (b.probability > a.probability ? b : a))
      : null,
  )
  /** Elke klasse die geen vuilbak is (bv. "Achtergrond" of "Niks") betekent: geen afval in beeld. */
  const heeftLegeKlasse = computed(() => klassen.value.some((k) => !isBak(k)))
  /** Geen klasse Restafval in het model: alles wat geen andere vuilbak is, wordt restafval. */
  const restafvalTerugval = computed(() => gebruiktRestafvalTerugval(klassen.value))

  /** Laadt het model en geeft problemen met de klassen terug. */
  async function laad(): Promise<string[]> {
    model = await tmImage.load(CONFIG.MODEL_URL + 'model.json', CONFIG.MODEL_URL + 'metadata.json')
    klassen.value = model.getClassLabels()

    const problemen: string[] = []
    const ontbreekt = BAK_KLASSEN.filter(
      (k) => !klassen.value.includes(k) && !(k === 'Restafval' && restafvalTerugval.value),
    )
    if (ontbreekt.length)
      problemen.push(`Je model kent deze vuilbakken nog niet: ${ontbreekt.join(', ')}`)
    if (!heeftLegeKlasse.value)
      problemen.push('Voeg een klasse toe zonder afval (bv. "Achtergrond") aan je model.')
    return problemen
  }

  /**
   * Het middelste vierkant van het camerabeeld, verkleind tot 224×224.
   * Precies zoals Teachable Machine het bij het trainen en in het voorbeeld doet,
   * en precies wat de gebruiker in de app ziet.
   */
  function tekenUitsnede(v: HTMLVideoElement) {
    const s = Math.min(v.videoWidth, v.videoHeight)
    const sx = (v.videoWidth - s) / 2
    const sy = (v.videoHeight - s) / 2
    ctx.save()
    if (gespiegeld.value) {
      ctx.translate(224, 0)
      ctx.scale(-1, 1)
    }
    ctx.drawImage(v, sx, sy, s, s, 0, 0, 224, 224)
    ctx.restore()
  }

  async function lus(t: number) {
    frame = requestAnimationFrame(lus)
    const v = video.value
    if (bezig || !model || !v || v.readyState < 2 || t - laatste < CONFIG.INTERVAL_MS) return
    bezig = true
    laatste = t
    try {
      tekenUitsnede(v)
      voorspellingen.value = await model.predict(uitsnede)
    } catch (err) {
      console.error(err)
    } finally {
      bezig = false
    }
  }

  function startVoorspellen() {
    cancelAnimationFrame(frame)
    frame = requestAnimationFrame(lus)
  }

  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    model?.dispose()
  })

  return {
    klassen,
    voorspellingen,
    huidige,
    heeftLegeKlasse,
    restafvalTerugval,
    laad,
    startVoorspellen,
  }
}
