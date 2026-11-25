<script setup lang="ts">
import { computed } from 'vue'
import { BAKKEN, CONFIG, pct } from '@/config'
import type { Weergave } from '@/types'

const props = defineProps<{ weergave: Weergave }>()
defineEmits<{ bevestig: []; scanOpnieuw: []; opnieuw: [] }>()

const bak = computed(() =>
  props.weergave.type === 'resultaat' || props.weergave.type === 'bedankt'
    ? BAKKEN[props.weergave.bak]
    : null,
)
</script>

<template>
  <div class="kaart" :style="bak ? { '--kleur': bak.kleur } : undefined">
    <Transition name="wissel" mode="out-in">
      <!-- Model laden -->
      <div v-if="weergave.type === 'laden'" key="laden" class="melding">
        <span class="spinner"></span>
        <div>
          <strong>AI-model laden…</strong>
          <p>Dit duurt enkele seconden.</p>
        </div>
      </div>

      <!-- Niets in beeld -->
      <div v-else-if="weergave.type === 'zoeken'" key="zoeken" class="melding">
        <span class="bol">📷</span>
        <div>
          <strong>Houd je afval in het kader</strong>
          <p>De AI herkent PMD, papier & karton, GFT en restafval.</p>
        </div>
      </div>

      <!-- Camera geeft geen beeld -->
      <div v-else-if="weergave.type === 'geenBeeld'" key="geenBeeld" class="melding">
        <span class="bol">🚫</span>
        <div>
          <strong>Je camera geeft geen beeld</strong>
          <p>Staat het klepje voor je webcam open en is de camera aan?</p>
        </div>
      </div>

      <!-- Model is nog niet zeker genoeg -->
      <div v-else-if="weergave.type === 'twijfel'" key="twijfel" class="twijfel">
        <div class="regel">
          <strong>Even kijken…</strong>
          <span>{{ weergave.gok }} · {{ pct(weergave.zekerheid) }}</span>
        </div>
        <div class="meter">
          <div class="vulling" :style="{ width: pct(weergave.zekerheid) }"></div>
          <div class="drempel" :style="{ left: pct(CONFIG.DREMPEL) }"></div>
        </div>
        <p>
          {{
            weergave.zekerheid >= CONFIG.DREMPEL
              ? 'Even stilhouden…'
              : 'Houd het voorwerp stil en wat dichterbij.'
          }}
        </p>
      </div>

      <!-- Resultaat: waar moet het in? -->
      <div v-else-if="weergave.type === 'resultaat' && bak" key="resultaat" class="resultaat">
        <div class="kop">
          <span class="bol groot">{{ bak.icoon }}</span>
          <div>
            <span class="label">{{
              weergave.geschat ? 'Geen PMD of papier, dus' : 'Dit hoort bij'
            }}</span>
            <h2>{{ bak.label }}</h2>
          </div>
          <span class="zeker">{{ weergave.geschat ? 'gok' : pct(weergave.zekerheid) }}</span>
        </div>
        <p class="wat">{{ bak.wat }}</p>
        <p class="tip">💡 {{ bak.tip }}</p>
        <button class="knop gekleurd" @click="$emit('bevestig')">
          Weggegooid <span class="plus">+1 punt</span>
        </button>
        <button v-if="weergave.geschat" class="ander" @click="$emit('scanOpnieuw')">
          Klopt niet? Opnieuw scannen
        </button>
      </div>

      <!-- Bedankt, wacht tot het voorwerp weg is -->
      <div v-else-if="weergave.type === 'bedankt' && bak" key="bedankt" class="melding bedankt">
        <span class="bol vinkje">✓</span>
        <div>
          <strong>Goed gesorteerd! +1 punt</strong>
          <p>Haal het voorwerp uit beeld om het volgende te scannen.</p>
        </div>
      </div>

      <!-- Fout -->
      <div v-else-if="weergave.type === 'fout'" key="fout" class="fout">
        <div class="melding">
          <span class="bol">⚠️</span>
          <div>
            <strong>Er ging iets mis</strong>
            <p>{{ weergave.melding }}</p>
          </div>
        </div>
        <button class="knop" @click="$emit('opnieuw')">Opnieuw proberen</button>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.kaart {
  --kleur: var(--accent);
  flex: 1;
  min-height: 220px;
  padding: 26px 20px calc(env(safe-area-inset-bottom) + 20px);
  background: #fff;
  border-radius: 28px 28px 0 0;
  box-shadow: 0 -8px 30px rgb(0 0 0 / 0.18);
}
p {
  margin: 4px 0 0;
  color: var(--zacht);
  font-size: 0.92rem;
}

.melding {
  display: flex;
  align-items: center;
  gap: 14px;
}
.melding strong {
  font-size: 1.08rem;
}
.bol {
  flex: none;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  font-size: 1.5rem;
  background: #f1f5f2;
}
.bol.groot {
  width: 64px;
  height: 64px;
  font-size: 2rem;
  background: color-mix(in srgb, var(--kleur) 14%, white);
}
.bol.vinkje {
  background: var(--kleur);
  color: #fff;
  font-weight: 700;
}

.twijfel .regel {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.twijfel .regel strong {
  font-size: 1.08rem;
}
.twijfel .regel span {
  color: var(--zacht);
  font-size: 0.9rem;
}
.meter {
  position: relative;
  height: 10px;
  margin: 12px 0 6px;
  border-radius: 5px;
  background: #e8ece9;
}
.vulling {
  height: 100%;
  border-radius: 5px;
  background: #94a3b8;
  transition: width 0.12s linear;
}
.drempel {
  position: absolute;
  top: -4px;
  bottom: -4px;
  width: 2px;
  background: var(--tekst);
}

.resultaat .kop {
  display: flex;
  align-items: center;
  gap: 14px;
}
.label {
  color: var(--zacht);
  font-size: 0.85rem;
  font-weight: 500;
}
h2 {
  margin: 0;
  font-size: 1.9rem;
  line-height: 1.1;
  letter-spacing: -0.02em;
  color: var(--kleur);
}
.zeker {
  margin-left: auto;
  align-self: flex-start;
  font-size: 0.8rem;
  font-weight: 600;
  color: var(--kleur);
  background: color-mix(in srgb, var(--kleur) 12%, white);
  padding: 4px 8px;
  border-radius: 99px;
}
.wat {
  margin-top: 14px;
  color: var(--tekst);
  font-weight: 500;
}
.tip {
  margin-bottom: 16px;
}
.gekleurd {
  background: var(--kleur);
}
.plus {
  opacity: 0.8;
  font-weight: 500;
  margin-left: 6px;
}

.ander {
  display: block;
  margin: 12px auto 0;
  padding: 6px 12px;
  background: none;
  color: var(--zacht);
  font-size: 0.9rem;
  text-decoration: underline;
}

.fout .knop {
  margin-top: 16px;
}

.spinner {
  flex: none;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  border: 4px solid #e8ece9;
  border-top-color: var(--accent);
  animation: draai 0.9s linear infinite;
}
@keyframes draai {
  to {
    transform: rotate(360deg);
  }
}

.wissel-enter-active,
.wissel-leave-active {
  transition:
    opacity 0.15s,
    transform 0.15s;
}
.wissel-enter-from {
  opacity: 0;
  transform: translateY(8px);
}
.wissel-leave-to {
  opacity: 0;
}
</style>
