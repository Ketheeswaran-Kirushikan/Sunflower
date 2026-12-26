import './meeting.css'
import './reactions.css'
import { ease, mix } from './flight.js'
import { art, breeze, stars } from './scenes.js'
import { pairMarkup, handover } from './handover.js'
import { kittenMarkup, kittenInterlude } from './interlude.js'
import { prompts, dialogue, conversation } from './conversation.js'
import { bedroomMarkup, finalChapter } from './room.js'

const apology = ["I'm sorry for the delay.",'It took me some time to grow this.']

// The reduced motion view keeps the same flowers still, scattered
// around her silhouette. The animated view uses their x positions as lanes.
const blossoms = [
  [16,24],[64,8],[91,68],[35,13],[76,38],[8,67],[54,4],[30,87],
  [20,49],[77,83],[91,31],[50,21],[96,6],[62,95],[68,58],[1,42],
  [14,93],[87,51],[30,68],[8,9],[48,88],[42,55],[81,15],[98,90],
  [59,66],[37,32]
]

export function meetingMarkup(garden,room) {
  return `<section class="meeting" aria-label="The meeting" hidden>
    <div class="terrace" aria-hidden="true">
      <div class="view">${garden}<div class="glints"></div></div>${stars()}
    </div>
    ${bedroomMarkup(room)}
    <div class="traveller journey-boy" aria-hidden="true"><div class="pose">
      ${['gaze','at-rest','carry1','carry2','carry3','carry4'].map(k=>`<img src="${art(k)}" alt="" hidden>`).join('')}
    </div><i class="lead-foot"></i></div>
    <div class="first-look" aria-hidden="true"><img alt="" src="${art('tharshi')}"></div>
    <p class="verse greeting" hidden>There you are…</p>
    <div class="together" aria-hidden="true">${pairMarkup()}
      <img class="play-along" src="${art('play-along')}" alt="">
      <div class="little-friend"><i></i></div><i class="toy-leaf"></i>
      <div class="shower">${blossoms.map(([x,y],i)=>
        `<i style="--x:${x}%;--y:${y}%;--delay:${-((i*173)%400)/100}s;--fall:${3.8+i%5*.55}s;--drift:${i%2 ? -1 : 1}"></i>`).join('')}</div>
    </div>
    <div class="borders" aria-hidden="true">
      <div class="grasses"><i></i><i></i></div>
      <div class="pollinators"><i class="butterfly"></i><i class="butterfly second"></i></div>
      ${breeze(6)}
    </div>
    <div class="verse sorry" hidden><p>${apology[0]}</p><p>${apology[1]}</p></div>
    ${prompts.map(dialogue).join('')}
    <div class="return-path" hidden>
      <button data-action="garden" aria-label="Back to the garden" title="Back to the garden">
        <svg aria-hidden="true" viewBox="0 0 28 28"><path d="M14 24Q16 15 11 9M14 19Q16 12 22 10M13 14Q3 16 4 5Q13 4 13 14M16 16Q14 5 25 6Q25 16 16 16M6 24Q13 21 22 24"/></svg>
      </button>
      <button data-action="home" aria-label="Read again" title="Read again">
        <svg aria-hidden="true" viewBox="0 0 28 28"><path d="M5 11A10 10 0 1 1 6 20M5 5V12L12 11"/></svg>
      </button>
    </div>
    ${kittenMarkup()}
    <p role="status" class="sr meeting-status"></p>
  </section>`
}

function promenade(page, root) {
  const find = s => root.querySelector(s)
  const airport = page.querySelector('.flight-art')
  const terrace = find('.terrace'), view = find('.view'), borders = find('.borders')
  const boy = find('.traveller'), frames = boy.querySelectorAll('img')
  const girl = find('.first-look'), together = find('.together')
  const give = handover(find('.pair'))
  let lastStep
  return (p, {w,h,reduced,format}, step) => {
    root.hidden = !p
    page.classList.toggle('outside',p>0)
    const tall = format === 'tall'
    const walk = ease(p,.006,.126)
    const approach = ease(p,.182,.363)
    const pan = .56*walk + .44*approach
    const push = ease(p,.767,.855)
    const wide = ease(p,.911,.997)
    const cinema = reduced ? 0 : 1
    // Two overlapping paintings meet at a moving, feathered strip of sky.
    airport.hidden = pan === 1
    airport.style.transform = p ? `translateX(${-27*pan*cinema}%)` : ''
    if (!p) { lastStep = 0; return }
    terrace.style.maskPosition = (pan*100)+'% center'
    const tracking = 1-ease(pan,.4,.7)
    const zoom = .12*approach + .16*push - .28*wide
    view.style.transform = `translateX(${tracking*19*cinema}%) scale(${1+zoom*cinema})`
    borders.style.opacity = ease(p,.215,.345)
    borders.style.transform = `scale(${1+zoom*cinema*1.5})`
    const close = Math.min(.389*h,.61*w)
    const reveal = ease(p,.047,.095)
    const invitation = ease(p,.112,.154)
    const height = mix(mix(close,Math.min(.575*h,.82*w),push),Math.min(.30*h,.475*w),wide)
    const foot = h*(.867+.033*push-.061*wide)
    const side = p >= .363
    together.hidden = !side
    boy.hidden = girl.hidden = side
    if (side) {
      together.style.height = height+'px'
      together.style.top = foot+'px'
      give(p,reduced)
      lastStep = 6
      return
    }

    const start = Math.min(h*.328,w*.535)
    const current = mix(mix(start,start*.84,walk),close,approach)
    const x = mix(mix(w*(tall ? .596 : .655),w*(tall ? .268 : .335),walk),w*.5-close*267.5/850+current*.037,approach)
    const y = mix(mix(h*(tall ? .841 : .863),h*.807,walk),foot+current*.02,approach)
    const phase = walk*2+approach*4
    const moving = !reduced && (walk>0 && walk<1 || approach>0 && approach<1)
    const index = moving ? 2 + Math.floor(phase*4+1)%4 : p<.006 || p>.13 && p<.16 ? 0 : 1
    frames.forEach((frame,i)=>{frame.hidden = i!==index})
    const contact = Math.floor(phase*2+.5)
    if (step && lastStep !== undefined && lastStep!==contact) step('tile',.88)
    lastStep = contact
    const lift = moving ? 1.3*Math.sin(phase*2*Math.PI)**2 : 0
    boy.style.height = current+'px'
    boy.style.setProperty('--stride',18*(1-approach)+'%')
    boy.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%, -${100+lift}%)`
    // Let her have the foreground before introducing the first question.
    // The same front view continues into the two-person composition.
    const near = Math.min(.53*h,.88*w)
    const portrait = mix(near,Math.min(.449*h,.765*w),invitation)
    girl.style.opacity = reveal
    girl.style.height = mix(portrait,close*1.032,approach)+'px'
    girl.style.top = mix(h*.905,foot+.012*close,approach)+'px'
    girl.style.left = mix(w*(.62+.052*invitation+.21*(1-reveal)*cinema),w*.5+close*267.5/850,approach)+'px'
  }
}

// The answers, including the optional question in the input itself, live
// only as long as this chapter. No form submission or persistent storage.
export function directMeeting(page,signal,audio,extend) {
  const root = page.querySelector('.meeting')
  const get = selector => root.querySelector(selector)
  const draw = promenade(page,root)
  const choices = new Map()
  const limit = () => prompts.find(item=>!choices.has(item.id))?.stop ?? 1
  const status = get('.meeting-status')
  const say = text => { if (status.textContent!==text) status.textContent = text }
  const cat = kittenInterlude(root,signal,audio,say)
  const groups = prompts.map(({id})=>get('.'+id))
  const respond = conversation(page,root,signal,()=>extend(limit()))
  const greeting = get('.greeting')
  const pair = get('.together')
  const sorry = get('.sorry')
  const bedtime = finalChapter(root,signal,audio)
  const walker = get('.traveller')
  let current, seen, reacting

  // Begin a single step on YES, without moving the document for the reader.
  // Its offset is absorbed by the tracking shot as scrolling resumes.
  walker.addEventListener('animationend',e=>{
    if (e.animationName==='first-step' && root.dataset.scene==='meet') audio.footstep('tile',.88)
  },{signal})

  root.addEventListener('click',event=>{
    const target = event.target.closest('[data-option]')
    if (!target || cat.active || !current || current.inert) return
    const group = target.closest('[data-prompt]')
    const id = group.dataset.prompt
    const n = Number(target.dataset.option)
    if (group!==current) return
    if (id==='notice') {
      // Let a different souvenir lead into a fresh invitation.
      choices.delete('feeling')
      delete root.dataset.feeling
      const question = get('.feeling')
      question.classList.remove('selected')
      delete question.dataset.selection
      question.querySelector('small').hidden = true
      question.querySelector('.missing').hidden = false
      question.querySelector('.comfort').hidden = true
      const bypass = question.querySelector('[data-option="1"]')
      bypass.classList.remove('flown')
      bypass.removeAttribute('aria-label')
      question.querySelectorAll('[data-option]').forEach(button=>button.setAttribute('aria-pressed','false'))
      delete root.dataset.notice
    }
    choices.set(id,n)
    group.querySelectorAll('[data-option]').forEach(b=>b.setAttribute('aria-pressed',b===target))
    // Restart the cue when another response has its own timing.
    group.querySelector('small').hidden = true
    void group.offsetWidth
    group.querySelector('small').hidden = false
    group.classList.add('selected')
    const reply = respond(group,n)
    if (id!=='meet') root.dataset[id] = n
    if (id==='meet' && !seen) {
      seen = true
      group.classList.add('leaving')
      walker.classList.add('first-stride')
      page.focus({preventScroll:true})
    }
    clearTimeout(reacting)
    pair.classList.remove('nod')
    void pair.offsetWidth
    pair.classList.add('nod')
    reacting = setTimeout(()=>pair.classList.remove('nod'),750)
    audio.rustle()
    say(id==='notice' && n===1 ? reply : reply + ' Scroll to continue.')
    extend(limit())
  },{signal})
  signal.addEventListener('abort',()=>clearTimeout(reacting),{once:true})

  function reveal(node,opacity) {
    node.hidden = !opacity
    if (!opacity) return
    node.style.opacity = opacity
    node.style.transform = `translateY(${(1-opacity)*.32}em)`
  }
  function paint(p,size,step,chapter) {
    draw(p,size,step)
    const finalScene = bedtime(chapter,size,step)
    if (p<.132 || p>=.363) walker.classList.remove('first-stride')
    if (!p && !current && root.dataset.scene==='flight') return
    const index = prompts.findIndex(({stop})=> p>stop-.038 && p<stop+.039)
    const next = groups[index]
    if (current!==next) {
      if (current) {
        cat.end()
        if (current.contains(document.activeElement)) page.focus({preventScroll:true})
        current.hidden = true
        current.classList.remove('leaving')
      }
      current = next
      if (current) {
        if (current.classList.contains('reading')) say('The note is open. Scroll to read it.')
        else if (current.dataset.prompt==='feeling' && choices.get('feeling')===0) say('They share a long hug.')
        else say(current.querySelector('.question')?.textContent ?? prompts[index].line)
      }
    }
    if (current) {
      const d = p-prompts[index].stop
      const opacity = ease(d,-.038,-.011)*(1-ease(d,.012,.039))
      reveal(current,opacity)
      current.inert = opacity < .67 || cat.active
    }
    const intro = ease(p,.071,.095)*(1-ease(p,.115,.132))
    reveal(greeting,intro)
    const first = ease(p,.376,.411)*(1-ease(p,.498,.532))
    const second = ease(p,.433,.469)
    reveal(sorry,first)
    sorry.lastElementChild.style.opacity = second
    const scene = !p ? 'flight' : intro ? 'greeting' : next ? prompts[index].id : first ? second>.5 ? 'explain' : 'apology'
      : finalScene || (p>=.869 ? 'received' : p>.79 ? 'offer' : p<.17 ? 'exit' : p>.53 ? 'together' : 'walk')
    if (root.dataset.scene!==scene) {
      root.dataset.scene=scene
      const text = {
        exit:'He steps outside arrivals.',
        greeting:'She stands in front of him, smiling. There you are…',
        walk:'He walks toward her with the sunflower.',
        apology:apology[0], explain:apology[1],
        offer:'He holds out the sunflower. She reaches for the stem.',
        received:'She takes the sunflower. He lets go.',
        departure:'He walks quietly into the distance.',
        sky:'She tips her head toward a few birds in the evening sky.',
        homeward:'She carries the sunflower home.',
        vase:'She settles the stem in a vase beside the window.',
        evening:'The last light fades over Dubai.',
        bedroom:'A pull cord hangs from the ceiling. Press Enter or Space to switch the lamp.'
      }[scene]
      if (text) say(text)
    }
  }
  return {paint,limit, noteStop:prompts.find(item=>item.id==='notice').stop}
}
