import './routine.css'
import { art } from './scenes.js'
import { ease, mix } from './flight.js'

// The handle sits just inside her fingers on each painted walking frame.
// Values are relative to the centre and top of an 850-unit figure.
/** @type {Array<[string,number,number]>} */
const walk = [
  ['by-vase',0,505], ['stride-a',143,480],
  ['passing',16,499], ['stride-b',-114,480]
]
const wishes = [
  'Have a lovely day at work, da!',
  'I hope work gives you a reason to smile today.',
  'Good luck at work, da. You’ve got this!'
]
export function routineMarkup() {
  return `<div class="routine" hidden>
    <div class="commuter" aria-hidden="true">
      ${walk.map(([name])=>`<img class="walk-frame" src="${art(name)}" alt="" hidden>`).join('')}
      <img class="work-bag" src="${art('work-tote')}" alt="" hidden>
    </div>
    <div class="bedding" aria-hidden="true" hidden>
      <img class="dreaming" src="${art('dreaming')}" alt="" hidden>
      <img class="stretch" src="${art('rise')}" alt="" hidden>
    </div>
    <p class="flower-voice" role="status" aria-live="polite" aria-atomic="true"></p>
    <button class="come-home" type="button" hidden>
      <img src="${art('at-office')}" alt="She’s at her desk in Dubai.">
      <span>Come home</span>
    </button>
  </div>`
}

// One clock for both directions. No queued timeouts or delayed actions can
// take over after a second pull. A walk starts wherever the last one stopped.
// Position 0 is the vase, 1 the side of the bed and 2 the doorway offscreen.
export function dailyRoutine(root,signal,audio) {
  const view = root.querySelector('.routine')
  const get = name=>view.querySelector('.'+name)
  const girl = get('commuter'), frames = girl.querySelectorAll('.walk-frame')
  const bag = get('work-bag'), bed = get('bedding')
  const sleeping = get('dreaming'), stretch = get('stretch')
  const greeting = get('flower-voice'), comeHome = get('come-home')
  const cord = root.querySelector('.cord'), hint = root.querySelector('.pull-tip')
  let active = false, lit = false, size, phase, elapsed = 0, duration, next
  let position = 0, from = 0, to = 0, steps = 0, contact = 0, day = -1
  let lastTime, frame

  function schedule() {
    if (!active || document.hidden || frame || !next) return
    frame = requestAnimationFrame(tick)
  }
  function pause() {
    cancelAnimationFrame(frame)
    frame = lastTime = undefined
  }
  function tick(now) {
    frame = undefined
    if (lastTime!==undefined) elapsed += now-lastTime
    lastTime = now
    if (elapsed>=duration) {
      position = to
      start(next)
    } else {
      if (steps) paint()
      schedule()
    }
  }

  function start(name) {
    pause()
    phase = name
    elapsed = contact = 0
    from = to = position
    next = undefined
    duration = steps = 0
    let words = ''
    const after = (ms,target)=>{
      duration = ms
      next = target
    }
    const travel = (destination,ms,count,target)=>{
      to = destination
      steps = Math.max(1,Math.round(count*Math.abs(to-from)))
      after(size.reduced ? 125 : Math.max(220,ms*Math.abs(to-from)),target)
    }
    switch (name) {
      case 'admiring': break
      case 'night':
        words = 'Good night, da.'
        after(size.reduced ? 650 : 1100,'bedtime')
        break
      case 'bedtime':
        words = 'Good night, da.'
        travel(1,1360,4,'tucking-in')
        break
      case 'tucking-in':
        words = 'Good night, da.'
        after(size.reduced ? 240 : 650,'asleep')
        break
      case 'asleep':
        words = 'Good night, da.'
        break
      case 'waking':
        words = 'Good morning, da!'
        after(size.reduced ? 700 : 1450,'to-window')
        break
      case 'to-window':
        words = 'Good morning, da!'
        travel(0,1400,4,'packing')
        break
      case 'morning':
        words = 'Good morning, da!'
        after(size.reduced ? 1100 : 2100,'packing')
        break
      case 'packing':
        words = wishes[day%wishes.length]
        audio.rustle()
        after(size.reduced ? 560 : 1060,'to-work')
        break
      case 'to-work':
        words = wishes[day%wishes.length]
        travel(2,1190,3,'office')
        break
      case 'office':
        words = wishes[day%wishes.length]
        break
      case 'returning':
        words = 'Welcome home, da.'
        travel(0,925,3,'home')
        break
      case 'home':
        words = 'Welcome home, da.'
        if (!lit) after(size.reduced ? 700 : 740,'night')
        break
    }
    view.dataset.phase = phase
    if (greeting.textContent!==words) greeting.textContent = words
    comeHome.hidden = phase!=='office'
    const workday = lit && name!=='returning' && name!=='home'
    root.classList.toggle('morning',workday)
    audio.morning(workday)
    paint()
    schedule()
  }

  function paint() {
    const {w,h,x,height,foot,format,reduced} = size
    const atBed = ['asleep','waking','tucking-in'].includes(phase)
    girl.hidden = atBed || phase==='office'
    bed.hidden = !atBed
    sleeping.hidden = phase!=='asleep'
    stretch.hidden = !atBed || !sleeping.hidden
    if (girl.hidden) return

    // At a doorway the figure passes completely outside the viewport.
    // The bedroom path recedes a little toward the pillow on the right.
    const t = duration ? Math.min(1,elapsed/duration) : 0
    const towardBed = phase==='bedtime' || phase==='to-window'
    const path = reduced ? 0 : .68*t+.32*ease(t,0,1)
    position = mix(from,to,path)
    const stride = reduced ? 0 : path*steps
    const pose = steps && !reduced ? Math.floor(stride*2)%4 : 0
    if (contact!==Math.floor(stride)) {
      contact = Math.floor(stride)
      audio.footstep('tile',.62)
    }
    const depth = towardBed || phase==='night' ? position : 0
    const tall = format==='tall'
    const bedX = w*(tall ? .813 : .745)
    const cx = position<1 ? mix(x,bedX,position) : mix(bedX,w+height*.43,position-1)
    const k = height*(1-.22*depth)
    const y = mix(foot,h*(tall ? .783 : .752),depth)-k*.015*Math.sin(Math.PI*stride)**2
    girl.style.height = k+'px'
    girl.style.left = cx+'px'
    girl.style.top = y+'px'
    girl.style.setProperty('--facing',steps && to>from ? -1 : 1)
    frames.forEach((img,i)=>{img.hidden = i!==pose})
    bag.hidden = !['packing','to-work','returning'].includes(phase)
    if (!bag.hidden) {
      const [,handX,handY] = walk[pose]
      bag.style.left = handX*k/850+'px'
      bag.style.top = handY*k/850+'px'
      bag.style.rotate = 6*Math.sin(stride*Math.PI)+'deg'
    }
  }

  function switchLight(value) {
    lit = value
    if (value) {
      day++
      if (phase==='asleep' || phase==='tucking-in') start('waking')
      else if (phase==='returning' && position>1) start('to-work')
      else start(position>0 ? 'to-window' : 'morning')
    } else if (['office','to-work','returning'].includes(phase)) {
      start('returning')
    } else if (phase==='waking') start('tucking-in')
    else start('night')
  }

  comeHome.addEventListener('click',()=>{
    if (phase!=='office') return
    cord.focus({preventScroll:true})
    start('returning')
  },{signal})
  document.addEventListener('visibilitychange',()=>{
    if (document.hidden) pause()
    else schedule()
  },{signal})
  signal.addEventListener('abort',()=>{pause(); audio.morning(false)},{once:true})

  function hintClosed() {
    if (active && phase==='admiring') start('night')
  }
  function setScene(enabled,layout) {
    if (layout) size = layout
    if (enabled===active) {
      if (active) paint()
      return
    }
    active = enabled
    view.hidden = !active
    root.classList.toggle('daily',active)
    if (!active) {
      pause()
      audio.morning(false)
    } else if (!phase || phase==='admiring') {
      start(hint.hidden ? 'night' : 'admiring')
    } else {
      audio.morning(root.classList.contains('morning'))
      paint()
      schedule()
    }
  }
  return {switchLight,setScene,hintClosed}
}
