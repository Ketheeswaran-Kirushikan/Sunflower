// The score, outdoor ambience, turbine and footsteps share one mute control.
export function soundscape(button) {
  let ctx, master, wind, buffer, timer
  let stepSounds, engineSound, engine, engineGain
  let flightPosition = null, stepIndex = 0, lastStep = -1
  const ambience = new Map()
  let muted = false, active = false, nocturnal = false, beat = 0, altitude = 0, evening = 0, morning = false
  const score = [293.66,440,493.88,0,659.25,587.33,0,0,392,440,293.66,0,220,0,0,0]
  function mixNature() {
    for (const [night,gain] of ambience) {
      const dusk = morning ? 0 : nocturnal ? 1 : evening
      const level = (night ? .86*dusk : .74*(1-dusk)) * (1-.58*evening)
      gain.gain.setTargetAtTime(level*(1-altitude),ctx.currentTime,.45)
    }
  }
  async function loadClip(context, url, ready) {
    try {
      const data = await (await fetch(url)).arrayBuffer()
      const clip = await context.decodeAudioData(data)
      if (context === ctx) ready(clip)
    } catch {
      // Keep the score and synthesized wind if a browser cannot decode MP3.
    }
  }
  function playNature(context, url, night) {
    loadClip(context,url,clip=>{
      const source = context.createBufferSource()
      source.buffer = clip
      source.loop = true
      const gain = context.createGain()
      gain.gain.value = 0
      source.connect(gain).connect(master)
      ambience.set(night,gain)
      mixNature()
      source.start()
    })
  }
  function mixEngine() {
    if (!engineSound) return
    const now = ctx.currentTime
    if (flightPosition === null) {
      if (engine) {
        engineGain.gain.setTargetAtTime(0,now,.09)
        engine.stop(now+.6)
        engine = engineGain = null
      }
      return
    }
    if (!engine) {
      engine = ctx.createBufferSource()
      engine.buffer = engineSound
      engine.loop = true
      engineGain = ctx.createGain()
      engineGain.gain.value = 0
      engine.connect(engineGain).connect(master)
      engine.start()
    }
    // Both passes follow the plane. Holding the scroll position sustains
    // the current throttle, and reversing it sweeps the same range.
    const pass = (center,spread) => Math.exp(-(((flightPosition-center)/spread)**2))
    const takeoff = pass(.247,.075)
    const approach = pass(.774,.069)
    const airborne = (altitude-.35)/.65
    const level = .035 + .525*airborne + .62*takeoff + .43*approach
    const rate = .73 + .24*airborne + .28*takeoff - .09*approach
    engineGain.gain.setTargetAtTime(level,now,.12)
    engine.playbackRate.setTargetAtTime(rate,now,.16)
  }
  function footstep(surface, proximity = 1) {
    if (!stepSounds || muted || !active || document.hidden || ctx.state !== 'running') return
    const now = ctx.currentTime
    // Fast swipes can skip over several steps. Never queue a burst of taps.
    if (now-lastStep < .145) return
    lastStep = now
    const source = ctx.createBufferSource()
    const gain = ctx.createGain()
    const tile = surface === 'tile'
    // Four 400 ms clips per surface, with the indoor sandals first.
    const sample = stepIndex++ % 4
    source.buffer = stepSounds
    source.playbackRate.value = [1,.96,1.035,.985][sample]
    gain.gain.value = (tile ? 1.3 : .86) * proximity
    source.connect(gain).connect(master)
    source.start(now,(sample + (tile ? 0 : 4))*.4,.395)
  }
  function note(hz, when, level, duration, end = hz) {
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.frequency.setValueAtTime(hz,when)
    osc.frequency.exponentialRampToValueAtTime(end,when+duration)
    env.gain.setValueAtTime(0,when)
    env.gain.linearRampToValueAtTime(level,when+.009)
    env.gain.exponentialRampToValueAtTime(.00001,when+duration)
    osc.connect(env).connect(master)
    osc.start(when)
    osc.stop(when+duration+.05)
  }
  function pluck(freq,time) {
    if (!freq) return
    for (const [partial,volume,tail] of [[1,.19,3.6],[2,.071,1.35],[3.01,.027,.65],[5.04,.009,.2]]) {
      note(freq*partial*1.005,time,volume,tail,freq*partial)
    }
    note(freq*.5,time+.055,.027,3.8)
  }
  function noise(frequency, volume, duration) {
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const gain = ctx.createGain()
    source.buffer = buffer
    source.loop = true
    filter.type = 'bandpass'
    filter.Q.value = .6
    filter.frequency.value = frequency
    gain.gain.value = volume
    source.connect(filter).connect(gain).connect(master)
    source.start()
    if (duration) {
      const t = ctx.currentTime
      gain.gain.setValueAtTime(.00001,t)
      gain.gain.linearRampToValueAtTime(volume,t+.27)
      gain.gain.exponentialRampToValueAtTime(.0001,t+duration)
      source.stop(t+duration)
    }
    return gain
  }
  function phrase() {
    const t = ctx.currentTime
    const f = score[beat % score.length]
    const dark = !morning && (nocturnal || evening>.5)
    pluck(dark ? f*.5 : f,t)
    wind.gain.setTargetAtTime(.022+.014*Math.sin(beat*1.31)+altitude*.11,t,.83)
    if (!ambience.has(dark)) {
      if (dark && beat%3 === 0) {
        for(let i=0;i<6;i++) note(3790,t+i*.094,.011,.09,3960)
      } else if (!dark && beat%9 === 2) {
        note(1680,t+.2,.026,.32,2560)
        note(2200,t+.5,.018,.27,1570)
      }
    }
    timer = setTimeout(phrase, beat++ % 4 === 1 ? 775 : 1530)
  }
  function update() {
    clearTimeout(timer)
    if (!ctx) return
    if (!active || muted || document.hidden) {
      ctx.suspend().catch(()=>{})
    } else {
      ctx.resume().then(() => {
        if (active && !muted && !document.hidden) {
          clearTimeout(timer)
          phrase()
        }
      }).catch(()=>{})
    }
  }
  button.onclick = () => {
    muted = !muted
    button.setAttribute('aria-pressed',String(!muted))
    button.title = muted ? 'Unmute sound' : 'Mute sound'
    button.setAttribute('aria-label',button.title)
    update()
  }
  return {
    start() {
      if (!window.AudioContext) { button.hidden=true; return }
      if (!ctx) {
        ctx = new AudioContext()
        master = ctx.createGain()
        master.gain.value = .32
        master.connect(ctx.destination)
        buffer = ctx.createBuffer(1,ctx.sampleRate*5,ctx.sampleRate)
        const data = buffer.getChannelData(0)
        for (let i=0;i<data.length;i++) data[i] = Math.random()*2-1
        wind = noise(380,.025)
        noise(2400,.004)
        playNature(ctx,'./ambience/brook.mp3',false)
        playNature(ctx,'./ambience/crickets.mp3',true)
        loadClip(ctx,'./ambience/steps.mp3',clip=>{ stepSounds = clip })
        loadClip(ctx,'./ambience/turbine.mp3',clip=>{
          engineSound = clip
          mixEngine()
        })
      }
      active = true
      beat = 0
      update()
    },
    visibility: update,
    footstep,
    flight(position, value) {
      flightPosition = position
      if (position === null) value = 0
      const changed = value !== altitude
      altitude = value
      if (!ctx) return
      mixEngine()
      if (!changed) return
      mixNature()
      wind.gain.setTargetAtTime(.022+altitude*.11,ctx.currentTime,.25)
    },
    night(value) {
      nocturnal = value
      mixNature()
    },
    morning(value) {
      if (morning===value) return
      morning = value
      mixNature()
    },
    evening(value) {
      if (value===evening) return
      evening = value
      mixNature()
    },
    pull(lit) {
      if (!ctx || muted || !active) return
      const now = ctx.currentTime
      note(1170,now,.12,.036,365)
      note(lit ? 740 : 550,now+.035,.085,.08,210)
    },
    water() {
      if (!ctx || muted || document.hidden) return
      noise(3300,.12,1.85)
      for (let i=0;i<19;i++) note(800+Math.random()*860,ctx.currentTime+i*.077,.033,.14,390)
    },
    chime() {
      if (!ctx || muted) return
      const chord = [392,587.33,784]
      chord.forEach((f,i)=>pluck(f,ctx.currentTime+i*.17))
    },
    rustle() {
      if (!ctx || muted) return
      noise(1450,.13,.6)
      noise(4400,.07,.48)
    },
    stop() {
      active = false
      clearTimeout(timer)
      ambience.clear()
      engineSound = engine = engineGain = stepSounds = null
      stepIndex = 0
      lastStep = -1
      ctx?.close().catch(()=>{})
      ctx = null
    }
  }
}
