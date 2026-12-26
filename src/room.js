import './room.css'
import { art, stars } from './scenes.js'
import { ease, fraction, mix } from './flight.js'
import { lampMarkup, cordSwitch } from './cord.js'
import { routineMarkup, dailyRoutine } from './routine.js'

export function bedroomMarkup(painting) {
  return `<div class="sundown" aria-hidden="true" hidden>
    <img class="last-cloud" src="${art('cirrus')}" alt="">
    <svg class="swifts" viewBox="0 0 200 88">
      ${[[0,45,1],[73,26,.76],[120,59,.64],[155,7,.48]].map(([x,y,k])=>
        `<g transform="translate(${x} ${y}) scale(${k})">
          <path d="M0 0Q14 1 22 9Q33 2 48 4Q34 5 27 12L31 16L21 13Q14 5 0 0"/>
        </g>`).join('')}
    </svg>
  </div>
  <div class="bedroom" aria-hidden="true" hidden>
    <div class="interior">
      ${painting}
      <div class="glass">${stars()}<i class="luna"></i></div>
      <img class="sheer" src="${art('sill-drape')}" alt="">
      <div class="blue-hour"></div>
      <div class="moonbeam"></div>
    </div>
  </div>
  <img class="threshold" src="${art('sill-drape')}" alt="" hidden>
  <div class="porcelain" aria-hidden="true" hidden>
    <img src="${art('little-vase')}" alt="">
  </div>
  ${routineMarkup()}
  ${lampMarkup()}`
}

// Marks on each painting. The light and the vase share the same table plane.
const table = {
  wide:   {x:.374, y:.613, height:.55, pause:.558},
  square: {x:.328, y:.563, height:.566, pause:.61},
  tall:   {x:.288, y:.599, height:.525, pause:.702}
}
const place = (node,x,y,angle=0,k=1) =>
  node.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(${k})`)
const show = (node,visible) => node.setAttribute('display',visible ? 'inline' : 'none')

function walkAway(root) {
  const his = root.querySelector('.his')
  const waiting = his.querySelector('.turned')
  const stride = his.querySelector('.receding')
  return (t,w,h,start,s,top,reduced)=>{
    const depth = ease(t,0,.216)
    const phase = fraction(t,0,.216)*9
    const lift = reduced ? 0 : Math.sin(phase*Math.PI)**2
    const size = start*(1-.765*depth)
    const x = mix(-234.5*start/850,-w*.355,depth)
    const floor = h*(.839-.136*depth)-size*lift*.019
    waiting.style.display = lift>.4 ? 'none' : ''
    show(stride,lift>.4)
    stride.setAttribute('transform',`scale(${Math.floor(phase)%2 ? 1 : -1} 1)`)
    place(his,x/s,(floor-top-size)/s,0,size/(850*s))
    his.style.opacity = 1-ease(t,.161,.218)
    return Math.floor(phase)
  }
}

// Each profile frame uses the same 850-unit baseline. Its silhouette and
// grip change slightly when a foot passes underneath the skirt.
function carryHome(root) {
  const get = name=>root.querySelector('.'+name)
  const girl = get('hers'), profile = get('holding-profile')
  const poses = ['upwards','long-step','high-step','placing','still','backstep'].map(get)
  const arm = get('placing-arm'), flower = get('gift')
  return (t,x,baseX,baseY,phase,reduced)=>{
    const look = ease(t,.184,.264)*(1-ease(t,.303,.357))
    const glance = ease(t,.308,.366)*(1-ease(t,.374,.413))
    const lift = reduced ? 0 : Math.sin(phase*Math.PI)**2
    const reach = ease(t,.532,.609)
    const lower = ease(t,.619,.691)
    const free = ease(t,.692,.733)
    const adjust = ease(t,.732,.754)*(1-ease(t,.761,.789))
    const angle = 34*reach*(1-lower)-8*lower-69*free+38*adjust
    const a = angle*Math.PI/180
    arm.setAttribute('transform',`rotate(${angle} 156 281)`)

    const walking = lift>.46 && t<.532
    const pose = t>=.785 ? (lift>.55 ? 5 : 4) : t>=.532 ? 3
      : look>=.5 ? 0 : walking ? (Math.floor(phase)%2 ? 2 : 1) : -1
    profile.style.display = pose===-1 ? '' : 'none'
    poses.forEach((node,i)=>show(node,i===pose))
    const lean = reduced ? 0 : look*2-glance*3-adjust*2
    const bob = lift*12
    place(girl,x,-bob+ease(t,.786,.848)*19,lean)

    // During placement rotate about her elbow. Once submerged, the stem
    // stays at the neck of the vase as she lifts her fingers away.
    const grip = [215,213,216][pose] ?? 214
    const handX = x-grip + 137*(1-Math.cos(a)) + 17*Math.sin(a) - 286*Math.sin(lean*Math.PI/180)
    const handY = 286 - 137*Math.sin(a) - bob - grip*Math.sin(lean*Math.PI/180)
    const settle = reduced ? 0 : Math.sin(fraction(t,.687,.733)*Math.PI*2)*(1-free)*3
    const tilt = mix(-33,-12,reach) + glance*6 + (reduced ? 0 : Math.sin(phase*Math.PI)*2) + settle
    place(flower,t>=.692 ? baseX : handX,t>=.692 ? baseY-177 : handY,tilt)
    flower.parentElement.dataset.holder = t>=.692 ? 'vase' : 'her'
  }
}

export function finalChapter(root,signal,audio) {
  const get = name=>root.querySelector('.'+name)
  const book = root.closest('#book')
  const together = get('together'), sunset = get('sundown'), birds = get('swifts')
  const room = get('bedroom'), interior = get('interior'), door = get('threshold')
  const fixture = get('fixture'), vase = get('porcelain'), actions = get('return-path')
  const view = get('view'), borders = get('borders')
  const leave = walkAway(root), home = carryHome(root)
  const routine = dailyRoutine(root,signal,audio)
  const enable = cordSwitch(root,signal,audio,routine)
  let previous = 0, contact = 0

  function reset() {
    book.classList.remove('in-room')
    root.classList.remove('continuation','inside','placed')
    sunset.hidden = room.hidden = vase.hidden = fixture.hidden = door.hidden = actions.hidden = true
    for (const key of ['upwards','long-step','high-step','placing','still','backstep','receding']) show(get(key),false)
    get('his').style.opacity = ''
    routine.setScene(false)
    enable(false)
    audio.evening(0)
    previous = contact = 0
  }
  signal.addEventListener('abort',reset,{once:true})

  return (t,{w,h,format,reduced},step)=>{
    if (!t) {
      if (previous) reset()
      return
    }
    const mark = table[format]
    const move = reduced ? 0 : 1
    const focus = ease(t,.091,.273)
    const approach = ease(t,.368,.607)
    const enter = ease(t,.392,.56)
    const back = ease(t,.784,.846)
    const night = ease(t,.79,.947)
    const inside = enter>.46
    const start = Math.min(.30*h,.475*w)
    const close = Math.min(.446*h,.804*w)
    const end = Math.min(mark.height*h,1.21*w)
    const height = mix(mix(start,close,focus),end,approach)
    const s = height/850
    const baseY = h*mark.y
    const nudge = ease(t,.74,.763)
    const baseX = w*mark.x + (nudge-1)*s*17
    const foot = mix(h*(.839+.069*focus),baseY+367*s,approach)
    const top = foot-height
    const startX = w*.5+234.5*start/850
    const reachX = baseX+214*s
    const x = mix(mix(mix(startX,w*(format==='tall' ? .754 : .668),focus),reachX,approach),w*mark.pause,back)
    root.classList.add('continuation')
    root.classList.toggle('inside',inside)
    root.classList.toggle('placed',t>=.733)
    book.classList.toggle('in-room',inside)
    together.style.height = height+'px'
    together.style.top = foot+'px'
    const steps = leave(t,w,h,start,s,top,reduced)
    const phase = fraction(t,.363,.532)*6+fraction(t,.789,.84)*2
    home(t,(x-w*.5)/s,(baseX-w*.5)/s,(baseY-top)/s,phase,reduced)
    const next = steps+Math.floor(phase)
    if (step && next!==contact && t!==1) step(inside ? 'tile' : 'path', t<.24 ? 1-.08*steps : .65)
    if (step && previous<.685 && t>=.685) audio.rustle()
    contact = next
    previous = t
    audio.evening(Math.round(ease(t,.264,.913)*50)/50)

    sunset.hidden = enter===1
    sunset.style.opacity = ease(t,0,.23)
    birds.style.transform = `translate(${move*(fraction(t,.107,.412)-.5)*74}vw,${move*(.28-t)*27}vh)`
    const zoom = move*(.19*focus+.104*approach)
    view.style.transform = `scale(${1+zoom}) translateY(${zoom*8}%)`
    borders.style.transform = `scale(${1+1.72*zoom})`
    borders.style.opacity = 1-ease(t,.35,.48)

    // The near curtain passes in front of her while the skyline in the
    // window moves more slowly behind her. Reduced motion uses a dissolve.
    room.hidden = !enter
    door.hidden = reduced || !enter || enter===1
    const edge = enter*134-17
    door.style.left = edge+'%'
    room.style.clipPath = reduced || enter===1 ? '' : `inset(0 ${Math.max(0,100-edge)}% 0 0)`
    room.style.opacity = reduced ? enter : 1
    interior.style.transform = `translateX(${-move*11*(1-enter)}%) scale(${1+move*.14*(1-enter)})`
    vase.hidden = enter<.69
    vase.style.opacity = ease(enter,.69,1)
    vase.style.height = 144*s+'px'
    vase.style.left = baseX+'px'
    vase.style.top = baseY+'px'
    root.style.setProperty('--night',night)
    root.style.setProperty('--pool',s*620+'px')
    root.style.setProperty('--table-x',baseX+'px')
    root.style.setProperty('--table-y',baseY+'px')
    root.style.setProperty('--bloom-x',baseX+45*s+'px')
    root.style.setProperty('--bloom-y',baseY-361*s+'px')
    fixture.hidden = enter<.36
    fixture.style.opacity = ease(enter,.36,.96)
    actions.hidden = t<.985
    const ready = t>=.937
    enable(ready)
    routine.setScene(ready,{w,h,format,reduced,height,x,foot:foot+19*s})
    return t<.187 ? 'departure' : t<.365 ? 'sky' : t<.56 ? 'homeward'
      : t<.791 ? 'vase' : t<.937 ? 'evening' : 'bedroom'
  }
}
