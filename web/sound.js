// Original quiet loop written for Gridora. It plays through the device output,
// so the computer or phone volume is what makes it louder or softer.
const NOTES = [220, 261.63, 293.66, 329.63, 392, 329.63, 293.66, 261.63]

let wanted = false
let context = null
let timer = 0
let step = 0

export function setSound(on) {
  wanted = on
  if (!on) {
    window.clearTimeout(timer)
    timer = 0
    return
  }
  const ctx = audio()
  if (!ctx) return
  void ctx.resume()
  if (!timer) play(ctx)
}

function audio() {
  if (context) return context
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  context = new Ctx()
  return context
}

function play(ctx) {
  if (!wanted) return
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.value = NOTES[step % NOTES.length] ?? 220
  step += 1
  const now = ctx.currentTime
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.028, now + 0.08)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.5)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 1.6)
  timer = window.setTimeout(() => play(ctx), 1700)
}

document.addEventListener('pointerdown', () => {
  if (wanted && context) void context.resume()
})
