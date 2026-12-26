import './story.css'
import './animation.css'
import './light.css'
import { makePage, prepare, scenes, breeze, stars, kitten, dubaiLight, bloom } from './scenes.js'
import { soundscape } from './sound.js'
import { journeyPage, prepareFlight, followFlight } from './journey.js'

const $ = selector => document.querySelector(selector)
const book = $('#book')
const pages = $('#pages')
const controls = $('#controls')
const cover = $('#cover')
const motion = matchMedia('(prefers-reduced-motion: reduce)')
const audio = soundscape($('#sound'))
const light = $('#light')
// Leave a beat after the walk, watering and growth before turning the page.
const readingTime = [6000, 6800, 5400, 5600, 7400, 7900]
const dots = scenes.slice(0,6).map((_,i) => {
  const dot = document.createElement('button')
  dot.addEventListener('click', () => {
    if (index === i && phase === 'reading') togglePlayback()
    else turn(i)
  })
  $('.thread').append(dot)
  return dot
})

cover.querySelector('picture').insertAdjacentHTML('afterend', stars() + breeze(15))
prepare(0)
let index = -1
let phase = 'cover'
let current
let busy = false
let visited = 0
let life = new AbortController()
let paused = false
const timers = new Set()
let lightTimer, nextLightChange

function setNight(night) {
  book.classList.toggle('night',night)
  const label = night ? 'Switch to day mode' : 'Switch to night mode'
  light.setAttribute('aria-label',label)
  light.title = label
  audio.night(night)
}

// A manual choice lasts across page turns until the next Dubai sunrise or sunset.
function followDubai() {
  const { night, nextChange } = dubaiLight()
  if (nextChange !== nextLightChange) setNight(night)
  nextLightChange = nextChange
  clearTimeout(lightTimer)
  lightTimer = setTimeout(followDubai,Math.max(1,nextChange - Date.now()))
}
light.onclick = () => {
  const night = !book.classList.contains('night')
  setNight(night)
  announce(night ? 'Night mode' : 'Day mode')
}
followDubai()
window.addEventListener('pageshow',followDubai)

// Keep the remaining time for each cue when the tab is hidden or playback pauses.
function schedule(fn, delay, reducedDelay = 0) {
  const { signal } = life
  let remaining = motion.matches ? reducedDelay : delay
  let id, start
  function cancel() {
    clearTimeout(id)
    timers.delete(sync)
    signal.removeEventListener('abort',cancel)
  }
  function sync() {
    if (paused || document.hidden) {
      if (id === undefined) return
      clearTimeout(id)
      id = undefined
      remaining = Math.max(0,remaining - (performance.now() - start))
    } else if (id === undefined) {
      start = performance.now()
      id = setTimeout(() => { cancel(); fn() },remaining)
    }
  }
  timers.add(sync)
  signal.addEventListener('abort',cancel,{once:true})
  sync()
}
function syncPlayback() {
  book.classList.toggle('paused', paused || document.hidden)
  timers.forEach(sync => sync())
}
function togglePlayback() {
  if (busy || phase !== 'reading') return
  paused = !paused
  syncPlayback()
  navigation()
  announce(paused ? 'Story paused' : 'Story playing')
}
function announce(text) { $('#announcement').textContent = text }
function navigation() {
  controls.hidden = index < 0 || index >= 6
  dots.forEach((dot,i) => {
    dot.disabled = i > visited
    dot.classList.toggle('past',i < index)
    dot.title = i === index && phase === 'reading'
      ? (paused ? 'Resume story' : 'Pause story')
      : scenes[i][1]
    dot.setAttribute('aria-label', 'Scene ' + (i+1) + ', ' + dot.title)
    if (i === index) dot.setAttribute('aria-current','step')
    else dot.removeAttribute('aria-current')
  })
  $('.thread').style.setProperty('--progress', Math.min(index,5)/5)
}

function question() {
  if (index !== 5) return
  paused = false
  syncPlayback()
  current.querySelector('.kitten')?.remove()
  current.querySelector('.play-petal')?.remove()
  current.classList.remove('resting')
  phase = 'question'
  const area = current.querySelector('.caption')
  area.inert = false
  area.innerHTML = `<p>Would you like to see your miniature?</p>
    <div class="choices">
      <button data-action="yes">YES</button>
      <div class="wait-choice">
        <button data-action="wait">NOT YET</button>
        <i class="playmate" aria-hidden="true"></i>
      </div>
    </div>`
  current.classList.add('asking')
  announce('Would you like to see your miniature?')
  navigation()
}

function waitHere() {
  if (phase !== 'question' || busy) return
  phase = 'resting'
  const area = current.querySelector('.caption')
  const button = area.querySelector('[data-action=wait]')
  const playmate = area.querySelector('.playmate')
  current.focus({preventScroll:true})
  area.inert = true
  current.classList.add('resting')
  announce('The boy sits down sadly and rests his head on his arms. The kitten bats the underline, chases a petal and curls up beside him.')
  if (!motion.matches) {
    const label = button.getBoundingClientRect()
    const petal = document.createElement('i')
    petal.className = 'petal play-petal'
    petal.setAttribute('aria-hidden','true')
    petal.style.setProperty('--origin-x', label.right - 10 + 'px')
    petal.style.setProperty('--origin-y', label.top + label.height * .8 + 'px')
    current.append(petal)
  }
  // Leave the real button in place for both paw strikes. The jump starts
  // at the kitten's rendered position, even when the question wraps.
  schedule(() => {
    const from = playmate.getBoundingClientRect()
    current.style.setProperty('--launch-x', from.left + from.width / 2 + 'px')
    current.style.setProperty('--launch-y', from.top + from.height / 2 + 'px')
    area.replaceChildren()
    current.insertAdjacentHTML('beforeend',kitten())
  }, 2260, 1200)
  schedule(() => {
    phase = 'waiting'
    area.inert = false
    area.innerHTML = `<p>Whenever you're ready.</p><button class="again" data-action="question">Return to the question</button>`
    announce("Whenever you're ready.")
    navigation()
  }, 7380, 1250)
}

function reveal() {
  if (phase !== 'question' || busy) return
  busy = true
  prepare(6)
  bloom(current)
  current.classList.add('entering')
  current.querySelector('.caption').inert = true
  announce('The buds open into a field of sunflowers.')
  audio.chime()
  schedule(() => { busy = false; turn(6) }, 2480)
}

function turn(n, resume = 0) {
  if (busy || n < -1 || n >= scenes.length || (index === n && n !== 5)) return
  life.abort()
  life = new AbortController()
  paused = false
  syncPlayback()
  const old = current
  const reverse = n < index
  const opening = index === -1
  if (old) old.inert = true
  if (index === 7) {
    book.classList.remove('travelling')
    window.scrollTo(0,0)
    const state = {...history.state}
    delete state.flightProgress
    history.replaceState(state,'')
  }
  index = n
  visited = Math.max(visited, n)
  phase = n === -1 ? 'cover' : n < 6 ? 'reading' : scenes[n][0]
  navigation()
  if (n < 0) {
    current = null
    audio.stop()
    cover.hidden = false
    cover.inert = false
    pages.replaceChildren()
    book.focus({preventScroll:true})
    announce('Heliotrope')
    return
  }
  busy = true
  if (opening && n === 0) {
    audio.start()
    cover.inert = true
  }
  prepare(n)
  current = n === 7 ? journeyPage() : makePage(n)
  if (reverse) current.classList.add('reverse')
  if (opening && n === 0) current.classList.add('unroll')
  pages.append(current)
  if (n === 1 || n === 6) {
    // Each lift cycle is a single footfall. CSS also handles pause, shorter
    // mobile walks and reduced motion, so no second animation timer is needed.
    const body = current.querySelector('.boy .body')
    const contact = e => {
      if (e.animationName === 'lift' && !paused && !current.classList.contains('fading')) {
        audio.footstep('path')
      }
    }
    body.addEventListener('animationstart',contact,{signal:life.signal})
    body.addEventListener('animationiteration',contact,{signal:life.signal})
  }
  if (n === 7) {
    cover.hidden = true
    book.classList.add('travelling')
    followFlight(current, motion, life.signal, resume, audio)
    history.replaceState({...history.state, flightProgress:resume},'')
  }
  current.focus({preventScroll:true})
  announce(scenes[n][2])
  if (n === 4 && !motion.matches) schedule(()=>audio.water(),4100)
  if (n < 6) schedule(() => {
    if (phase !== 'reading') return
    if (n === 5) question()
    else turn(n+1)
  }, readingTime[n], n === 5 ? 3600 : readingTime[n])
  schedule(() => {
    cover.hidden = true
    old?.remove()
    current.classList.add('settled')
    busy = false
    if (n < 5) prepare(n+1)
  }, opening || n === 6 ? 1260 : 910)
}

function pick(button) {
  if (busy || phase !== 'garden') return
  busy = true
  prepareFlight()
  const garden = current
  const boy = garden.querySelector('.boy')
  const body = boy.firstElementChild
  const plant = button.closest('.plant')
  const flower = button.getBoundingClientRect()
  const x = flower.left + flower.width / 2
  const h = boy.offsetHeight
  const direction = x > boy.offsetLeft ? 1 : -1
  // Place his outstretched fingers on the stalk, just below the petals.
  const stop = x - direction * h * .35
  const away = direction === 1 ? 20 : 80
  const walkTime = Math.min(3600, Math.max(620, Math.abs(stop - boy.offsetLeft) / h * 940))
  const carryTime = Math.min(4600, Math.max(2450, Math.abs(away * innerWidth / 100 - stop) / h * 1040))
  garden.classList.add('picking')
  garden.querySelector('.garden-plants').inert = true
  garden.focus({preventScroll:true})
  boy.style.setProperty('--stop', stop / innerWidth * 100 + '%')
  boy.style.setProperty('--away', away + '%')
  boy.style.setProperty('--walk-time', walkTime + 'ms')
  boy.style.setProperty('--carry-time', carryTime + 'ms')
  body.style.setProperty('--facing',direction)
  const lift = h * .95 / plant.offsetHeight
  const size = h * .31 / flower.width
  plant.style.setProperty('--lift',lift)
  button.style.setProperty('--size-x',size)
  button.style.setProperty('--size-y',size / lift)
  button.classList.add('chosen')
  announce('Smiling, the boy walks over to your sunflower.')

  schedule(() => {
    boy.classList.add('approaching')
    body.className = 'body joyful'
  }, 300)
  const reach = 300 + walkTime
  schedule(() => {
    body.className = 'body reaching'
    plant.classList.add('lifting')
    audio.rustle()
  }, reach)
  schedule(() => {
    plant.hidden = true
    body.className = 'body holding'
    audio.chime()
    announce('He picks the sunflower by its stem and carries it away.')
  }, reach + 720, 210)
  schedule(() => {
    body.style.setProperty('--facing',-direction)
    body.className = 'body carrying'
    boy.classList.replace('approaching','departing')
  }, reach + 1360, 720)
  const fade = reach + 1360 + carryTime - 960
  schedule(() => garden.classList.add('fading'), fade, 1600)
  schedule(() => {
    busy = false
    turn(7)
  }, fade + 1080, 1650)
}

function step(direction) {
  if (busy || index < 0 || index >= 7) return
  if (direction > 0 && index >= 5) {
    if (phase === 'waiting' || (phase === 'reading' && motion.matches)) question()
    return
  }
  turn(index + direction)
}

// The letter is keyboard accessible, and the whole painting accepts a tap.
cover.addEventListener('click', () => turn(0))
pages.addEventListener('click',e=>{
  if (busy) return
  const button = e.target.closest('button')
  if (!button) {
    if (index < 5 || (index === 5 && phase === 'reading' && motion.matches)) step(1)
    return
  }
  if (button.matches('.disc')) return pick(button)
  const actions = {yes: reveal, wait: waitHere, question, garden: () => turn(6), home: () => turn(-1)}
  actions[button.dataset.action]?.()
})
book.addEventListener('keydown', e=>{
  if (e.altKey || e.ctrlKey || e.metaKey || e.repeat || index < 0) return
  if (e.key === 'Escape') turn(-1)
  if (phase === 'journey') return
  if (e.key === 'ArrowLeft') step(-1)
  if (e.key === 'ArrowRight') step(1)
  if (e.key === ' ' && !e.target.closest('button')) { e.preventDefault(); togglePlayback() }
})

// A single touch or trackpad gesture must never turn two pages.
let origin, ignoreClickUntil = 0
book.addEventListener('pointerdown', e=>{
  // A fresh press is deliberate, even immediately after a swipe.
  ignoreClickUntil = 0
  if (phase === 'journey') return
  origin = e.isPrimary && !e.target.closest('button') ? [e.clientX, e.clientY] : null
})
book.addEventListener('pointercancel', ()=>{ origin = null })
book.addEventListener('pointerup', e=>{
  if (!origin) return
  const dx = e.clientX-origin[0], dy = e.clientY-origin[1]
  origin = null
  if (Math.hypot(dx,dy) > 14) ignoreClickUntil = performance.now()+390
  if (Math.abs(dx)>48 && Math.abs(dx)>Math.abs(dy)*1.35) step(Math.sign(-dx))
})
book.addEventListener('click', e=>{
  if (e.detail && performance.now()<ignoreClickUntil) e.stopPropagation()
},true)
let total = 0, wheeled = false, last = 0, unlock = 0
book.addEventListener('wheel',e=>{
  if (e.ctrlKey || phase === 'journey') return
  const now = performance.now()
  if (now-last > 225) {total=0; wheeled=false}
  last = now
  if (busy || wheeled || now < unlock) {wheeled=true; return}
  total += (Math.abs(e.deltaX)>Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 20 : 1)
  if (Math.abs(total)>=44) {
    wheeled = true
    unlock = now + 900
    step(Math.sign(total))
  }
},{passive:true})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) followDubai()
  syncPlayback()
  audio.visibility()
})
window.addEventListener('pagehide', () => {
  clearTimeout(lightTimer)
  audio.stop()
})

// A restored document needs a user gesture before resuming its sound.
function resumeAudioOnInput() {
  const unlock = () => {
    audio.start()
    book.removeEventListener('pointerdown',unlock)
    book.removeEventListener('keydown',unlock)
  }
  book.addEventListener('pointerdown',unlock,{signal:life.signal})
  book.addEventListener('keydown',unlock,{signal:life.signal})
}
window.addEventListener('pageshow',e=>{
  if (e.persisted && index >= 0) resumeAudioOnInput()
})
// Rebuild the sticky chapter before the browser restores its scroll offset.
if (Number.isFinite(history.state?.flightProgress)) {
  turn(7, history.state.flightProgress)
  resumeAudioOnInput()
}
