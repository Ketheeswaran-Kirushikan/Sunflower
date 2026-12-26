import { art } from './scenes.js'
import './conversation.css'

export const prompts = [
  { id:'meet', stop:.17, line:'May I come a little closer?' },
  { id:'notice', stop:.57, line:'What did you notice first?' },
  { id:'feeling', stop:.7, line:'Did you miss me ?' }
]

const noticed = [
  ['The flower', 'One sunflower wasn’t enough.', 'sun'],
  ['Your grin', 'So much for trying to look cool.', 'boy'],
  ['The kitten', 'I think he likes you.', 'alert']
]
const comfort = ['Don’t worry. Everything will be all right.',
  'I’ll always be with you, even when I can’t be by your side.']

const letter = `I'm sorry for everything that happened between us.
I'm sorry if I made you feel that way or hurt you without realising it. That was never what I wanted.

I think this break is something we both need. Maybe it's time to give each other some space and let things settle. Perhaps, for a long time, this might be the last little note you receive from me.

I don't know what the future holds, but I genuinely hope life brings you everything you've ever wished for. I hope you achieve all your dreams, find happiness in the little things, and always have reasons to smile.

Please take care of yourself. Don't forget to look after your health, enjoy your days, and never stop being the person you are.

Be happy. ❤️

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
      return `<div class="notice-choices">${words(line)}<div class="souvenirs">
        ${noticed.map(([label,,image],i)=>option(i,`<span class="miniature">${artTag(image)}</span>${label}`)).join('')}
      </div></div>
      <div class="note unfolded" hidden>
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
    case 'feeling':
      return `<div class="missing">${words(line)}
        <div class="answers">
          ${option(0,'Yes')}
          ${option(1,`<span class="no-word">No</span><span class="walk-on">Keep walking</span>
            <span class="wing-flock" aria-hidden="true">${Array.from({length:9},(_,i)=>
              `<i style="--i:${i};--dx:${i%2 ? -1 : 1};--dy:${i%3}"></i>`).join('')}</span>`)}
        </div>
      </div>
      <div class="comfort" hidden>${comfort.map(text=>`<p>${text}</p>`).join('')}</div>`
  }
}

export function dialogue(prompt) {
  const {id,line} = prompt
  return `<div class="verse ${id}" data-prompt="${id}" role="group" aria-label="${line}" hidden>
    ${inside(prompt)}
    <small hidden>${id==='meet' ? 'Scroll to walk with him' : 'Scroll to continue'}</small>
  </div>`
}

export function conversation(page, root, signal, layout) {
  const notice = root.querySelector('.notice')
  const note = notice.querySelector('.note')
  const feeling = root.querySelector('.feeling')
  const detour = feeling.querySelector('[data-option="1"]')
  const input = note.querySelector('input')
  const write = note.querySelector('.write')

  // The butterflies carry the word away. The same target still lets
  // readers continue without choosing a hug, on touch or with a keyboard.
  function butterflies() {
    detour.classList.add('flown')
    detour.setAttribute('aria-label','Keep walking')
  }
  detour.addEventListener('pointerenter',e=>{
    if (e.pointerType==='mouse') butterflies()
  },{signal})

  detour.addEventListener('click',event=>{
    const path = detour.querySelector('.walk-on')
    if (detour.classList.contains('flown') && getComputedStyle(path).visibility==='visible') return
    event.stopPropagation()
    butterflies()
  },{signal})

  function unfold(open) {
    notice.querySelector('.notice-choices').hidden = open
    notice.classList.toggle('reading',open)
    note.hidden = !open
    input.hidden = true
    write.textContent = input.value ? 'Edit my question' : 'Ask me something'
    if (open) {
      note.querySelector('.letter-text').replaceChildren(...letter.split('\n\n').map(paragraph=>{
        const p = document.createElement('p')
        p.textContent = paragraph
        return p
      }))
      page.focus({preventScroll:true})
    }
  }
  note.querySelector('.refold').addEventListener('click',()=>{
    unfold(false)
    layout()
    notice.querySelector('[aria-pressed=true]').focus({preventScroll:true})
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
      e.preventDefault()
      e.stopPropagation()
      leaveInput()
    }
  },{signal})

  return (group,n) => {
    const id = group.dataset.prompt
    group.dataset.selection = n
    if (id==='meet') return 'Yes.'
    if (id==='notice') {
      unfold(n===1)
      const reply = noticed[n][1]
      group.querySelector('.question').textContent = reply
      if (n===1) return 'The note is open. Scroll to read it.'
      return n===2 ? 'The kitten circles her feet and plays with her.' : 'Sunflowers rain down around her.'
    }
    if (n===1) return 'They keep walking.'
    group.querySelector('.missing').hidden = true
    group.querySelector('.comfort').hidden = false
    page.focus({preventScroll:true})
    return 'They share a long hug. '+comfort.join(' ')
  }
}
