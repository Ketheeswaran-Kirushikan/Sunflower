import './cord.css'
import { art } from './scenes.js'

export function lampMarkup() {
  return `<div class="fixture" hidden>
    <img class="shade" src="${art('pendant')}" alt="">
    <button class="cord" type="button" role="switch" aria-label="Bedroom ceiling light"
            aria-checked="false" aria-describedby="pull-description" disabled>
      <span class="silk"><i></i></span>
    </button>
    <aside class="pull-tip" hidden>
      <img class="pull-hand" src="${art('tug')}" alt="">
      <img class="miniature" src="${art('keepsake')}" alt="">
      <p>A little light, a little magic...</p>
      <p id="pull-description">Pull the hanging cord to turn the room light on or off.</p>
      <button type="button">Got it</button>
    </aside>
  </div>`
}

const hintKey = 'heliotrope.pull-tip'
let shown = false

function firstVisit() {
  if (shown) return false
  shown = true
  try {
    if (sessionStorage.getItem(hintKey)) return false
    sessionStorage.setItem(hintKey,'seen')
  } catch {
    // The offline book can still remember the hint until this page closes.
  }
  return true
}

export function cordSwitch(root,signal,audio,routine) {
  const cord = root.querySelector('.cord')
  const tip = root.querySelector('.pull-tip')
  const dismiss = tip.querySelector('button')
  const silk = cord.querySelector('.silk')
  let lit = false, pointer, startY, timer, tug

  function close() {
    clearTimeout(timer)
    if (tip.contains(document.activeElement) && !cord.disabled) cord.focus({preventScroll:true})
    tip.hidden = true
    routine.hintClosed()
  }

  function tapPull() {
    if (matchMedia('(prefers-reduced-motion:reduce)').matches) return
    // A quick tap can start and end between paints. Give it a visible
    // tug as well, with the cord still fixed to the underside of the lamp.
    tug?.cancel()
    tug = silk.animate([{bottom:'29px'},{bottom:'10px'},{bottom:'32px'},{bottom:'29px'}],
      {duration:390,easing:'ease-in-out'})
  }

  function toggle() {
    if (cord.disabled) return
    close()
    lit = !lit
    cord.setAttribute('aria-checked',String(lit))
    root.classList.toggle('lamp-on',lit)
    audio.pull(lit)
    routine.switchLight(lit)
  }

  function release() {
    const id = pointer
    pointer = undefined
    if (id !== undefined && cord.hasPointerCapture(id)) cord.releasePointerCapture(id)
    cord.classList.remove('pulling')
    cord.style.removeProperty('--stretch')
  }

  cord.addEventListener('pointerdown',e=>{
    if (cord.disabled || e.button!==0 || !e.isPrimary || pointer!==undefined) return
    tug?.cancel()
    pointer = e.pointerId
    startY = e.clientY
    cord.setPointerCapture(pointer)
    cord.classList.add('pulling')
  },{signal})
  cord.addEventListener('pointermove',e=>{
    if (e.pointerId!==pointer) return
    const dy = Math.max(0,e.clientY-startY)
    cord.style.setProperty('--stretch', Math.min(65,12+dy*.66)+'px')
  },{signal})
  cord.addEventListener('pointerup',e=>{
    if (e.pointerId!==pointer) return
    const dy = e.clientY-startY
    release()
    if (dy>=-8) {
      if (dy<8) tapPull()
      toggle()
    }
  },{signal})
  for (const event of ['pointercancel','lostpointercapture']) {
    cord.addEventListener(event,e=>{if (e.pointerId===pointer) release()},{signal})
  }
  // Native buttons synthesize a zero-detail click for keyboard and assistive
  // technology. Pointer releases already switched the light, even off target.
  cord.addEventListener('click',e=>{
    if (e.detail!==0) return
    toggle()
    tapPull()
  },{signal})
  dismiss.addEventListener('click',close,{signal})
  tip.addEventListener('focusin',()=>clearTimeout(timer),{signal})
  signal.addEventListener('abort',()=>{tug?.cancel(); release(); close()},{once:true})

  return enabled=>{
    if (enabled===!cord.disabled) return
    cord.disabled = !enabled
    if (!enabled) {
      tug?.cancel()
      release()
      close()
    } else if (firstVisit()) {
      tip.hidden = false
      timer = setTimeout(close,16000)
    }
  }
}
