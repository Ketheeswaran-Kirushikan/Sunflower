import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'
import { preview } from 'vite'
import { scenes } from '../src/scenes.js'

const server = await preview({ preview: { host: '127.0.0.1', port: 0 } })
const errors = []
const browser = await chromium.launch()
const sizes = [[360,800],[390,844],[768,1024],[1366,768],[1920,1080]]
await mkdir('.checks', {recursive:true})

async function checkLight(page, night) {
  assert.equal(await page.locator('#book.night').count(),Number(night))
  assert.equal(await page.locator('#light .to-day').isVisible(),night)
  assert.equal(await page.locator('#light .to-night').isVisible(),!night)
  assert.equal(await page.locator('#light').getAttribute('aria-label'),night?'Switch to day mode':'Switch to night mode')
}

async function checkDubaiClock() {
  const page = await browser.newPage({timezoneId:'America/Los_Angeles', reducedMotion:'reduce'})
  await page.clock.install({time:new Date('2026-07-10T01:59:00Z')})
  await page.goto(server.resolvedUrls.local[0])
  await page.clock.pauseAt(new Date('2026-07-10T01:59:59Z'))
  await checkLight(page,true)
  await page.clock.fastForward(1000)
  await checkLight(page,false)
  await page.clock.fastForward(12*3600000)
  await checkLight(page,true)
  await page.clock.resume()
  await page.click('#light')
  await checkLight(page,false)
  await page.clock.fastForward(24*3600000)
  await checkLight(page,true)
  await page.close()
  console.log('Passed Dubai sunrise, sunset and automatic return after manual switch')
}

async function checkMeeting(page,shot,width,height,motion,scroll) {
  const read = () => page.evaluate(()=>scrollY)
  const go = p => scroll(1+p*2)
  const until = id => page.waitForSelector('.meeting[data-scene="'+id+'"]')
  const group = id => page.locator('[data-prompt='+id+']')
  const end = async id=>{
    await page.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight))
    await until(id)
    assert.equal(await page.evaluate(()=>scrollY+innerHeight),await page.evaluate(()=>document.documentElement.scrollHeight))
    const targets = group(id).locator('button:visible')
    for (const b of await targets.all()) {
      const rect=await b.boundingBox()
      assert.ok(rect.height>=44 && rect.width>=44 && rect.x>=0 && rect.y>=0 && rect.x+rect.width<=width && rect.y+rect.height<=height,'Tap target '+id+' '+JSON.stringify(rect))
    }
  }
  // Exercise the rendered hit targets. Locator.click can scroll a sticky
  // descendant into view itself, masking a real change in document position.
  const activate = async button=>{
    const rect = await button.boundingBox()
    const x=rect.x+rect.width/2, y=rect.y+rect.height/2
    if (width<=390) await page.touchscreen.tap(x,y)
    else if (width===768) {await button.focus();await page.keyboard.press('Enter')}
    else await page.mouse.click(x,y)
  }
  const answer = async (id,i)=>{
    const button=group(id).locator('[data-option]').nth(i)
    const y=await read()
    await activate(button)
    await page.waitForTimeout(120)
    assert.equal(await button.getAttribute('aria-pressed'),'true',id)
    assert.equal(await read(),y,id+' must keep the scroll position')
  }
  await go(.103)
  await until('greeting')
  assert.ok(!await group('meet').isVisible(),'Show her before the invitation')
  const firstLook = page.locator('.first-look img')
  assert.match(await firstLook.getAttribute('src'),/tharshi\.webp/)
  assert.ok((await firstLook.boundingBox()).height > (await page.locator('.traveller').boundingBox()).height)
  await shot('greeting')
  await end('meet')
  await shot('meet')
  const y = await read()
  const no=page.locator('.not-now')
  const b=await no.boundingBox()
  if (width<=768) await page.touchscreen.tap(b.x+b.width/2,b.y+b.height/2)
  else await page.mouse.move(b.x+b.width/2,b.y+b.height/2)
  await page.waitForSelector('.mischief:visible')
  if (motion) await page.waitForTimeout(3520)
  await shot('mischief')
  if (!motion) await page.click('.skip-cat')
  await page.waitForSelector('.mischief',{state:'hidden'})
  assert.equal(await group('meet').locator('[aria-pressed=true]').count(),0)
  assert.equal(await read(),y)
  await no.focus()
  await page.keyboard.press('Enter')
  await page.waitForSelector('.mischief:visible')
  await page.keyboard.press('Escape')
  assert.equal(await no.isVisible(),true)
  assert.equal(await read(),y)
  await end('meet')
  await answer('meet',0)
  if (motion) {
    await page.waitForTimeout(800)
    for (const p of [.211,.237,.252,.263,.28,.295,.312,.334]) {
      await go(p)
      const visible=await page.locator('.traveller .pose img:visible').evaluate(frame=>
        [frame,frame.parentElement,frame.parentElement.parentElement].every(el=>getComputedStyle(el).opacity==='1'))
      assert.ok(visible,'The boy stays in view at '+p)
    }
  }
  await go(.27)
  await until('walk')
  await shot('approach')
  await go(.415)
  await until('apology')
  assert.equal(await page.locator('.sorry p').last().evaluate(n=>n.style.opacity),'0')
  await go(.48)
  await until('explain')
  await shot('apology')
  await end('notice')
  assert.ok(await page.locator('.waiting-pose').isVisible())
  await shot('notice')
  const firstY=await read()
  const note=page.locator('.notice .note')
  await answer('notice',0)
  assert.ok(await note.isHidden())
  assert.ok(await page.locator('.shower i:visible').count()>=12)
  assert.ok(await page.locator('.laughing-pose').isVisible())
  await shot('sunflowers')
  await answer('notice',2)
  assert.ok(await note.isHidden())
  assert.ok(await page.locator('.shower').isHidden())
  const friend=page.locator('.little-friend')
  assert.ok(await friend.isVisible())
  if (motion) {
    const before=await friend.boundingBox()
    await page.waitForTimeout(900)
    assert.ok((await friend.boundingBox()).x<before.x)
    await shot('kitten')
    await page.waitForTimeout(4550)
  }
  assert.equal(await page.locator('.play-along').evaluate(el=>getComputedStyle(el).opacity),'1')
  await shot('play')
  await end('feeling')
  assert.ok(await friend.isHidden())
  assert.ok(await note.isHidden())
  assert.match(await group('feeling').locator('.question').textContent(),/Did you miss me/)
  await shot('feeling')
  const noHug=group('feeling').locator('[data-option="1"]')
  if (width>768) await noHug.hover()
  else await activate(noHug)
  await page.waitForSelector('.flown .wing-flock')
  if (motion) await page.waitForTimeout(870)
  await shot('butterflies')
  await page.waitForSelector('.walk-on:visible')
  assert.equal(await group('feeling').locator('[aria-pressed=true]').count(),0)
  assert.equal(await noHug.getAttribute('aria-label'),'Keep walking')
  await answer('feeling',1)
  assert.ok(await page.locator('.embrace').isHidden())
  await go(.81)
  await until('offer')
  assert.ok(await note.isHidden())

  await go(.57)
  await until('notice')
  await answer('notice',1)
  assert.ok(await note.isVisible())
  assert.ok(await friend.isHidden())
  const letter=page.locator('.letter-text p')
  assert.equal(await letter.count(),8)
  assert.match(await letter.first().textContent(),/^I'm sorry for everything that happened between us\.\nI'm sorry if/)
  assert.equal(await letter.nth(4).textContent(),'Be happy. ❤️')
  assert.equal(await letter.last().textContent(),'Take care. 🌻')
  await page.waitForTimeout(motion?500:0)
  await shot('letter')
  const start=await read()
  const span=await page.evaluate(()=>document.documentElement.scrollHeight-innerHeight-
    Math.round(2.4*document.querySelector('.flight-ruler').offsetHeight))
  assert.ok(span>0)
  const readTo=async t=>{
    await page.evaluate(y=>scrollTo(0,y),Math.round(start+span*t))
    await page.waitForFunction(y=>scrollY===y,Math.round(start+span*t))
    await page.waitForTimeout(80)
    assert.equal(await page.locator('.meeting').getAttribute('data-scene'),'notice')
  }
  await readTo(.42)
  const mid=await page.locator('.letter-text').evaluate(el=>el.style.transform)
  await readTo(1)
  const lastLine=await letter.last().boundingBox()
  const paper=await page.locator('.letter-window').boundingBox()
  assert.ok(lastLine.y>=paper.y && lastLine.y+lastLine.height<=paper.y+paper.height)
  assert.equal(await page.locator('.notice small').textContent(),'Scroll to continue')
  await shot('sign-off')
  await readTo(.42)
  assert.equal(await page.locator('.letter-text').evaluate(el=>el.style.transform),mid)
  await readTo(0)
  const input=page.locator('.note input')
  if (width!==360) {
    await activate(page.locator('.write'))
    await input.fill('What did you see on the way?')
    await shot('optional')
    await page.keyboard.press('Enter')
    await input.waitFor({state:'hidden'})
  }
  await activate(page.locator('.refold'))
  assert.ok(await note.isHidden())
  assert.ok(Math.abs(await read()-firstY)<=1)
  assert.equal(await group('notice').locator('[aria-pressed=true]').textContent(),'Your grin')
  await answer('notice',1)
  assert.equal(await input.inputValue(),width===360?'':'What did you see on the way?')
  assert.ok(!JSON.stringify(await page.evaluate(()=>history.state)).includes('What did you see'))
  await end('feeling')
  assert.ok(await note.isHidden())
  assert.ok(await noHug.locator('.walk-on').isHidden())
  await answer('feeling',0)
  assert.ok(await page.locator('.embrace').isVisible())
  assert.ok(await page.locator('.missing').isHidden())
  assert.match(await page.locator('.comfort').textContent(),/Everything will be all right.*always be with you/)
  if (motion) await page.waitForTimeout(4050)
  // Check the stem in the painted hand's own coordinates, even mid-sway.
  const held=await page.locator('.pair').evaluate(pair=>{
    const flower=pair.querySelector('.gift .sway image').getScreenCTM()
    const grip=pair.querySelector('.hug-grip').getScreenCTM()
    const stem=new DOMPoint(281,219).matrixTransform(flower)
    const hand=stem.matrixTransform(grip.inverse())
    const bloom=new DOMPoint(325,110).matrixTransform(flower)
    return pair.dataset.holder==='him' && bloom.y<stem.y &&
      Math.hypot(hand.x-414,hand.y-357)<6
  })
  assert.ok(held,'He keeps hold of the sunflower throughout the hug')
  await shot('hug')
  await go(.76)
  assert.ok(await page.locator('.embrace').isHidden())
  const transforms=new Map()
  const frames=[.797,.817,.846,.865,.89,.93,1]
  for(const p of [...frames,...frames.toReversed()]) {
    await go(p)
    const [holder,position,inside]=await page.locator('.pair').evaluate(el=>{
      const gift=el.querySelector('.gift')
      // The clip path hides most of the source image. Measure the painted
      // flower and stem in the coordinate system of its hand instead.
      const matrix=gift.querySelector('image').getScreenCTM()
      const visible=[[232,38],[400,38],[232,298],[400,298]].every(([x,y])=>{
        const point=new DOMPoint(x,y).matrixTransform(matrix)
        return point.x>=0&&point.x<=innerWidth&&point.y>=0&&point.y<=innerHeight
      })
      return [el.dataset.holder,gift.getAttribute('transform'),visible]
    })
    assert.equal(holder,p>=.869?'her':'him')
    assert.ok(inside,'Keep the flower in view at '+p)
    if (transforms.has(p)) assert.equal(position,transforms.get(p))
    else {
      transforms.set(p,position)
      if(p===.865) {
        assert.ok(await page.locator('.receiving-pose').isVisible())
        assert.ok(!await page.locator('.holding-profile').isVisible())
        await shot('handover')
      }
    }
  }
  await go(1)
  await until('received')
  assert.equal(await page.locator('.verse:visible,.return-path:visible').count(),0)
  assert.ok(await page.locator('.turned').isVisible())
  assert.ok(await page.locator('.holding-profile').isVisible())
  await checkBedroom(page,shot,scroll,activate,width,height,motion)
}

async function checkBedroom(page,shot,scroll,activate,width,height,motion) {
  const room = t=>scroll(3+t)
  const pair = page.locator('.pair')
  const cord = page.getByRole('switch',{name:'Bedroom ceiling light'})
  const tip = page.locator('.pull-tip')
  const state = async lit=> {
    assert.equal(await cord.getAttribute('aria-checked'),String(lit))
    assert.equal(await page.locator('.lamp-on').count(),Number(lit))
  }
  const original = await pair.locator('.gift .sway image').elementHandle()
  const phase = name=>page.waitForSelector('.routine[data-phase="'+name+'"]:visible')
  const says = pattern=>page.locator('.flower-voice').textContent().then(text=>assert.match(text,pattern))
  const oldPoses = ['receiving','waiting','skyward','home-step']
  for (const key of oldPoses) assert.equal(await pair.locator('.hers image[href$="/'+key+'.webp"]').count(),0)
  const him = page.locator('.his')
  const start = await him.boundingBox()
  await room(.156)
  assert.ok((await him.boundingBox()).height<start.height*.6)
  assert.ok(!await page.locator('.bedroom').isVisible())
  await shot('leaving')
  await room(.27)
  assert.ok(await pair.locator('.upwards').isVisible())
  await shot('skyward')
  if (motion) {
    await room(.432)
    assert.ok(await pair.locator('.long-step').isVisible())
    await shot('in-profile')
  }
  await room(.497)
  assert.ok(!await pair.locator('.front-pose').isVisible())
  assert.equal(await pair.getAttribute('data-holder'),'her')
  await room(.67)
  assert.ok(await pair.locator('.placing').isVisible())
  await shot('setting-down')
  await room(.84)
  assert.equal(await pair.getAttribute('data-holder'),'vase')
  assert.ok(await cord.isDisabled())
  await room(1)
  await page.waitForTimeout(motion ? 1700 : 80)
  assert.ok(await cord.isEnabled())
  await state(false)
  assert.ok(await original.evaluate(el=>el===document.querySelector('.gift image')))
  assert.ok(!await page.locator('#light').isVisible())
  assert.ok(await tip.isVisible())
  assert.equal(await tip.locator('p').first().textContent(),'A little light, a little magic...')
  assert.equal(await tip.locator('p').last().textContent(),'Pull the hanging cord to turn the room light on or off.')
  const bubble=await tip.boundingBox(), box=await cord.boundingBox()
  assert.ok(box.width>=44 && box.height>=44 && box.x+box.width<=width)
  assert.ok(bubble.y>=0 && bubble.x>=0 && bubble.y+bubble.height<=height)
  const petal = await original.evaluate(el=>new DOMPoint(325,56).matrixTransform(el.getScreenCTM()).y)
  assert.ok(bubble.y+bubble.height<petal,'Keep the tip above the sunflower')
  assert.ok(bubble.y+bubble.height<(await page.locator('.commuter .walk-frame:visible').boundingBox()).y,'Keep her head clear')
  await shot('cord')
  await activate(tip.getByRole('button',{name:'Got it'}))
  assert.ok(!await tip.isVisible())
  await state(false)
  await says(/Good night/)
  await phase('asleep')
  assert.ok(await page.locator('.dreaming').isVisible())
  assert.ok(!await page.locator('.commuter .walk-frame:visible').isVisible())
  await shot('glowing')
  const lighting = () => page.evaluate(()=>{
    const style = name=>getComputedStyle(document.querySelector(name))
    return {
      glow: Number(style('.blue-hour').opacity),
      lamp: style('.shade').filter,
      stem: style('.gift .sway').transform,
      petals: style('.gift .sway').filter,
      sky: Number(style('.glass').opacity)
    }
  })
  const dark = await lighting()
  assert.ok(dark.glow>.95)
  const y = await page.evaluate(()=>scrollY)
  const from = box.y+box.height-29
  const x = box.x+box.width*.5
  const bead = cord.locator('i')
  const rest = await bead.boundingBox()
  if (width<=390) {
    const session = await page.context().newCDPSession(page)
    const touch = (type,y) => session.send('Input.dispatchTouchEvent',{
      type,touchPoints:y ? [{x,y}] : []
    })
    await touch('touchStart',from)
    await touch('touchMove',from+75)
    await page.waitForTimeout(140)
    assert.ok((await bead.boundingBox()).y>rest.y+25)
    await state(false)
    await touch('touchEnd')
    await session.detach()
  } else {
    await page.mouse.move(x,from)
    await page.mouse.down()
    await page.mouse.move(x+20,from+80,{steps:5})
    await page.waitForTimeout(140)
    assert.ok((await bead.boundingBox()).y>rest.y+25)
    await state(false)
    await page.mouse.up()
  }
  await state(true)
  assert.equal(await page.evaluate(()=>scrollY),y)
  await phase('waking')
  await says(/Good morning/)
  assert.ok(await page.locator('.stretch').isVisible())
  await shot('waking')
  await phase('packing')
  await says(/work/)
  assert.ok(await page.locator('.work-bag').isVisible())
  await shot('lit')
  const bright = await lighting()
  assert.ok(bright.glow<.1)
  for (const key of ['lamp','petals','stem','sky']) {
    assert.notEqual(bright[key],dark[key],key+' responds to the cord')
  }
  await phase('office')
  const returnButton = page.locator('.come-home')
  assert.ok(await returnButton.isVisible())
  assert.ok(!await page.locator('.commuter .walk-frame:visible').isVisible())
  await page.waitForTimeout(motion ? 950 : 50)
  await shot('office')
  await room(.959)
  await state(true)
  await room(.88)
  await room(1)
  await state(true)
  assert.ok(!await tip.isVisible())
  await phase('office')
  await activate(returnButton)
  await phase('home')
  await says(/Welcome home/)
  await state(true)
  assert.ok(await page.locator('.commuter .walk-frame:visible').isVisible())
  assert.ok(!await returnButton.isVisible())
  await shot('home')
  for (const key of ['Space','Enter']) {
    await cord.focus()
    await page.keyboard.press(key)
    await state(key==='Enter')
    await phase(key==='Space' ? 'asleep' : 'office')
  }
  await activate(cord)
  await phase('asleep')
  await state(false)
  await says(/Good night/)
  await activate(cord)
  for(const lit of [false,true,false]) {
    await activate(cord)
    await state(lit)
  }
  await room(.32)
  assert.ok(!await page.locator('.bedroom').isVisible())
  assert.equal(await pair.getAttribute('data-holder'),'her')
  await room(0)
  assert.ok(await page.locator('.holding-profile').isVisible())
  assert.ok(await page.locator('#light').isVisible())
  await room(1)
  await state(false)
  assert.ok(!await tip.isVisible())
}

async function checkJourney(page, shot, width, height, motion) {
  await page.waitForSelector('.journey.settled')
  const scroll = percent => page.evaluate(async p => {
    const range = document.querySelector('.flight-ruler').offsetHeight
    const extra = p>2.14 && document.querySelector('.notice.reading')
      ? document.documentElement.scrollHeight-innerHeight-4*range : 0
    const target = Math.round(p * range) + extra
    if (window.scrollY !== target) {
      // The mocked Dubai clock can advance animation frames before the browser
      // commits a scroll. Wait for the real event on the requested offset.
      await new Promise(resolve => {
        function reached() {
          if (window.scrollY !== target) return
          window.removeEventListener('scroll',reached)
          resolve()
        }
        window.addEventListener('scroll',reached)
        window.scrollTo(0,target)
      })
    }
  },percent)
  const pose = () => page.evaluate(() => [...document.querySelectorAll(
    '.journey .airliner,.airport:not([hidden]),.bank-cloud:not([hidden]),.city,.ocean,.airport:not([hidden]) .journey-boy,.airport:not([hidden]) img:not([hidden])'
  )].map(el=>[el.className,el.style.cssText,el.getAttribute('src')]))
  const boy = async name => {
    const hero = page.locator('.'+name+' .pose img:visible')
    assert.equal(await hero.count(),1)
    assert.ok((await hero.getAttribute('src')).endsWith(name==='departure' ? 'at-rest.webp' : 'gaze.webp'))
    const rect = await hero.boundingBox()
    assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x+rect.width <= width && rect.y+rect.height <= height)
    assert.ok(rect.height >= height*.2)
  }
  const jet = page.locator('.airliner')
  assert.equal(await page.evaluate(()=>scrollY),0)
  await page.evaluate(()=>Promise.all(Array.from(document.querySelectorAll('.journey img'),el=>el.decode())))
  await boy('departure')
  assert.equal(await page.locator('.arrival').isVisible(),false)
  const series = await page.locator('.departure picture img').evaluate(el=>el.currentSrc)
  const suffix = width/height <= 2/3 ? '-tall' : width/height <= 4/3 ? '-square' : ''
  assert.ok(series.endsWith('katunayake'+suffix+'.webp'))
  await shot('departures')
  // The same engine runs throughout both scroll directions. The alternating
  // shoe samples are short, isolated sources instead of a loop.
  const steps = () => page.evaluate(()=>window.created.tracks.filter(s=>s.startOffset < 1.6).length)
  await page.waitForFunction(()=>window.created.tracks.some(s=>s.loop && Math.abs(s.buffer.duration-11.5)<.05))
  await scroll(.055)
  const count = await steps()
  assert.ok(count>0,'The boy stepped on the departure tiles')
  await page.waitForTimeout(200)
  assert.equal(await steps(),count,'No extra footfalls at rest')
  await scroll(.001)
  assert.equal(await steps(),count+1,'Reverse scrolling retraces the walk')
  await page.click('#sound')
  await page.waitForFunction(()=>window.created.state==='suspended')
  await scroll(.055)
  assert.equal(await steps(),count+1,'No queued footfalls while muted')
  await page.click('#sound')
  await page.waitForFunction(()=>window.created.state==='running')
  await page.focus('.journey')
  // Regular input must scroll the document without turning the old story.
  await page.mouse.wheel(0,height/3)
  await page.waitForFunction(()=>scrollY>0)
  await page.keyboard.press('End')
  await page.waitForFunction(()=>scrollY+innerHeight>=document.documentElement.scrollHeight-1)
  await page.keyboard.press('Home')
  await page.waitForFunction(()=>scrollY===0)
  if (!motion) {
    await page.emulateMedia({reducedMotion:'no-preference'})
    await page.waitForSelector('#pages:not(.short-flight)')
  }
  const snapshots = new Map()
  let lastX = 0
  const positions = [0,.1,.22,.3,.42,.5,.62,.72,.8,.9,1]
  for (const p of positions) {
    await scroll(p)
    const r = await jet.boundingBox()
    const x = r.x+r.width/2
    assert.ok(x>lastX && r.x>=0 && r.x+r.width<=width && r.y>=0 && r.y+r.height<=height,
      'Plane must move right and stay in view at '+p+' on '+width+'px. Centre '+x+', previously '+lastX)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    lastX=x
    snapshots.set(p, await pose())
    if (p===.5) {
      assert.ok(r.width>width*.4)
      assert.equal(await page.locator('.airport:visible').count(),0)
      assert.ok(await page.locator('.bank-cloud:visible').count()>=2)
      await shot('flight')
      assert.deepEqual(await pose(),snapshots.get(p),'The flight must stop when scrolling stops')
    }
    if (p===.72) await shot('skyline')
  }
  await boy('arrival')
  await shot('arrivals')
  await page.waitForTimeout(160)
  const atExit = await steps()
  await scroll(.924)
  assert.equal(await steps(),atExit+1,'Steps are audible at Dubai arrivals')
  for (const p of positions.toReversed()) {
    await scroll(p)
    assert.deepEqual(await pose(),snapshots.get(p),'Retrace the same pose at '+p)
  }
  if (!motion) {
    await page.emulateMedia({reducedMotion:'reduce'})
    await page.waitForSelector('#pages.short-flight')
  }
  await scroll(1)
  await checkMeeting(page,shot,width,height,motion,scroll)
  await page.waitForFunction(()=>window.created.tracks.some(s=>s.loop && Math.abs(s.buffer.duration-11.5)<.05 && s.ended))
}

async function tour([width,height], i, motion = false) {
  const night = i % 2 !== 0
  const page = await browser.newPage({
    viewport: {width,height}, hasTouch:width<=768,
    reducedMotion: motion ? 'no-preference' : 'reduce',
    timezoneId: 'America/Los_Angeles'
  })
  const screen = motion ? 'motion' : width
  const revealAssets = []
  page.on('request', request=>{
    const path = new URL(request.url()).pathname
    if (/\/art\/(sun|side|girl|tharshi|cover|garden|moon|carry[1-4]|keepsake|at-rest|airliner|katunayake.*|arrivals.*)\.webp$/.test(path)) revealAssets.push(path)
  })
  const beforeYes = async () => {
    assert.equal(await page.locator('.girl,.disc,.garden,.closing').count(),0)
    assert.deepEqual(revealAssets,[], 'Keep all garden artwork unloaded until YES')
  }
  page.on('pageerror', e=>errors.push(e.message))
  page.on('console', msg=>{if(msg.type()==='error') errors.push(msg.text())})
  page.on('response', r=>{if(r.status()>=400) errors.push(r.url())})
  await page.addInitScript(()=>{
    const NativeAudio = window.AudioContext
    window.AudioContext = class extends NativeAudio {
      constructor(...args) { super(...args); window.created = this }
      tracks = []
      createBufferSource() {
        const source = super.createBufferSource()
        const begin = source.start.bind(source)
        source.start = (...args) => {
          source.startOffset = args[1]
          return begin(...args)
        }
        source.onended = () => { source.ended = true }
        this.tracks.push(source)
        return source
      }
    }
  })
  await page.clock.setFixedTime(new Date('2026-07-10T'+ (night?'14:00':'02:00') +':00Z'))
  await page.goto(server.resolvedUrls.local[0])
  await page.evaluate(()=>document.fonts.ready)
  page.setDefaultTimeout(12000)
  const shot = async name=>{
    await page.waitForTimeout(motion?350:100)
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width)
    const bad = await page.evaluate(()=>[...document.querySelectorAll('.actor,.plot,.caption p,.choices,.kitten,#begin,#title,.pickable button,nav,#light,#sound')].filter(el=>{
      const r=el.getBoundingClientRect()
      return r.width && (r.left < -2 || r.top < -2 || r.right>innerWidth+2 || r.bottom>innerHeight+2)
    }).map(el=>el.className||el.id))
    assert.deepEqual(bad,[],screen+' '+name+' cropped elements '+bad)
    await page.screenshot({path:'.checks/'+screen+'-'+name+'.jpg',quality:88})
  }
  const audio = () => page.evaluate(()=>window.created?.state)
  const settled = key => page.waitForSelector('.page.'+key+'.settled')
  const press = key => page.keyboard.press(key)
  const click = query => page.locator(query).click()
  if(motion) await page.waitForTimeout(1800)
  await shot('cover')
  await beforeYes()
  await checkLight(page,night)
  await click('#light')
  await checkLight(page,!night)
  const format = width/height <= .65 ? 'tall' : width/height <= 1.35 ? 'book' : 'wide'
  const painting = await page.locator('.cover-art').evaluate(el=>el.currentSrc)
  assert.ok(painting.endsWith('/art/sakura-'+format+'.webp'))
  assert.equal((await page.innerText('#cover')).replace(/\s+/g,''),'向日葵Heliotrope')
  assert.ok(await page.locator('#title').evaluate(el=>
    getComputedStyle(el).fontFamily.includes('Great Vibes') &&
    [...document.fonts].some(f=>f.family==='Great Vibes' && f.status==='loaded')))
  assert.match(await page.getByRole('button',{name:/Open the letter/}).locator('img').getAttribute('src'),/letter\.webp$/)
  assert.equal(await page.locator('.home,.prev,.next').count(),0)
  assert.equal(await audio(),undefined)
  await click('#sound')
  assert.equal(await audio(),undefined)
  await click('#sound')
  if (i===0) await page.touchscreen.tap(width*.2,height*.8)
  else if (i===2) {
    await page.focus('#begin')
    await press('Enter')
  } else await click('#begin')
  if (motion) {
    assert.equal(await page.locator('.frontispiece').isVisible(),false)
    await press('ArrowRight')
    await page.mouse.wheel(0,400)
  }
  for (let n=0;n<6;n++) {
    const [name,,line] = scenes[n]
    await settled(name)
    await beforeYes()
    assert.equal(await page.textContent('.caption p'),line)
    assert.ok(await page.locator('.caption').evaluate(el=>el.getBoundingClientRect().bottom < innerHeight * .48),
      'Keep narration in the illustration, clear of the characters')
    if (n===0) {
      await checkLight(page,!night)
      await click('#light')
      await checkLight(page,night)
      await page.waitForFunction(()=>window.created.state==='running')
      await click('#sound')
      await page.waitForFunction(()=>window.created.state==='suspended')
      await click('#sound')
      await page.waitForFunction(()=>window.created.state==='running')
    }
    await shot(name)
    if (motion) {
      if (n===1) {
        assert.ok(await page.evaluate(()=>window.created.tracks.some(s=>s.startOffset>=1.6)),'Steps on the path')
      }
      if (n === 0) {
        await page.waitForSelector('.lane')
        assert.equal(await page.locator('.valley .caption').isVisible(),false)
      }
      if (n===4) {
        await page.waitForTimeout(3300)
        await shot('watering')
      }
      // No navigation input after the opening lock. Each scene must play in order.
      continue
    }
    if (n===0 && i===0) {
      await page.locator('.valley').focus()
      await press('Space')
      await page.waitForSelector('#book.paused')
      await page.waitForTimeout(6100)
      assert.equal(await page.textContent('.caption p'),line)
      await click('.thread button[aria-current]')
      await page.waitForSelector('#book:not(.paused)')
    }
    if (n===0) await page.mouse.click(width*.6,height*.35)
    if (n===1) {
      await page.mouse.wheel(0,90)
      await page.mouse.wheel(0,300)
    }
    if (n===2) {
      // Dispatch a real touch swipe on a phone, or drag with the mouse on desktop.
      if(width<=768) {
        const session = await page.context().newCDPSession(page)
        const touch = (type,x) => session.send('Input.dispatchTouchEvent',{
          type,touchPoints:x?[{x:Math.round(x),y:Math.round(height*.43)}]:[]
        })
        await touch('touchStart',width*.8)
        await touch('touchMove',width*.25)
        await touch('touchEnd')
        await session.detach()
      } else {
        await page.mouse.move(width*.8,300)
        await page.mouse.down()
        await page.mouse.move(width*.2,300)
        await page.mouse.up()
      }
    }
    if (n===3) {
      await press('ArrowLeft')
      await settled('tree')
      await press('ArrowRight')
      await settled('dusk')
      await press('ArrowRight')
    }
    if (n===4) {
      await press('ArrowRight')
    }
  }
  if (!motion) await press('ArrowRight')
  await page.waitForSelector('.choices')
  await press('ArrowRight')
  await beforeYes()
  assert.ok(await page.locator('.meadow .budding .bud').count()>0)
  assert.equal(await page.locator('.kitten').count(),0)
  const kitten = page.locator('.playmate')
  assert.equal(await kitten.evaluate(el=>getComputedStyle(el).pointerEvents),'none')
  const pose = await kitten.boundingBox()
  const label = await page.locator('[data-action=wait]').boundingBox()
  const prompt = await page.locator('.caption p').boundingBox()
  assert.ok(pose.y >= prompt.y + prompt.height, 'Keep the question above the kitten')
  assert.ok(pose.x < label.x + label.width && pose.x + pose.width <= width + 1)
  assert.ok(pose.y + pose.height > label.y + .75 * label.height)
  await shot('ask')
  await click('[data-action=wait]')
  assert.equal(await page.locator('.caption p').isVisible(),false)
  assert.equal(await page.locator('[data-action=wait]').isVisible(),true)
  assert.equal(await page.locator('.caption').evaluate(el=>el.inert),true)
  if (motion) {
    await page.waitForTimeout(535)
    assert.equal(await page.locator('[data-action=wait]').isVisible(),true)
    await page.screenshot({path:'.checks/motion-paw.jpg',quality:90})
    await page.waitForTimeout(3050)
    await beforeYes()
    assert.equal(await page.locator('.play-petal').evaluate(el=>getComputedStyle(el).pointerEvents),'none')
    await page.screenshot({path:'.checks/motion-petal.jpg',quality:90})
  }
  await page.waitForSelector('.again')
  await beforeYes()
  assert.match(await page.locator('.resting .body').evaluate(el=>getComputedStyle(el).backgroundImage),/sad\.webp/)
  assert.equal(await page.textContent('.caption p'),"Whenever you're ready.")
  assert.equal(await page.locator('.kitten').evaluate(el=>getComputedStyle(el).pointerEvents),'none')
  await shot('cat')
  await click('.again')
  assert.equal(await page.locator('.kitten,.play-petal').count(),0)
  await beforeYes()
  await click('[data-action=yes]')
  if (motion) {
    assert.equal(await page.locator('.entering .caption').isVisible(),false)
    await page.waitForTimeout(1100)
    assert.ok(await page.locator('.meadow.entering .disc').count()>0)
    await shot('bloom')
  }
  await settled('garden')
  assert.equal(await page.locator('.girl,.back').count(),0)
  assert.ok(!revealAssets.some(path=>/\/(girl|tharshi)\.webp$/.test(path)))
  assert.equal(await page.evaluate(()=>window.created.tracks.filter(s=>s.loop && s.buffer.duration > 16).length),2)
  if(motion) await page.waitForTimeout(760)
  await checkLight(page,night)
  await shot('garden')
  await click('#light')
  await checkLight(page,!night)
  if (!motion) assert.equal(await page.locator('.garden .moon').evaluate(el=>getComputedStyle(el).opacity),night?'0':'1')
  await click('#light')
  await checkLight(page,night)
  const hint = page.locator('.garden .caption p')
  assert.equal(await hint.textContent(), 'Tap or click a sunflower to pick it.')
  await page.evaluate(()=>document.fonts.ready)
  const style = await hint.evaluate(el=>{
    const css = getComputedStyle(el)
    const loaded = [...document.fonts].some(face=>face.family==='Alex Brush' && face.status==='loaded')
    return [css.fontFamily.includes('Alex Brush'),css.fontStyle,css.pointerEvents,getComputedStyle(el.parentElement).opacity,loaded]
  })
  assert.deepEqual(style,[true,'italic','none','1',true])
  const flowers = page.locator('.pickable button')
  assert.equal(await flowers.count(),3)
  const bubble = await page.locator('.garden .caption').boundingBox()
  const target = await flowers.last().boundingBox()
  assert.ok(bubble.x >= 0 && bubble.x + bubble.width <= width, 'Keep the full hint within the painting')
  assert.ok(bubble.y + bubble.height < target.y, 'Keep the hint above the right sunflower')
  assert.ok(target.x + target.width/2 > bubble.x && target.x + target.width/2 < bubble.x + bubble.width)
  const button = flowers.nth(i%3)
  if (i===2) {
    await button.focus()
    await press('Enter')
  } else {
    const rect = await button.boundingBox()
    await page.mouse.click(rect.x+rect.width/2,rect.y+rect.height/2)
  }
  if (motion) await page.waitForFunction(()=>{
    const caption = document.querySelector('.garden.picking .caption')
    return caption && getComputedStyle(caption).opacity==='0'
  })
  await page.waitForSelector('.boy .carrying')
  assert.equal(await button.isVisible(),false)
  assert.equal(await page.locator('.pickable:visible').count(),2)
  assert.match(await page.locator('.carrying').evaluate(el=>getComputedStyle(el).backgroundImage),/carry[1-4]\.webp/)
  await shot('carry')
  if (motion) {
    assert.ok(await page.evaluate(()=>window.created.tracks.filter(s=>s.startOffset>=1.6).length>6),'Steps in the garden')
    const from = await page.locator('.garden .boy').boundingBox()
    await page.waitForSelector('.garden.fading')
    const to = await page.locator('.garden .boy').boundingBox()
    assert.ok(Math.abs(to.x-from.x)>width*.1)
    await page.waitForTimeout(510)
    assert.ok(await page.locator('.garden').evaluate(el=>Number(getComputedStyle(el).opacity)<.8))
  }
  await checkJourney(page,shot,width,height,motion)
  await shot('end')
  await click('[data-action=garden]')
  await settled('garden')
  assert.equal(await page.evaluate(()=>scrollY),0)
  assert.equal(await page.evaluate(()=>document.documentElement.scrollHeight),height)
  await press('Escape')
  await page.waitForFunction(()=>window.created.state==='closed')
  assert.equal(await page.locator('#pages > *').count(),0)
  console.log('Passed',width,height,night?'night':'day',motion?'animated':'reduced motion')
  await page.close()
}

try {
  await checkDubaiClock()
  for (const [i,size] of sizes.entries()) await tour(size,i)
  await tour(sizes[1],1,true)
  assert.deepEqual(errors,[])
} finally {
  await browser.close()
  await server.close()
}
