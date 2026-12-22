/** Lightweight procedural Web Audio synthesizer for simulator feedback */
class SimulatorAudio {
  private ctx: AudioContext | null = null
  private engineOsc: OscillatorNode | null = null
  private engineSubOsc: OscillatorNode | null = null
  private engineGain: GainNode | null = null
  private scrubGain: GainNode | null = null
  private muted = false
  private started = false

  setMuted(m: boolean) {
    this.muted = m
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(m ? 0 : 0.03, this.ctx.currentTime, 0.06)
    }
    if (this.scrubGain && this.ctx && m) {
      this.scrubGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04)
    }
  }

  isMuted(): boolean {
    return this.muted
  }

  unlock() {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume()
      }
      return
    }
    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return
      const ctx = new AudioCtx()
      this.ctx = ctx

      // Engine hum
      const osc = ctx.createOscillator()
      const sub = ctx.createOscillator()
      const filter = ctx.createBiquadFilter()
      const gain = ctx.createGain()

      osc.type = 'sawtooth'
      osc.frequency.value = 54
      sub.type = 'triangle'
      sub.frequency.value = 27
      filter.type = 'lowpass'
      filter.frequency.value = 180
      gain.gain.value = 0

      osc.connect(filter)
      sub.connect(filter)
      filter.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      sub.start()

      this.engineOsc = osc
      this.engineSubOsc = sub
      this.engineGain = gain

      // Filtered noise for tire scrub / curb rumble
      const bufSize = ctx.sampleRate * 1.5
      const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1
      }
      const noise = ctx.createBufferSource()
      noise.buffer = buffer
      noise.loop = true
      const nFilter = ctx.createBiquadFilter()
      nFilter.type = 'bandpass'
      nFilter.frequency.value = 460
      nFilter.Q.value = 1.6
      const nGain = ctx.createGain()
      nGain.gain.value = 0
      noise.connect(nFilter)
      nFilter.connect(nGain)
      nGain.connect(ctx.destination)
      noise.start()
      this.scrubGain = nGain

      this.started = true
    } catch {
      // Ignore audio errors on restricted devices
    }
  }

  updateEngine(
    speedRatio: number,
    steerRatio: number,
    vehicleType: 'car' | 'truck' | 'bus',
    active: boolean,
  ) {
    if (!this.ctx || !this.engineOsc || !this.engineSubOsc || !this.engineGain || !this.scrubGain) return
    const now = this.ctx.currentTime
    if (this.muted || !active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08)
      this.scrubGain.gain.setTargetAtTime(0, now, 0.06)
      return
    }

    const baseFreq = vehicleType === 'bus' ? 40 : vehicleType === 'truck' ? 46 : 62
    const freq = baseFreq + speedRatio * (vehicleType === 'car' ? 95 : 58)
    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.08)
    this.engineSubOsc.frequency.setTargetAtTime(freq * 0.5, now, 0.08)
    this.engineGain.gain.setTargetAtTime(0.018 + speedRatio * 0.028, now, 0.08)

    const scrubLevel =
      speedRatio > 0.25 && steerRatio > 0.55
        ? Math.min(0.045, (steerRatio - 0.5) * speedRatio * 0.07)
        : 0
    this.scrubGain.gain.setTargetAtTime(scrubLevel, now, 0.05)
  }

  playImpact(kind: 'cone' | 'curb' | 'solid') {
    if (!this.ctx || this.muted) return
    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    if (kind === 'cone') {
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(220, now)
      osc.frequency.exponentialRampToValueAtTime(85, now + 0.14)
      gain.gain.setValueAtTime(0.16, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16)
    } else if (kind === 'curb') {
      osc.type = 'sine'
      osc.frequency.setValueAtTime(110, now)
      osc.frequency.exponentialRampToValueAtTime(42, now + 0.12)
      gain.gain.setValueAtTime(0.14, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14)
    } else {
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(95, now)
      osc.frequency.exponentialRampToValueAtTime(28, now + 0.22)
      gain.gain.setValueAtTime(0.2, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
    }

    osc.connect(gain)
    gain.connect(this.ctx.destination)
    osc.start(now)
    osc.stop(now + 0.26)
  }

  playSuccess() {
    if (!this.ctx || this.muted) return
    const now = this.ctx.currentTime
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((f, idx) => {
      if (!this.ctx) return
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(f, now + idx * 0.085)
      gain.gain.setValueAtTime(0.001, now + idx * 0.085)
      gain.gain.linearRampToValueAtTime(0.11, now + idx * 0.085 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.085 + 0.45)
      osc.connect(gain)
      gain.connect(this.ctx.destination)
      osc.start(now + idx * 0.085)
      osc.stop(now + idx * 0.085 + 0.5)
    })
  }
}

export const simAudio = new SimulatorAudio()
