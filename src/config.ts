// ================================================================
// INSTELLINGEN: dit is het bestand dat je aanpast.
// ================================================================
import type { FirebaseOptions } from 'firebase/app'
import type { Bak } from '@/types'

/**
 * Plak hier de firebaseConfig uit de Firebase-console.
 * Laat apiKey leeg om de punten alleen op dit toestel te bewaren.
 * (Deze waarden zijn geen geheim: ze staan altijd in de webpagina. De beveiliging zit in firestore.rules.)
 */
export const FIREBASE_CONFIG: FirebaseOptions = {
  apiKey: 'AIzaSyBfMUM_V5CzWikMdyHsbDhdy7bSyrcBkGc',
  authDomain: 'waste-detection-5b665.firebaseapp.com',
  projectId: 'waste-detection-5b665',
  storageBucket: 'waste-detection-5b665.firebasestorage.app',
  messagingSenderId: '486466655739',
  appId: '1:486466655739:web:9222a2065a138fa8d4675e',
  measurementId: 'G-LFH2Z96R5M',
}

export const CONFIG = {
  /** Map in public/ met model.json, metadata.json en weights.bin */
  MODEL_URL: `${import.meta.env.BASE_URL}model/`,
  /** Minimale zekerheid om een vuilbak te tonen en een punt te geven (ook in firestore.rules) */
  DREMPEL: 0.9,
  /** Zo lang moet het model zeker zijn voor het de vuilbak toont (tegen flikkeren) */
  STABIEL_MS: 400,
  /** Zo lang mag het model twijfelen voor het resultaat verdwijnt */
  LOSLAAT_MS: 700,
  /** Zo lang moet het beeld leeg zijn na "Weggegooid" voor je verder kan */
  WEG_TIJD_MS: 800,
  /** Tijd tussen twee voorspellingen */
  INTERVAL_MS: 120,
  /** Klasse in je model voor een camera die geen beeld geeft (klepje dicht, camera uit) */
  GEEN_BEELD_KLASSE: 'Camera staat niet aan',
  /**
   * Restafval als terugval, zolang je model zelf geen klasse "Restafval" heeft:
   * er is iets in beeld, maar het lijkt niet genoeg op een andere vuilbak.
   */
  RESTAFVAL: {
    /**
     * Zo zeker moet het model zijn dat er iets in beeld is (alles behalve "Niks"-klassen samen).
     * Wordt als zekerheid bewaard: hou dit op minstens 0.9 voor firestore.rules.
     */
    VOORWERP: 0.9,
    /** Is een vuilbak (bv. PMD) minstens zo zeker, dan is het geen restafval maar twijfel */
    MAX_ANDERE_BAK: 0.75,
    /** Langer dan STABIEL_MS: geef het model eerst de kans om PMD of papier te herkennen */
    STABIEL_MS: 1200,
  },
} as const

/**
 * De sleutels moeten EXACT de klassenamen uit Teachable Machine zijn
 * (en ook in firestore.rules staan).
 */
export const BAKKEN = {
  PMD: {
    label: 'PMD',
    kleur: '#2563eb',
    icoon: '🧴',
    wat: 'Plastic en metalen verpakkingen, drankkartons',
    tip: 'Goed leegmaken en niet in elkaar steken.',
  },
  Papier: {
    label: 'Papier & karton',
    kleur: '#a16207',
    icoon: '📦',
    wat: 'Dozen, kranten, papieren zakken',
    tip: 'Vettig of vuil papier hoort bij restafval.',
  },
  GFT: {
    label: 'GFT',
    kleur: '#15803d',
    icoon: '🍏',
    wat: 'Fruit- en groenteresten, etensresten',
    tip: 'Zonder verpakking of plastic zakje.',
  },
  Restafval: {
    label: 'Restafval',
    kleur: '#475569',
    icoon: '🗑️',
    wat: 'Servetten, zakdoeken, kauwgom',
    tip: 'Twijfel je? Kijk op de afvalwijzer van je gemeente.',
  },
} as const satisfies Record<string, Bak>

export type BakKlasse = keyof typeof BAKKEN

export const BAK_KLASSEN = Object.keys(BAKKEN) as BakKlasse[]

/** Niveaus van het beloningssysteem */
export const NIVEAUS = [
  { vanaf: 0, naam: 'Starter' },
  { vanaf: 10, naam: 'Sorteerder' },
  { vanaf: 25, naam: 'Afvalheld' },
  { vanaf: 50, naam: 'Recyclekampioen' },
  { vanaf: 100, naam: 'Eco-legende' },
] as const

export const isBak = (klasse: string): klasse is BakKlasse => klasse in BAKKEN

/** Gebruik de restafval-terugval alleen als het model zelf geen klasse Restafval kent. */
export const gebruiktRestafvalTerugval = (klassen: readonly string[]): boolean =>
  !klassen.includes('Restafval')

export const labelVan = (klasse: string): string => (isBak(klasse) ? BAKKEN[klasse].label : klasse)

export const pct = (p: number): string => `${Math.round(p * 100)}%`

export function niveauVan(punten: number) {
  let index = 0
  NIVEAUS.forEach((n, i) => {
    if (punten >= n.vanaf) index = i
  })
  return { huidig: NIVEAUS[index]!, volgend: NIVEAUS[index + 1] ?? null }
}
