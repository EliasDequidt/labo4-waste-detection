// Opslag van punten: Firebase (anonieme login + Firestore) of lokaal op het toestel.
// Er gaan NOOIT beelden naar de opslag, alleen de afvalsoort, de zekerheid en het tijdstip.
import { BAK_KLASSEN, FIREBASE_CONFIG, type BakKlasse } from '@/config'
import type { Opslag, Stats } from '@/types'

export const legeStats = (): Stats => ({
  punten: 0,
  perBak: Object.fromEntries(BAK_KLASSEN.map((k) => [k, 0])) as Stats['perBak'],
})

/** Vult ontbrekende vuilbakken aan met 0. */
function normaliseer(data: Partial<Stats> | undefined): Stats {
  const stats = legeStats()
  stats.punten = data?.punten ?? 0
  for (const k of BAK_KLASSEN) stats.perBak[k] = data?.perBak?.[k] ?? 0
  return stats
}

function lokaleOpslag(): Opslag {
  const STATS = 'afval-stats'
  const LOG = 'afval-log'

  return {
    soort: 'dit toestel',

    async laad() {
      return normaliseer(JSON.parse(localStorage.getItem(STATS) ?? '{}'))
    },

    async bewaar(bak: BakKlasse, zekerheid: number) {
      const stats = await this.laad()
      stats.punten += 1
      stats.perBak[bak] += 1
      localStorage.setItem(STATS, JSON.stringify(stats))

      const log: unknown[] = JSON.parse(localStorage.getItem(LOG) ?? '[]')
      log.push({ soort: bak, zekerheid, tijd: new Date().toISOString() })
      localStorage.setItem(LOG, JSON.stringify(log.slice(-500)))
    },
  }
}

async function firebaseOpslag(): Promise<Opslag> {
  // Dynamisch laden: zonder Firebase-config wordt deze code nooit gedownload.
  const { initializeApp } = await import('firebase/app')
  const { getAuth, signInAnonymously } = await import('firebase/auth')
  const fs = await import('firebase/firestore')

  const app = initializeApp(FIREBASE_CONFIG)
  // Anonieme login: elk toestel krijgt een vaste, anonieme gebruikers-ID. Geen naam of e-mail nodig.
  const { user } = await signInAnonymously(getAuth(app))
  const db = fs.getFirestore(app)
  const gebruiker = fs.doc(db, 'gebruikers', user.uid)

  return {
    soort: 'Firebase (anoniem)',

    async laad() {
      const snap = await fs.getDoc(gebruiker)
      return normaliseer(snap.data() as Partial<Stats> | undefined)
    },

    async bewaar(bak, zekerheid) {
      // Totaal en logregel worden samen (atomair) weggeschreven.
      const batch = fs.writeBatch(db)
      batch.set(
        gebruiker,
        {
          punten: fs.increment(1),
          perBak: { [bak]: fs.increment(1) },
          bijgewerkt: fs.serverTimestamp(),
        },
        { merge: true },
      )
      batch.set(fs.doc(fs.collection(gebruiker, 'sorteringen')), {
        soort: bak,
        zekerheid,
        tijd: fs.serverTimestamp(),
      })
      await batch.commit()
    },
  }
}

export async function maakOpslag(waarschuw: (tekst: string) => void): Promise<Opslag> {
  if (!FIREBASE_CONFIG.apiKey) return lokaleOpslag()
  try {
    return await firebaseOpslag()
  } catch (err) {
    console.error(err)
    waarschuw('Firebase niet bereikbaar, punten worden op dit toestel bewaard.')
    return lokaleOpslag()
  }
}
