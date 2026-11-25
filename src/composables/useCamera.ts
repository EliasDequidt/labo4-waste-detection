import { onBeforeUnmount, ref, type Ref } from 'vue'

export type Richting = 'environment' | 'user'

/** Start de camera in een <video>-element. Standaard de achtercamera. */
export function useCamera(video: Readonly<Ref<HTMLVideoElement | null>>) {
  const richting = ref<Richting>('environment')
  /**
   * True voor een camera die naar jou kijkt (selfiecamera, laptopwebcam).
   * Teachable Machine spiegelt webcambeelden bij het trainen, dus de app doet dat dan ook.
   */
  const gespiegeld = ref(false)
  let stroom: MediaStream | null = null

  function stop() {
    stroom?.getTracks().forEach((t) => t.stop())
    stroom = null
  }

  async function start() {
    const el = video.value
    if (!el) throw new Error('Geen video-element')
    stop()
    stroom = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: richting.value },
        width: { ideal: 640 },
        height: { ideal: 480 },
      },
    })
    // Een laptopwebcam meldt meestal geen richting: behandel alles behalve "environment" als selfiecamera.
    const echteRichting = stroom.getVideoTracks()[0]?.getSettings().facingMode
    gespiegeld.value = echteRichting !== 'environment'

    el.muted = true
    el.srcObject = stroom
    await el.play()
  }

  async function wissel() {
    richting.value = richting.value === 'environment' ? 'user' : 'environment'
    await start()
  }

  onBeforeUnmount(stop)

  return { richting, gespiegeld, start, wissel, stop }
}
