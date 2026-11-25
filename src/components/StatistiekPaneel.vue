<script setup lang="ts">
import { computed } from 'vue'
import { BAKKEN, BAK_KLASSEN, niveauVan } from '@/config'
import type { Stats } from '@/types'

const props = defineProps<{ stats: Stats; opslag: string }>()
defineEmits<{ sluit: [] }>()

const niveau = computed(() => niveauVan(props.stats.punten))
const voortgang = computed(() => {
  const { huidig, volgend } = niveau.value
  if (!volgend) return 1
  return (props.stats.punten - huidig.vanaf) / (volgend.vanaf - huidig.vanaf)
})
const meeste = computed(() => Math.max(1, ...BAK_KLASSEN.map((k) => props.stats.perBak[k])))
</script>

<template>
  <div class="achtergrond" @click.self="$emit('sluit')">
    <section class="paneel" role="dialog" aria-label="Jouw punten">
      <div class="greep"></div>

      <div class="totaal">
        <span class="getal">{{ stats.punten }}</span>
        <span
          >punten · {{ stats.punten === 1 ? '1 voorwerp' : `${stats.punten} voorwerpen` }} juist
          gesorteerd</span
        >
      </div>

      <div class="niveau">
        <div class="regel">
          <strong>{{ niveau.huidig.naam }}</strong>
          <span v-if="niveau.volgend">
            nog {{ niveau.volgend.vanaf - stats.punten }} tot {{ niveau.volgend.naam }}
          </span>
          <span v-else>hoogste niveau 🎉</span>
        </div>
        <div class="balk"><div :style="{ width: `${voortgang * 100}%` }"></div></div>
      </div>

      <ul class="per-bak">
        <li v-for="k in BAK_KLASSEN" :key="k" :style="{ '--kleur': BAKKEN[k].kleur }">
          <span class="icoon">{{ BAKKEN[k].icoon }}</span>
          <span class="naam">{{ BAKKEN[k].label }}</span>
          <div class="balk">
            <div :style="{ width: `${(stats.perBak[k] / meeste) * 100}%` }"></div>
          </div>
          <span class="aantal">{{ stats.perBak[k] }}</span>
        </li>
      </ul>

      <div class="info">
        <h3>Hoe werkt het?</h3>
        <p>
          Je krijgt alleen een punt als de AI voor meer dan 90% zeker is en je bevestigt dat je het
          voorwerp hebt weggegooid.
        </p>
        <h3>🔒 Privacy</h3>
        <p>
          De AI draait op je toestel. Camerabeelden worden nooit opgeslagen of verstuurd. Bewaard in
          {{ opslag }}: alleen de afvalsoort, de zekerheid en het tijdstip.
        </p>
      </div>

      <button class="knop" @click="$emit('sluit')">Sluiten</button>
    </section>
  </div>
</template>

<style scoped>
.achtergrond {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: rgb(0 0 0 / 0.45);
}
.paneel {
  width: 100%;
  max-width: 480px;
  max-height: 90dvh;
  overflow-y: auto;
  background: #fff;
  border-radius: 28px 28px 0 0;
  padding: 10px 20px calc(env(safe-area-inset-bottom) + 20px);
}
.greep {
  width: 40px;
  height: 5px;
  border-radius: 3px;
  background: #d6dbd8;
  margin: 0 auto 18px;
}
.totaal {
  display: flex;
  flex-direction: column;
  align-items: center;
  color: var(--zacht);
  font-size: 0.9rem;
}
.getal {
  font-size: 3.2rem;
  font-weight: 800;
  line-height: 1;
  color: var(--accent);
  letter-spacing: -0.03em;
}
.niveau {
  margin: 20px 0;
  padding: 14px 16px;
  border-radius: 16px;
  background: #f1f5f2;
}
.regel {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 0.88rem;
  color: var(--zacht);
}
.regel strong {
  color: var(--tekst);
  font-size: 1rem;
}
.balk {
  height: 8px;
  border-radius: 4px;
  background: #e2e8e4;
  margin-top: 8px;
  overflow: hidden;
}
.balk div {
  height: 100%;
  border-radius: 4px;
  background: var(--kleur, var(--accent));
  transition: width 0.3s;
}
.per-bak {
  list-style: none;
  padding: 0;
  margin: 0;
  display: grid;
  gap: 12px;
}
.per-bak li {
  display: grid;
  grid-template-columns: 28px 110px 1fr 28px;
  align-items: center;
  gap: 8px;
  font-size: 0.92rem;
}
.per-bak .balk {
  margin: 0;
}
.icoon {
  font-size: 1.2rem;
}
.aantal {
  text-align: right;
  font-weight: 600;
}
.info {
  margin: 24px 0 20px;
}
h3 {
  font-size: 0.92rem;
  margin: 14px 0 4px;
}
.info p {
  margin: 0;
  font-size: 0.88rem;
  color: var(--zacht);
}
.knop {
  background: var(--tekst);
}
</style>
