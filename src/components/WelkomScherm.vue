<script setup lang="ts">
import { BAKKEN } from '@/config'

defineEmits<{ start: [] }>()

const veilig = window.isSecureContext
</script>

<template>
  <div class="welkom">
    <div class="inhoud">
      <div class="logo">♻️</div>
      <h1>Waar moet het in?</h1>
      <p class="intro">
        Richt je camera op je afval. De AI zegt meteen in welke vuilbak het hoort.
      </p>

      <ul class="bakken">
        <li v-for="(bak, klasse) in BAKKEN" :key="klasse" :style="{ '--kleur': bak.kleur }">
          <span class="icoon">{{ bak.icoon }}</span>
          {{ bak.label }}
        </li>
      </ul>

      <div class="privacy">
        <span>🔒</span>
        <p>
          <strong>Beelden blijven op je toestel.</strong> De AI draait in je browser. Er worden geen
          foto's opgeslagen of verstuurd. Richt de camera alleen op voorwerpen, niet op personen.
        </p>
      </div>
    </div>

    <div class="onder">
      <p v-if="!veilig" class="waarschuwing">
        De camera werkt alleen via https. Open de online versie van deze pagina.
      </p>
      <button class="knop" @click="$emit('start')">Camera starten</button>
    </div>
  </div>
</template>

<style scoped>
.welkom {
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: calc(env(safe-area-inset-top) + 48px) 24px calc(env(safe-area-inset-bottom) + 24px);
  background: radial-gradient(120% 60% at 50% 0%, #dcfce7 0%, var(--bg) 60%);
}
.inhoud {
  text-align: center;
}
.logo {
  width: 88px;
  height: 88px;
  margin: 0 auto 20px;
  border-radius: 28px;
  display: grid;
  place-items: center;
  font-size: 44px;
  background: #fff;
  box-shadow: 0 10px 30px rgb(21 128 61 / 0.18);
}
h1 {
  font-size: 1.9rem;
  letter-spacing: -0.02em;
  margin: 0 0 8px;
}
.intro {
  color: var(--zacht);
  font-size: 1.05rem;
  margin: 0 auto 28px;
  max-width: 320px;
}
.bakken {
  list-style: none;
  padding: 0;
  margin: 0 0 28px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.bakken li {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px;
  border-radius: 16px;
  background: #fff;
  font-weight: 600;
  font-size: 0.95rem;
  text-align: left;
  border-left: 4px solid var(--kleur);
}
.icoon {
  font-size: 1.3rem;
}
.privacy {
  display: flex;
  gap: 12px;
  text-align: left;
  padding: 14px 16px;
  border-radius: 16px;
  background: rgb(255 255 255 / 0.7);
  font-size: 0.88rem;
  color: var(--zacht);
}
.privacy p {
  margin: 0;
}
.privacy strong {
  color: var(--tekst);
}
.onder {
  padding-top: 24px;
}
.waarschuwing {
  background: #fef3c7;
  color: #92400e;
  border-radius: 12px;
  padding: 10px 12px;
  font-size: 0.88rem;
  margin: 0 0 12px;
}
</style>
