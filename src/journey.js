import './journey.css'
import { aircraft, fraction, ease, mix } from './flight.js'
import { meetingMarkup, directMeeting } from './meeting.js'

const file = name => './art/' + name + '.webp'
const portrait = '(max-aspect-ratio: 2/3)'
const tablet = '(max-aspect-ratio: 4/3)'

function painting(name, square = true) {
  return `<picture>
    <source media="${portrait}" srcset="${file(name+'-tall')}">
    ${square ? `<source media="${tablet}" srcset="${file(name+'-square')}">` : ''}
    <img src="${file(name)}" alt="">
  </picture>`
}

// Start at the pick, never during the question or the earlier scenes.
export function prepareFlight() {
  const suffix = matchMedia(portrait).matches ? '-tall' : matchMedia(tablet).matches ? '-square' : ''
  for (const asset of ['katunayake'+suffix,'airliner','at-rest','gaze','high-sky','cirrus','cumulus',
    'creek'+(suffix === '-tall' ? suffix : ''),'arrivals'+suffix,
    'passenger','passenger-step','traveller','traveller-step']) {
    const image = new Image()
    image.src = file(asset)
  }
}

function airport(name, background) {
  return `<div class="airport ${name}">
    ${painting(background)}
    <div class="window-light"></div>
    ${['passenger','traveller'].map(guest => `<div class="guest">
      <img src="${file(guest)}" alt="">
      <img src="${file(guest+'-step')}" alt="" hidden>
    </div>`).join('')}
    <div class="journey-boy">
      <div class="pose">${['at-rest','carry1','carry2','carry3','carry4','gaze'].map(key =>
        `<img src="${file(key)}" alt="">`).join('')}</div>
    </div>
  </div>`
}

// Each bank has its own crossing time, width and depth. The two closest
// banks pass in front of the wings, keeping the cabin visible.
const banks = [
  [.32, .19, .30, .47],
  [.58, .34, .15, .56],
  [.72, .25, .54, .30],
  [.405,.18, .51, .36],
  [.555,.145,.68, .62],
  [.26, .124,.725, .97],
  [.635,.129,.76, .87],
]

export function journeyPage() {
  const page = document.createElement('section')
  page.className = 'page journey'
  page.setAttribute('aria-label', 'From Sri Lanka to Dubai and the meeting')
  page.tabIndex = -1
  page.innerHTML = `
    <p class="sr">He carries the sunflower into departures in Sri Lanka. Scroll down or press Page Down
    to fly across the ocean and see him walk out of Dubai arrivals. Scroll up to retrace the flight.</p>
    <div class="flight-art" aria-hidden="true">
      <img class="ocean" src="${file('high-sky')}" alt="">
      <div class="city">${painting('creek',false)}</div>
      ${airport('departure','katunayake')}
      ${airport('arrival','arrivals')}
      ${banks.map((_,i) => `<img class="bank-cloud" src="${file(i%2 ? 'cirrus' : 'cumulus')}" alt="">`).join('')}
      <img class="airliner" src="${file('airliner')}" alt="">
    </div>
    <p class="flight-hint">Scroll to fly to Dubai</p>
    <div class="flight-ruler" aria-hidden="true"></div>
    ${meetingMarkup(painting('promenade'),painting('bedroom'))}`
  return page
}

// Coordinates are attached to the painted doorways. The three compositions
// are drawn independently, so the door and ground line move between sizes.
const marks = {
  wide:   {from:[.737,.668], to:[.331,.692]},
  square: {from:[.729,.647], to:[.337,.677]},
  tall:   {from:[.677,.644], to:[.321,.647]}
}

function terminal(root, leaving) {
  const boy = root.querySelector('.journey-boy')
  const body = boy.querySelector('.pose')
  const frames = body.children
  const people = root.querySelectorAll('.guest')
  const light = root.querySelector('.window-light')
  let previous = -1
  let previousStep

  return (p, {w,h,format,reduced}, onStep) => {
    const tall = format === 'tall'
    const [door, floor] = marks[format][leaving ? 'from' : 'to']
    const time = leaving ? fraction(p,0,.173) : fraction(p,.846,.984)
    // A short pause to look up at the sign before walking through the doors.
    const walk = leaving
      ? .39 * ease(time,0,.37) + .61 * ease(time,.48,1)
      : ease(time,0,1)
    const pause = leaving && time >= .37 && time <= .48
    const near = leaving ? 1-walk : walk
    const start = leaving ? (tall ? .343 : .31) : (tall ? .596 : .655)
    const height = Math.min(h*.328,w*.535)
    const far = Math.min(h*.122,w*.198)
    const scale = mix(far/height,1,near)
    const x = mix(door,start,near) * w
    const foot = mix(floor, tall ? .841 : .863,near) * h
    const lookingUp = leaving ? pause : time === 1
    const cycles = Math.max(1,Math.round(Math.hypot((start-door)*w,(.85-floor)*h) / ((height+far)*.47)))
    const phase = cycles*walk
    const standing = reduced || time === 0 || time === 1
    const pose = lookingUp ? 5 : standing ? 0 : 1 + (Math.floor(phase*4+1)%4)
    // Contact is halfway between the lifted poses in either direction.
    const step = Math.floor(phase*2+.5)
    if (onStep && previousStep !== undefined && step !== previousStep && !pause &&
        time > 0 && time < 1) onStep('tile', .52 + .48*near)
    previousStep = step
    if (pose !== previous) {
      if (previous >= 0) frames[previous].hidden = true
      else for (const img of frames) img.hidden = true
      frames[pose].hidden = false
      previous = pose
    }
    boy.style.transform = `translate3d(${x}px,${foot}px,0) translate(-50%,-100%) scale(${scale})`
    boy.style.opacity = leaving ? 1-ease(p,.153,.186) : ease(p,.835,.87)
    const lift = standing || pause ? 0 : -1.5 * Math.cos(phase*2*Math.PI)**2
    body.style.transform = `translateY(${lift}%)`

    // Passengers cross far behind him, on the floor of the concourse.
    const pass = reduced ? .48 : leaving ? fraction(p,0,.205) : fraction(p,.79,1)
    people.forEach((person,i) => {
      const offset = (i ? .5-pass : pass-.5) * Math.min(w*.134,h*.23)
      const step = Math.floor(pass*(i ? 13 : 10))%2
      person.children[0].hidden = !!step
      person.children[1].hidden = !step
      const y = floor*h - (i ? .035 : .011)*h
      person.style.transform = `translate3d(${door*w + offset}px,${y}px,0) translate(-50%,-100%)`
    })
    light.style.transform = `translateX(${(pass-.5)*34}%)`
    light.style.opacity = .34 + .46*Math.sin(Math.PI*pass)
  }
}

function illustrator(page) {
  const get = selector => page.querySelector(selector)
  const origin = get('.departure')
  const destination = get('.arrival')
  const depart = terminal(origin,true)
  const arrive = terminal(destination,false)
  const sky = get('.ocean')
  const city = get('.city')
  const clouds = page.querySelectorAll('.bank-cloud')
  const jet = get('.airliner')
  const hint = get('.flight-hint')

  return (p,size,onStep) => {
    const {w,h,reduced,format} = size
    const tall = format === 'tall'
    const motion = reduced ? 0 : 1
    const ascent = ease(p,.155,.344)
    const descent = 1-ease(p,.733,.872)
    const flying = fraction(p,.18,.845)
    const coast = ease(p,.525,.694)

    origin.hidden = ascent === 1
    if (!origin.hidden) {
      depart(p,size,onStep)
      origin.style.maskPosition = 'center ' + (100*(1-ascent)) + '%'
      origin.style.transform = `translateY(${(ascent*18+ascent**3*27)*motion}%) scale(${1+ascent*motion*.35})`
    }
    destination.hidden = descent === 1
    if (!destination.hidden) {
      arrive(p,size,onStep)
      destination.style.maskPosition = 'center ' + (100*(1-descent)) + '%'
      destination.style.transform = `translateY(${(descent*11+descent**3*28)*motion}%) scale(${1+descent*motion*.235})`
    }

    sky.style.transform = `translateX(${(1-2*flying)*motion*5}%) scale(${1+motion*(.12+.12*flying)})`
    city.style.opacity = coast
    city.style.transform = `translateX(${(1-coast)*motion*8}%) scale(${1+motion*ease(p,.6,.862)*.18})`
    const opacity = ease(p,.174,.314)*(1-ease(p,.716,.835))
    clouds.forEach((cloud,i) => {
      const [middle,span,altitude,width] = banks[i]
      const relative = reduced ? (.5-middle)/span : (p-middle)/span
      cloud.hidden = opacity === 0 || Math.abs(relative)>1
      if (cloud.hidden) return
      const breadth = width * Math.max(w,h*1.08)
      const x = w*.5 - relative * (w+breadth)*.5
      const y = (altitude + motion*(ascent-descent)*.215 + relative*.048) * h
      cloud.style.transform = `translate3d(${x}px,${y}px,0) translate(-50%,-50%) scale(${breadth/w})`
      cloud.style.opacity = opacity*(i<3 ? .79 : .96)
    })
    const {x,y,width,pitch} = aircraft(p,tall,reduced)
    jet.style.transform = `translate3d(${x*w}px,${y*h}px,0) translate(-50%,-50%) rotate(${pitch}deg) scale(${Math.min(width,h/w)})`
    hint.style.opacity = 1-ease(p,.002,.036)
  }
}

// No scroll emulation. The page is a native sticky viewport in a tall
// document. Never integrate deltas, even when jumping by several screens.
export function followFlight(page, motion, signal, resume, audio) {
  // A saved pixel offset can belong to an answer that no longer exists.
  // Restore the fraction of the flight instead, without changing scrolling.
  history.scrollRestoration = 'manual'
  const draw = illustrator(page)
  const ruler = page.querySelector('.flight-ruler')
  const pages = page.parentElement
  let range, size, progress = resume
  const meeting = directMeeting(page, signal, audio, extend)
  const note = page.querySelector('.notice')
  const paper = note.querySelector('.letter-window')
  const ink = note.querySelector('.letter-text')
  const hint = note.querySelector('small')
  let extra = 0, read = 0, inkTravel = 0, readingDistance = 0
  const noteStart = () => Math.round(range * (1 + 2 * meeting.noteStop))

  // The ruler never changes as answers open more of the document. Offsets
  // already visited still represent exactly the same point in the story.
  function extend(limit) {
    // The letter gets its own stretch of the same native scroll. Keep the
    // reader's place when the paper reflows, or when it folds up again.
    const old = extra
    if (!note.classList.contains('reading')) extra = inkTravel = readingDistance = 0
    else if (paper.clientHeight) {
      // A page-sized scroll advances one paper window. Leave time to read
      // the sign-off before the characters start moving again.
      inkTravel = Math.max(0,ink.offsetHeight-paper.clientHeight)
      readingDistance = Math.ceil(inkTravel * page.clientHeight / paper.clientHeight)
      extra = readingDistance + Math.round(page.clientHeight*.65)
    }
    pages.style.setProperty('--meeting-range', Math.round(range * 2 * limit) + (limit===1 ? range : 0) + extra + 'px')
    if (old!==extra) {
      read = old ? read / old * extra : 0
      window.scrollTo(0,Math.round(range * progress + read))
    }
    moveLetter(read)
  }

  function moveLetter(offset) {
    read = offset
    const portion = readingDistance ? Math.min(1,read/readingDistance) : 1
    ink.style.transform = `translateY(${-inkTravel*portion}px)`
    note.style.setProperty('--read',portion)
    const cue = portion < 1 ? 'Scroll to read' : 'Scroll to continue'
    if (hint.textContent!==cue) hint.textContent = cue
  }

  function paint() {
    const before = progress
    const offset = Math.min(extra,Math.max(0,window.scrollY-noteStart()))
    if (offset!==read) moveLetter(offset)
    progress = (window.scrollY-offset) / range
    // Avoid footfalls when restoring, resizing or jumping across a scene.
    const distance = Math.abs(progress-before)
    const step = distance>0 && distance<.18 ? audio.footstep : null
    const flight = Math.min(1, progress)
    if (flight < 1 || before <= 1 || !size.drawn) {
      draw(flight,size,step)
      size.drawn = true
    }
    if (progress <= 1) {
      const level = ease(flight,.14,.35)*(1-ease(flight,.715,.885))
      audio.flight(flight,.35 + Math.round(level*65)/100)
    } else if (before <= 1) audio.flight(null)
    const wasHidden = note.hidden
    meeting.paint(fraction(progress,1,3),size,step,fraction(progress,3,4))
    if (wasHidden && !note.hidden && extra) extend(meeting.limit())
  }
  function measure() {
    // Change the shorter route and the measured range together. A media
    // query alone would clamp scrollY before its change event is delivered.
    pages.classList.toggle('short-flight',motion.matches)
    range = Math.max(1,ruler.offsetHeight)
    extend(meeting.limit())
    const format = matchMedia(portrait).matches ? 'tall' : matchMedia(tablet).matches ? 'square' : 'wide'
    size = {w:page.clientWidth,h:page.clientHeight,reduced:motion.matches,format}
    if (Math.abs(window.scrollY-range*progress-read)>1) window.scrollTo(0,range*progress+read)
    paint()
  }
  measure()
  window.addEventListener('scroll',paint,{passive:true,signal})
  window.addEventListener('resize',measure,{signal})
  motion.addEventListener('change',measure,{signal})
  signal.addEventListener('abort',()=>{
    history.scrollRestoration = 'auto'
    pages.classList.remove('short-flight')
    pages.style.removeProperty('--meeting-range')
    audio.flight(null)
  },{once:true})
  window.addEventListener('pagehide',() => {
    history.replaceState({...history.state, flightProgress:Math.min(1,progress)},'')
  },{signal})
}
