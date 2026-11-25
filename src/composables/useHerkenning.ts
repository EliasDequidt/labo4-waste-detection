import { ref, watch, type Ref } from 'vue'
import { CONFIG, isBak, type BakKlasse } from '@/config'
import type { Herkend, Voorspelling } from '@/types'

/**
 * Maakt van de ruwe voorspellingen (8× per seconde) een rustig resultaat:
 * - een vuilbak verschijnt pas als het model STABIEL_MS lang > DREMPEL zeker is
 * - zonder klasse Restafval in het model: is er iets in beeld dat niet genoeg op een andere
 *   vuilbak lijkt, dan wordt het (na RESTAFVAL.STABIEL_MS) restafval. Die gok blijft staan
 *   tot je op "Weggegooid" (of "Opnieuw scannen") drukt, ook als het model nadien twijfelt.
 * - na "Weggegooid" wordt alles vergrendeld tot het voorwerp uit beeld is,
 *   zodat hetzelfde voorwerp niet twee keer een punt oplevert.
 */
export function useHerkenning(
  voorspellingen: Ref<Voorspelling[]>,
  heeftLegeKlasse: Ref<boolean>,
  restafvalTerugval: Ref<boolean>,
) {
  const resultaat = ref<Herkend | null>(null)
  const weggegooid = ref<BakKlasse | null>(null)

  let kandidaat: BakKlasse | null = null
  let kandidaatSinds = 0
  let twijfelSinds: number | null = null
  let leegSinds: number | null = null

  function ontgrendel() {
    weggegooid.value = null
    resultaat.value = null
    leegSinds = null
  }

  /** Welke vuilbak hoort bij deze voorspellingen, of null als het model twijfelt. */
  function kies(lijst: Voorspelling[], beste: Voorspelling): Herkend | null {
    if (isBak(beste.className) && beste.probability >= CONFIG.DREMPEL) {
      return { bak: beste.className, zekerheid: beste.probability, geschat: false }
    }
    if (!restafvalTerugval.value || !heeftLegeKlasse.value) return null

    // Kans dat er iets in beeld is = alles behalve de "Niks"-klassen samen.
    let voorwerp = 0
    let besteBak = 0
    for (const v of lijst) {
      if (!isBak(v.className)) continue
      voorwerp += v.probability
      besteBak = Math.max(besteBak, v.probability)
    }
    if (voorwerp >= CONFIG.RESTAFVAL.VOORWERP && besteBak < CONFIG.RESTAFVAL.MAX_ANDERE_BAK) {
      return { bak: 'Restafval', zekerheid: voorwerp, geschat: true }
    }
    return null
  }

  watch(voorspellingen, (lijst) => {
    if (!lijst.length) return
    const h = lijst.reduce((a, b) => (b.probability > a.probability ? b : a))
    const nu = performance.now()

    // Wacht tot het voorwerp weg is (een klasse die geen vuilbak is, bv. "Achtergrond").
    if (weggegooid.value) {
      if (!isBak(h.className) && h.probability >= 0.6) {
        leegSinds ??= nu
        if (nu - leegSinds >= CONFIG.WEG_TIJD_MS) ontgrendel()
      } else {
        leegSinds = null
      }
      return
    }

    // Een restafval-gok blijft vergrendeld tot er op een knop gedrukt wordt.
    if (resultaat.value?.geschat) return

    const gekozen = kies(lijst, h)
    if (gekozen) {
      twijfelSinds = null
      if (kandidaat !== gekozen.bak) {
        kandidaat = gekozen.bak
        kandidaatSinds = nu
      }
      const wacht = gekozen.geschat ? CONFIG.RESTAFVAL.STABIEL_MS : CONFIG.STABIEL_MS
      if (nu - kandidaatSinds >= wacht) resultaat.value = gekozen
    } else {
      kandidaat = null
      if (resultaat.value) {
        twijfelSinds ??= nu
        if (nu - twijfelSinds >= CONFIG.LOSLAAT_MS) resultaat.value = null
      }
    }
  })

  /** Bevestigt het huidige resultaat. Geeft terug wat er weggegooid is, of null. */
  function bevestig() {
    const r = resultaat.value
    if (!r || weggegooid.value) return null
    weggegooid.value = r.bak
    leegSinds = null
    // Zonder lege klasse kunnen we niet zien wanneer het voorwerp weg is.
    if (!heeftLegeKlasse.value) setTimeout(ontgrendel, 3000)
    return r
  }

  /** Verwerpt het huidige resultaat en kijkt opnieuw. */
  function scanOpnieuw() {
    resultaat.value = null
    kandidaat = null
    twijfelSinds = null
  }

  return { resultaat, weggegooid, bevestig, scanOpnieuw }
}
