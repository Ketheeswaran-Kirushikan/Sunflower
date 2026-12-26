export const scenes = [
  ['valley', 'The request', 'That day, you asked me for a sunflower.'],
  ['lane', 'Empty hands', 'I did not have one to give you.'],
  ['tree', 'The decision', 'I did not want to borrow one.'],
  ['dusk', 'The memory', 'But I remembered.'],
  ['earth', 'Planting', 'So I grabbed my best gardening tool…'],
  ['meadow', 'Growth', 'My laptop.\nI grew you a website.'],
  ['garden', 'The garden', 'Tap or click a sunflower to pick it.'],
  ['journey', 'From Sri Lanka to Dubai', 'He carries the sunflower to departures in Sri Lanka. Scroll to fly to Dubai.']
]

const descriptions = [
  'A boy pauses on a winding path through the valley.',
  'He walks down a country lane past hydrangeas, looking down at his empty hands.',
  'The boy sits thinking among the roots of an old tree above the valley.',
  'He lifts his gaze to the first stars over the hills.',
  'He digs a hole, plants a seed, pats down the soil and waters it.',
  'Green shoots grow tall on the hillside. Their leaves unfold while the buds remain closed.',
  'A smiling boy waits among the sunflowers with the kitten asleep beside him.',
  'A sunflower travels from Sri Lanka to Dubai.'
]

const dubaiTime = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Dubai', hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit'
})
export function dubaiLight(date = new Date()) {
  const [h,m,s] = dubaiTime.format(date).split(':').map(Number)
  // After sunset the next change is at six the following morning.
  const boundary = h < 6 ? 6 : h < 18 ? 18 : 30
  const secondsLeft = (boundary - h) * 3600 - m * 60 - s
  return {
    night: h < 6 || h >= 18,
    nextChange: date.getTime() - date.getMilliseconds() + secondsLeft * 1000
  }
}

const repeat = (count, fn) => Array.from({length: count}, (_, i) => fn(i)).join('')
export const art = name => './art/' + name + '.webp'
const figure = (who, pose) => `<div class="actor ${who}"><div class="body ${pose}"></div></div>`
const caption = line => `<div class="caption"><p>${line}</p></div>`

export function breeze(count) {
  return `<div class="weather" aria-hidden="true">${repeat(count, i =>
    `<i class="petal" style="left:${(i * 43 + 3) % 100}%;animation-delay:-${i * 4.6}s;animation-duration:${14 + (i%5) * 2}s"></i>`)}</div>`
}
const lights = (type, count) => `<div class="${type}" aria-hidden="true">${repeat(count, i =>
  `<i style="left:${(23+i*37.63)%100}%;top:${(i*17.41+6)%100}%;--i:${i%7};animation-delay:-${i*1.67}s"></i>`)}</div>`

export const stars = () => lights('stars',38)

function planting() {
  return `<div class="plot">
    <div class="soil"></div>
    <div class="gardener"></div>
    <div class="grain"></div>
    <div class="drops">${repeat(13, i => `<i style="--d:${i * 42}ms;--x:${4 + (i*7)%13}%"></i>`)}</div>
  </div>`
}

export function kitten(asleep = false) {
  return `<div aria-hidden="true" class="kitten ${asleep ? 'asleep' : 'arrive'}">
    <div class="fur"><i></i></div></div>`
}

// Flower height is the distance from the root to the disc, in viewport units.
// The meadow contains only stalks and closed buds until the reader chooses YES.
function plant(x, height, left, delay, base, kind = 'budding', pick = '', hint = '') {
  const flower = left ? 'side' : 'sun'
  return `<div class="plant ${kind} ${pick ? 'pickable' : ''}"
      style="--x:${x}%;--h:${height}dvh;--delay:${delay}s;--base:${base}%;--wind:${(x % 9) * -.43}s">
    <div class="stalk" data-flower="${flower}">
      ${repeat(4,i=>`<i class="leaf leaf${i}" style="--n:${i}"></i>`)}
      <i class="bud"></i>
      ${pick ? `<button class="disc" aria-label="Pick the ${pick} sunflower"><img src="${art(flower)}" alt=""></button>` : ''}
    </div>
    ${hint ? caption(hint) : ''}
  </div>`
}

export function bloom(meadow) {
  for (const stalk of meadow.querySelectorAll('.stalk')) {
    const head = document.createElement('span')
    head.className = 'disc'
    const image = new Image()
    image.alt = ''
    image.src = art(stalk.dataset.flower)
    head.append(image)
    stalk.append(head)
  }
}

function growing() {
  const bank = repeat(25,i => {
    const x = i * 4.25
    if (x > 36 && x < 62) return ''
    return plant(x, 10 + (i * 7) % 11, i % 3 === 1, 1 + i%5*.27, 28 + i%4)
  })
  const near = [[6,40],[16,31],[23,46],[32,24],[66,32],[75,43],[84,26],[94,50]]
  return `<div class="bank">${bank}</div><div class="field">${near.map(([x,h],i)=>
    plant(x,h,x>50,.44+i%3*.47,12+(i*3)%8)).join('')}</div>`
}

function garden(hint) {
  return `<div class="garden-plants">
    ${plant(4,44,false,0,12,'budding')}
    ${plant(18,25,false,0,18,'bloom','left')}
    ${plant(29,16,false,0,19,'young')}
    ${plant(70,23,true,0,18,'bloom','middle')}
    ${plant(86,28,false,0,18,'bloom','right',hint)}
    ${plant(96,20,true,0,19,'budding')}
  </div>
  ${figure('boy','standing')}${kitten(true)}
  <div class="pollinators"><i class="butterfly"></i><i class="butterfly second"></i><i class="bee"></i><i class="bee second"></i></div>
  ${lights('flies',17)}`
}

function cast(n) {
  switch(n) {
    case 0: return figure('boy','standing')
    case 1: return figure('boy','walking')
    case 2: return figure('boy','seated')
    case 3: return figure('boy','sky')
    case 4: return planting()
    case 5: return growing() + figure('boy','watching')
    case 6: return garden(scenes[n][2])
  }
}

export function makePage(n) {
  const [name, title, line] = scenes[n]
  const page = document.createElement('section')
  page.className = 'page ' + name
  page.setAttribute('aria-label', title)
  page.tabIndex = -1
  page.innerHTML = `
    <div class="world">
      <div class="panorama" aria-hidden="true">
        <img class="land" src="${art(name)}" alt="">
        ${n === 6 ? `<img class="land moon" src="${art('moon')}" alt="">` : ''}
        <div class="mist"></div>
      </div>
      ${stars()}
      <div class="players" ${n === 6 ? '' : 'aria-hidden="true"'}>${cast(n)}</div>
      <div class="grasses" aria-hidden="true"><i></i><i></i></div>
    </div>
    ${breeze(n === 3 ? 0 : n === 5 ? 14 : 7)}
    <p class="sr">${descriptions[n]}</p>
    ${n === 6 ? '' : caption(line)}`
  return page
}

const warmed = new Set()
export function prepare(i) {
  const extras = [
    ['boy','grass'], ['step1','step2','step3','step4'], ['lower','sit'], ['look'],
    ['dig','sow','pat','water'],
    ['leaf','bud','look','lower','sad','stem','stem2','alert','rest','paw1','paw2','paw3','bat','raise','crouch','jump','curl'],
    ['moon','sun','side','grasp','curl','boy','joy1','joy2','joy3','joy4','carry1','carry2','carry3','carry4']
  ]
  if (!extras[i]) return
  const names = [scenes[i][0], ...extras[i]]
  for (const name of names) {
    if (warmed.has(name)) continue
    const image = new Image()
    image.src = art(name)
    warmed.add(name)
  }
}
