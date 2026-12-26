import { art } from './scenes.js'
import './conversation.css'

export const prompts = [
  { id:'meet', stop:.17, line:'May I come a little closer?' },
  { id:'notice', stop:.57, line:'What did you notice first?' },
  { id:'feeling', stop:.66, line:'How many butterflies did you feel?' },
  { id:'note', stop:.75, line:'Want to read my note from the flight?' }
]

const noticed = [
  ['The flower', 'I think it waved before I did.', 'sun'],
  ['Your grin', 'So much for trying to look cool.', 'boy'],
  ['The kitten', 'He promised he’d be subtle.', 'alert']
]
const feelings = [
  ['None', 'Can you look after a few of mine?'],
  ['Just one', 'I think it landed on my sleeve.'],
  ['A whole garden', 'Me too. Let’s take a breath.']
]
const letter = `I'm sorry for everything that happened between us.
I'm sorry if I made you feel that way or hurt you without realising it. That was never what I wanted.

I think this break is something we both need. Maybe it's time to give each other some space and let things settle. Perhaps, for a long time, this might be the last little note you receive from me.

I don't know what the future holds, but I genuinely hope life brings you everything you've ever wished for. I hope you achieve all your dreams, find happiness in the little things, and always have reasons to smile.

Please take care of yourself. Don't forget to look after your health, enjoy your days, and never stop being the person you are.

Be happy, da. ❤️

You deserve all the beautiful things life has to offer. I sincerely hope you get everything you want and more.

And wherever life takes us from here, I'll always be grateful for the memories we shared.

Take care. 🌻`

const option = (i,content) => `<button data-option="${i}" aria-pressed="false">${content}</button>`
const words = line => `<p class="question">${line}</p>`
const artTag = name => `<img alt="" src="${art(name)}">`

function inside({id,line}) {
  switch (id) {
    case 'meet':
      return `<div class="invitation">${words(line)}
        <div class="answers">${option(0,'YES')}
          <button class="not-now" aria-label="No, play with the kitten">NO</button>
        </div>
      </div>`
    case 'notice':
      return `${words(line)}<div class="souvenirs">
        ${noticed.map(([label,,image],i)=>option(i,`<span class="miniature">${artTag(image)}</span>${label}`)).join('')}
      </div>`
    case 'feeling':
      return `${words(line)}
        <div class="flutter">
          <svg class="flight-thread" viewBox="0 0 300 36" preserveAspectRatio="none" aria-hidden="true">
            <path d="M3 28Q150 -13 297 28" />
          </svg>
          <i class="wanderer" aria-hidden="true">${artTag('butterfly')}</i>
          ${feelings.map(([label],i)=>option(i,label)).join('')}
        </div>
        <p class="gesture">Slide the butterfly or tap a word</p>`
    case 'note':
      return `<div class="folded">${words(line)}
          <div class="airmail">
            ${option(0,artTag('airmail')+'Open the note')}
            ${option(1,'Keep it folded')}
          </div>
        </div>
        <div class="unfolded" hidden>
          <article class="stationery" aria-label="A note from the flight">
            <div class="letter-window"><div class="letter-text"></div></div>
          </article>
          <input type="text" hidden aria-label="Your question (optional)" maxlength="120" autocomplete="off"
            spellcheck="false" placeholder="Your question, if you like…">
          <div class="paper-actions">
            <button class="write">Ask me something</button>
            <button class="refold">Fold it up</button>
          </div>
        </div>`
  }
}

export function dialogue(prompt) {
  const {id,line} = prompt
  return `<div class="verse ${id}" data-prompt="${id}" role="group" aria-label="${line}" hidden>
    ${inside(prompt)}
    <small hidden>${id==='meet' ? 'Scroll to walk with him' : 'Scroll to continue'}</small>
  </div>`
}

// Buttons handle taps and keys. Capture only after a horizontal drag starts,
// so an ordinary vertical swipe over the butterfly still scrolls the story.
function guideButterfly(thread, signal) {
  const stops = [...thread.querySelectorAll('button')]
  let drag
  const relative = x => Math.min(1,Math.max(0,(x-drag.left)/drag.width))
  function cancel() {
    drag = undefined
    thread.style.removeProperty('--landing')
    thread.classList.remove('dragging')
  }
  thread.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return
    const {left,width} = thread.getBoundingClientRect()
    drag = {left,width,id:e.pointerId,x:e.clientX,y:e.clientY}
  },{signal})
  thread.addEventListener('pointermove',e=>{
    if (drag?.id!==e.pointerId || !(e.buttons&1)) return
    if (!drag.active) {
      const dx = Math.abs(e.clientX-drag.x)
      if (dx<6 || dx<Math.abs(e.clientY-drag.y)) return
      thread.setPointerCapture(e.pointerId)
      drag.active = true
      thread.classList.add('dragging')
    }
    const t = Math.max(1/6,Math.min(5/6,relative(e.clientX)))
    thread.style.setProperty('--landing',100*t+'%')
  },{signal})
  thread.addEventListener('pointerup',e=>{
    if (drag?.id!==e.pointerId) return
    if (drag.active) stops[Math.min(2,Math.floor(3*relative(e.clientX)))].click()
    cancel()
  },{signal})
  thread.addEventListener('pointercancel',cancel,{signal})
  thread.addEventListener('keydown',e=>{
    if (!['ArrowLeft','ArrowRight'].includes(e.key)) return
    e.preventDefault()
    const next = stops.indexOf(e.target)+(e.key==='ArrowRight'?1:-1)
    const button = stops[Math.max(0, Math.min(2,next))]
    button.focus({preventScroll:true})
    button.click()
  },{signal})
}

export function conversation(page, root, signal, layout) {
  const note = root.querySelector('.note')
  const input = note.querySelector('input')
  const refold = note.querySelector('.refold')
  const write = note.querySelector('.write')
  const body = note.querySelector('.letter-text')
  const showChoices = show => {
    note.querySelector('.folded').hidden = !show
    note.querySelector('.unfolded').hidden = show
    input.hidden = true
    write.textContent = 'Ask me something'
  }
  guideButterfly(root.querySelector('.flutter'),signal)
  refold.addEventListener('click',()=>{
    showChoices(true)
    note.classList.remove('reading')
    layout()
    note.querySelector('[aria-pressed=true]').focus({preventScroll:true})
  },{signal})
  function leaveInput() {
    input.hidden = true
    write.textContent = input.value ? 'Edit my question' : 'Ask me something'
    write.focus({preventScroll:true})
  }
  write.addEventListener('click',()=>{
    if (!input.hidden) return leaveInput()
    input.hidden = false
    write.textContent = 'Done'
    input.focus({preventScroll:true})
  },{signal})
  input.addEventListener('keydown',e=>{
    if (e.key==='Escape' || e.key==='Enter') {
      e.stopPropagation()
      leaveInput()
    }
  },{signal})

  return (group,n) => {
    const id = group.dataset.prompt
    group.dataset.selection = n
    if (id==='meet') return 'Yes.'
    if (id==='note') {
      const text = n===0 ? letter : 'Then it’s yours for another day.'
      note.classList.toggle('reading',n===0)
      body.replaceChildren(...text.split('\n\n').map(paragraph=>{
        const p = document.createElement('p')
        p.textContent = paragraph
        return p
      }))
      refold.textContent = n===0 ? 'Fold it up' : 'See the note'
      showChoices(false)
      page.focus({preventScroll:true})
      return n===0 ? 'The note is open. Scroll to read it.' : text
    }
    const reply = (id==='notice' ? noticed : feelings)[n][1]
    group.querySelector('.question').textContent = reply
    return reply
  }
}
