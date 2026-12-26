import { art } from './scenes.js'
import './interlude.css'

export function kittenMarkup() {
  return `<div class="mischief" hidden>
    <div class="theft" aria-hidden="true"><span></span><i></i></div>
    <div class="paper-chase" aria-hidden="true">
      <div class="caught"><img src="${art('paws-full')}" alt=""><span></span></div>
    </div>
    <button class="skip-cat">Skip</button>
  </div>`
}

export function kittenInterlude(root, signal, audio, say) {
  const no = root.querySelector('.not-now')
  const prompt = root.querySelector('.meet')
  const stage = root.querySelector('.mischief')
  const skip = stage.querySelector('button')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  const book = root.closest('#book')
  let timer, restoreFocus, armed = true

  function end() {
    if (stage.hidden) return
    clearTimeout(timer)
    stage.hidden = true
    prompt.inert = false
    prompt.classList.remove('playing')
    if (restoreFocus || document.activeElement===skip) no.focus({preventScroll:true})
    say('The kitten puts it back. May I come a little closer?')
  }
  function start(event) {
    if (!stage.hidden || prompt.inert || prompt.classList.contains('leaving')) return
    const box = no.getBoundingClientRect()
    const x = box.left+box.width/2
    const y = box.top+box.height/2
    stage.style.setProperty('--word-x',x+'px')
    stage.style.setProperty('--word-y',y+'px')
    stage.querySelectorAll('span').forEach(span=>span.textContent=no.textContent)
    restoreFocus = event.type==='click' && event.detail===0
    armed = false
    stage.hidden = false
    if (restoreFocus) skip.focus({preventScroll:true})
    prompt.classList.add('playing')
    prompt.inert = true
    say('A kitten catches NO and carries it away. Press Escape or Skip to put it back.')
    audio.rustle()
    timer = setTimeout(end,motion.matches ? 3000 : 5650)
  }
  no.addEventListener('pointermove',event=>{
    if (event.pointerType==='mouse' && armed) start(event)
  },{signal})
  // Restoring the word underneath a stationary pointer must not restart it.
  root.addEventListener('pointermove',e=>{
    if (stage.hidden && !no.contains(e.target)) armed=true
  },{signal})
  no.addEventListener('click',start,{signal})
  skip.addEventListener('click',end,{signal})
  book.addEventListener('keydown',event=>{
    if (!stage.hidden && event.key==='Escape') {
      event.stopImmediatePropagation()
      event.preventDefault()
      end()
    }
  },{capture:true,signal})
  signal.addEventListener('abort',()=>clearTimeout(timer),{once:true})
  return {end, get active(){return !stage.hidden}}
}
