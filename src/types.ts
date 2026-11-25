import type { BakKlasse } from '@/config'

export interface Bak {
  label: string
  kleur: string
  icoon: string
  /** Wat erin mag */
  wat: string
  /** Korte sorteertip */
  tip: string
}

export interface Voorspelling {
  className: string
  probability: number
}

/** Een vuilbak die de herkenning voorstelt. */
export interface Herkend {
  bak: BakKlasse
  zekerheid: number
  /** true = restafval als terugval: het model kent het voorwerp niet als PMD of papier */
  geschat: boolean
}

/** Wat de onderste kaart op dit moment toont. */
export type Weergave =
  | { type: 'laden' }
  | { type: 'zoeken' }
  | { type: 'geenBeeld' }
  | { type: 'twijfel'; gok: string; zekerheid: number }
  | { type: 'resultaat'; bak: BakKlasse; zekerheid: number; geschat: boolean }
  | { type: 'bedankt'; bak: BakKlasse }
  | { type: 'fout'; melding: string }

export interface Stats {
  punten: number
  perBak: Record<BakKlasse, number>
}

/** Gemeenschappelijke interface voor Firebase en lokale opslag. */
export interface Opslag {
  /** Waar de punten bewaard worden, om te tonen aan de gebruiker */
  soort: string
  laad(): Promise<Stats>
  /** +1 punt voor een voorwerp dat juist weggegooid is */
  bewaar(bak: BakKlasse, zekerheid: number): Promise<void>
}
