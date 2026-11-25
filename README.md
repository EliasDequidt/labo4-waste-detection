# Waar moet het in?

Richt je gsm op een stuk afval en de app toont meteen in welke vuilbak het hoort: **PMD**, **Papier &
karton**, **GFT** of **Restafval**. De herkenning gebeurt met een zelf getraind Teachable Machine-model
dat volledig op je toestel draait.

Is de AI voor meer dan 90% zeker, dan verschijnt de vuilbak. Tik je op _Weggegooid_, dan krijg je een
punt. Je punten worden bewaard in Firebase.

Gebouwd met **Vue 3 + TypeScript + Vite**, **Bun**, TensorFlow.js + Teachable Machine en Firebase.

## Minimumvereisten: waar staat wat?

| Vereiste                                                | Waar                                                                                                    |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Eigen Teachable Machine-model, ≥ 2 klassen, ≥ 30 foto's | 5 klassen, zie [stap 1](#1-dataset-maken). Model in `public/model/`                                     |
| Export naar TensorFlow.js + `@teachablemachine/image`   | `src/composables/useAfvalModel.ts`                                                                      |
| Draait op je smartphone via HTTPS                       | Netlify via `netlify.toml`                                                                              |
| Beloningssysteem met drempel (> 90%)                    | `src/composables/useHerkenning.ts` (drempel in `src/config.ts`), ook gecontroleerd in `firestore.rules` |
| Bewaard in een BaaS                                     | Firebase Firestore + anonieme login, `src/services/opslag.ts`                                           |
| Geen personen, beelden blijven op je toestel            | Zie [Privacy](#privacy-beelden-blijven-op-je-toestel)                                                   |

## Snel starten

Je hebt [Bun](https://bun.sh) en [Node.js](https://nodejs.org) nodig.

```bash
bun install        # pakketten installeren
bun run dev        # ontwikkelserver op http://localhost:5173
bun run build      # typecheck + productiebuild in dist/
bun run format     # code opmaken met Prettier
```

## Projectstructuur

```
├── public/model/                 je geëxporteerde Teachable Machine-model
├── src/
│   ├── config.ts                 instellingen: Firebase, drempel, vuilbakken (pas dit aan)
│   ├── App.vue                   bovenbalk, punten, meldingen
│   ├── components/
│   │   ├── WelkomScherm.vue      eerste scherm + privacymelding
│   │   ├── SorteerScherm.vue     camera met kader
│   │   ├── ResultaatKaart.vue    "Dit hoort bij …" onderaan
│   │   └── StatistiekPaneel.vue  punten, niveau, aantal per vuilbak
│   ├── composables/
│   │   ├── useCamera.ts          camera starten en wisselen
│   │   ├── useAfvalModel.ts      model laden en voorspellen (in de browser)
│   │   └── useHerkenning.ts      drempel, stabiliteit, één punt per voorwerp
│   └── services/opslag.ts        Firebase of lokale opslag
├── firestore.rules               beveiligingsregels
└── netlify.toml                  bouwt en publiceert naar Netlify
```

## 1. Dataset maken

De vuilbakklassen moeten **exact** zo heten (hoofdletters tellen). Je mag beginnen met maar een paar vuilbakken; de app meldt welke nog ontbreken.

| Klasse        | Voorbeelden                                                                  |
| ------------- | ---------------------------------------------------------------------------- |
| `PMD`         | plastic flesjes, blikjes, drankkartons                                       |
| `Papier`      | karton, papieren zakjes, bekertjes van karton                                |
| `GFT`         | fruitschillen, klokhuizen, etensresten                                       |
| `Restafval`   | servetten, zakdoeken, chipszakjes                                            |
| `Achtergrond` | lege tafel, vloer of muur, geen voorwerp (de naam mag je kiezen, bv. `Niks`) |

- Minstens 30 foto's per klasse, liefst 60 à 100.
- Gebruik verschillende voorwerpen per klasse, niet steeds hetzelfde flesje.
- Wissel van moment, licht, achtergrond, afstand en hoek.
- Alleen voorwerpen en ruimtes in beeld, hooguit je hand. Geen personen.
- Minstens één klasse zonder afval is belangrijk: zo weet de app wanneer er niets in beeld is.
  Elke klasse die geen vuilbak is, telt als "geen afval".
- Train met dezelfde soort beelden als je later gebruikt: richt de camera op het voorwerp,
  niet op jezelf. Anders leert het model je gezicht of je trui in plaats van het afval.

## 2. Trainen in Teachable Machine

1. Ga naar [teachablemachine.withgoogle.com](https://teachablemachine.withgoogle.com) → _Image Project_ → _Standard image model_.
2. Voeg de foto's per klasse toe en klik op _Train Model_.
3. Test in het voorbeeldvenster. Bekijk via _Advanced_ → _Under the hood_ de nauwkeurigheid per klasse.
4. _Export Model_ → tabblad _Tensorflow.js_ → **Download** (niet _Upload_).
5. Pak de zip uit in `public/model/` (`model.json`, `metadata.json`, `weights.bin`).

## 3. Firebase instellen

Zonder Firebase werkt de app ook: dan worden de punten op het toestel bewaard. Zo kun je eerst testen.

1. [console.firebase.google.com](https://console.firebase.google.com) → _Add project_. Google Analytics mag uit.
2. Klik op het web-icoon `</>`. Kopieer de waarden uit `firebaseConfig` naar `FIREBASE_CONFIG` in `src/config.ts`.
3. _Build_ → _Authentication_ → _Get started_ → _Sign-in method_ → zet **Anonymous** aan.
4. _Build_ → _Firestore Database_ → _Create database_ → locatie `europe-west1` (België) → _production mode_.
5. Tabblad _Regels_ → plak de inhoud van `firestore.rules` → _Publiceren_.

Elk toestel krijgt zo een anonieme gebruikers-ID. Er is geen naam of e-mail nodig.

**Gegevens in Firestore**

- `gebruikers/{uid}`: `punten`, `perBak` (aantal per vuilbak), `bijgewerkt`
- `gebruikers/{uid}/sorteringen/{id}`: `soort`, `zekerheid`, `tijd`. Eén document per weggegooid voorwerp.

**De regels in `firestore.rules`** zorgen ervoor dat je alleen je eigen gegevens ziet, dat je punten
per keer met precies 1 stijgen en dat een punt alleen telt bij een zekerheid van minstens 0,9.

## 4. Online zetten (Netlify)

1. Push het project (inclusief `public/model/`) naar GitHub.
2. [app.netlify.com](https://app.netlify.com) → _Add new site_ → _Import an existing project_ → **GitHub**
   → kies de repository. De instellingen komen uit `netlify.toml`, je hoeft niets in te vullen.
3. Klik op _Deploy_. Je app staat online op `https://<naam>.netlify.app`. Dat is HTTPS, dus de camera werkt.
4. Bij elke push naar `main` zet Netlify automatisch de nieuwe versie online.

## 5. Op je Samsung

- Open het adres in **Chrome** of **Samsung Internet** en geef toestemming voor de camera.
- De app gebruikt de achtercamera. Met ⟲ wissel je van camera.
- Het scherm blijft aan zolang de app open is, en je gsm trilt kort zodra er een vuilbak verschijnt.
- Tip: _menu_ → _Toevoegen aan startscherm_. Dan open je de app als een gewone app.

## Hoe het werkt

1. Houd het voorwerp voor de camera. Het vierkante beeld is exact wat de AI ziet: het middelste vierkant
   van het camerabeeld, net zoals in Teachable Machine. Bij een webcam of selfiecamera wordt het beeld
   gespiegeld, ook net zoals in Teachable Machine.
2. Is de AI minder dan 90% zeker, dan zie je _Even kijken…_ met een balk tot de drempel.
3. Is de AI minstens 0,4 seconde lang meer dan 90% zeker, dan verschijnt de vuilbak met een tip.
4. Tik op **Weggegooid** voor +1 punt. Daarna moet het voorwerp eerst uit beeld (een klasse
   zonder afval, bv. `Achtergrond`) voor je het volgende kan scannen. Zo levert één voorwerp maar één punt op.
5. Tik op ⭐ rechtsboven voor je punten, je niveau en het aantal per vuilbak.

## Privacy: beelden blijven op je toestel

- **De AI draait in de browser.** TensorFlow.js voert het model uit op je gsm. Camerabeelden worden
  nergens opgeslagen of verstuurd. Ze gaan alleen naar een onzichtbaar canvas in het geheugen.
- **Naar Firebase gaat alleen tekst:** de afvalsoort, de zekerheid en het tijdstip, gekoppeld aan een
  anonieme ID. Geen foto's, geen naam.
- **Ook het trainen gebeurt lokaal.** Teachable Machine traint in je browser. Met _Download_ in plaats van
  _Upload my model_ host je het model zelf en komen er geen trainingsbeelden bij Google terecht.
- **De dataset bevat alleen voorwerpen en ruimtes**, geen personen.
- De app toont dit ook bij de start en in het puntenoverzicht.

## Technische keuzes

- **TensorFlow.js 1.3.1 en `@teachablemachine/image` 0.8.5** staan bewust vast: de Teachable Machine-bibliotheek werkt alleen met die versie.
- **TypeScript 5.9** in plaats van 7: `vue-tsc` werkt nog niet samen met TypeScript 7.
- **Het model staat niet in de reactieve Vue-state.** Een Vue-proxy rond een TensorFlow.js-model maakt het traag.
- **Firebase wordt dynamisch geladen**, dus zonder Firebase-config wordt die code nooit gedownload.
