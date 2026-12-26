import { ease, mix } from './flight.js'
import { art } from './scenes.js'

// All drawing coordinates are relative to an 850-unit figure, with the
// origin at the top of the painting. The flower uses the original 411×520
// airport painting. Only the short section of stem inside his fist is new.
const cut = (id, d) => `<clipPath id="${id}"><path d="${d}"/></clipPath>`
const painted = (key,w,h,clip='') => `<image href="${art(key)}" width="${w}" height="${h}"
  ${clip ? 'clip-path="url(#'+clip+')"' : ''}/>`

export function pairMarkup() {
  // Paint the couple behind the stem, then his closed hand over it.
  const hug = (layer,clip) => `<g class="${layer}" transform="translate(-243.45 -41) scale(.9)">
    ${painted('embrace',541,990,clip)}
  </g>`
  return `<svg class="pair" viewBox="-550 0 1100 850" aria-hidden="true">
    <defs>
      ${cut('bloom-cut','M269 38H400V218H302L299 201 276 200 263 186 232 177V154L267 151 261 94 268 78Z M273 237L284 239 274 298H256Z')}
      ${cut('rest-cut','M0 0H262V149H226L252 206 266 210 267 235 255 247 256 369H300V520H0Z')}
      ${cut('grip-cut','M256 216L271 200 282 202 297 201 302 216 295 237 278 238 260 231Z')}
      ${cut('hug-grip-cut','M296 365L378 347Q394 318 414 320L417 332Q443 329 436 373L424 389H378L298 407Z')}
      ${cut('lower-cut','M0 0H278V101L253 151 253 243 205 258 239 353 249 349 258 389 239 438 252 850H0Z')}
      ${cut('shirt-cut','M0 0H310V265H186Q217 295 230 375L272 530H300V850H0Z')}
      ${cut('offer-cut','M188 268Q200 260 240 271L463 265V390H226Q188 353 188 268Z')}
      ${cut('sleeve-cut','M0 242L100 254 124 264 132 291 103 312H0Z')}
      ${cut('fingers-cut','M0 257H17L27 265 27 299 14 306H0Z')}
      ${cut('dress-cut','M0 0H346V850H0V311L103 310 121 275 97 262H0Z')}
      ${cut('profile-body','M0 0H377V850H0V315H171L147 253 147 224H0Z')}
      ${cut('profile-arm','M0 229H146L162 303 144 312H0Z')}
      <radialGradient id="foot-shadow">
        <stop stop-color="#29162a" stop-opacity=".65"/>
        <stop offset="1" stop-color="#422948" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g class="his">
      <ellipse class="floor-print" cy="846" rx="216" ry="34" fill="url(#foot-shadow)"/>
      <g class="small-smile" transform="translate(-144 0)">${painted('smile-away',288,850)}</g>
      <g class="receding" display="none"><g transform="translate(-146 0)">${painted('far-step',292,850)}</g></g>
      <g>
        <g class="carrying-pose" transform="scale(1.7) translate(-186 -7)">${painted('at-rest',411,520,'rest-cut')}</g>
        <g class="bow" transform="translate(-131 0)">${painted('downcast',466,850,'lower-cut')}</g>
      </g>
      <g class="offering-pose" transform="translate(-144 0)">
        <g class="his-arm">${painted('giving',463,850,'offer-cut')}</g>
        ${painted('giving',463,850,'shirt-cut')}
      </g>
      <g class="turned" transform="translate(-145 0)">${painted('beside',290,850)}</g>
    </g>
    <g class="hers">
      <ellipse class="floor-print" cy="846" rx="210" ry="33" fill="url(#foot-shadow)"/>
      <g class="upwards" display="none" transform="translate(-236 0)">${painted('cloud-gaze',432,850)}</g>
      <g class="long-step" display="none" transform="translate(-249 0)">${painted('long-step',456,850)}</g>
      <g class="high-step" display="none" transform="translate(-237 0)">${painted('high-step',390,850)}</g>
      <g class="placing" display="none" transform="translate(-233 0)">
        <g class="placing-arm">${painted('in-hand',377,850,'profile-arm')}</g>
        ${painted('in-hand',377,850,'profile-body')}
      </g>
      <g class="still" display="none" transform="translate(-126 0)">${painted('by-vase',253,850)}</g>
      <g class="backstep" display="none" transform="translate(-234 0)">${painted('stride-a',467,850)}</g>
      <g class="front-pose">
        <g class="waiting-pose" transform="translate(-170 -17)">${painted('tharshi',340,877)}</g>
        <g class="laughing-pose" transform="translate(-145 0)">${painted('bashful',291,850)}</g>
      </g>
      <g class="receiving-pose" transform="translate(-204 0)">
        ${painted('accepting',346,850,'dress-cut')}
        <g class="her-arm">${painted('accepting',346,850,'sleeve-cut')}</g>
      </g>
      <g class="holding-profile" transform="translate(-233 0)">${painted('in-hand',377,850)}</g>
    </g>
    ${hug('embrace')}
    <g class="gift">
      <g class="sway">
        <g transform="scale(1.7) translate(-281 -219)">
          <path d="M285 194Q279 221 276 244" stroke="#646024" stroke-width="10" fill="none"/>
          <path d="M285 194Q279 221 276 244" stroke="#a79e42" stroke-width="5" fill="none"/>
          ${painted('at-rest',411,520,'bloom-cut')}
        </g>
      </g>
      <g class="grip" transform="scale(1.7) translate(-281 -219)">${painted('at-rest',411,520,'grip-cut')}</g>
    </g>
    ${hug('hug-grip','hug-grip-cut')}
    <g class="her-grip">${painted('accepting',346,850,'fingers-cut')}</g>
  </svg>`
}

// Rotate a painted limb and calculate the matching fingertip position.
// The flower is parented to one hand, then to the other at contact.
function reach(arm, pivot, tip, angle, extension=1) {
  const [x,y] = pivot
  const dx = (tip[0]-x)*extension, dy = tip[1]-y
  const a = angle*Math.PI/180
  arm.setAttribute('transform',`translate(${x} ${y}) rotate(${angle}) scale(${extension} 1) translate(${-x} ${-y})`)
  return [x+dx*Math.cos(a)-dy*Math.sin(a), y+dy*Math.cos(a)+dx*Math.sin(a)]
}

export function handover(pair) {
  const get = name => pair.querySelector('.'+name)
  const his = get('his'), hers = get('hers'), gift = get('gift')
  const arm = get('his-arm'), hand = get('her-arm')
  const fingers = get('her-grip')
  const bow = get('bow'), grip = get('grip'), smile = get('small-smile')
  const rest = get('carrying-pose'), offer = get('offering-pose'), turned = get('turned')
  const wait = get('front-pose'), receive = get('receiving-pose'), profile = get('holding-profile')
  return (p, reduced) => {
    const look = ease(p,.416,.449)*(1-ease(p,.51,.536)) + ease(p,.777,.795)*(1-ease(p,.798,.808))
    const extend = ease(p,.801,.854)
    const accept = ease(p,.837,.864)
    const release = ease(p,.869,.906)
    const lift = ease(p,.881,.912)
    const near = ease(p,.776,.847)
    const gap = mix(535,457,near) + 12*ease(p,.921,.976)
    const left = -gap/2
    // Align the fingertips when she turns from the front into profile.
    const holding = p>=.869
    const pivot = holding ? 1-ease(p,.869,.918) : 0
    const right = gap/2 + 29*pivot
    his.setAttribute('transform',`translate(${left} 0)`)
    hers.setAttribute('transform',`translate(${right} ${20*pivot})`)
    // Never superimpose two different heads, even if the reader pauses.
    const offering = p >= .805 && p < .906
    smile.style.display = p >= .906 && p < .932 ? '' : 'none'
    rest.style.display = p < .805 && look < .5 ? '' : 'none'
    bow.style.display = p < .805 && look >= .5 ? '' : 'none'
    offer.style.display = offering ? '' : 'none'
    turned.style.display = p >= .932 ? '' : 'none'
    wait.style.display = p < .839 ? '' : 'none'
    receive.style.display = p >= .839 && p < .869 ? '' : 'none'
    profile.style.display = holding ? '' : 'none'
    const [hx,hy] = reach(arm,[211,317],[416,306],15*(1-extend)+70*release,.51+.49*extend-.19*release)
    // Tuck the back of the sleeve underneath his jacket as his arm lowers.
    arm.setAttribute('transform',`translate(${-33*release} ${12*release}) `+arm.getAttribute('transform'))
    reach(hand,[111,281],[19,281],-65*(1-accept)+10*lift)
    const x = holding ? right-214 : offering ? left-144+hx : left+161.5
    const y = holding ? 286+20*pivot : offering ? hy : 360.4
    const lean = (reduced ? 0 : look*4) - 29*extend - 4*lift
    gift.setAttribute('transform',`translate(${x} ${y}) rotate(${lean})`)
    grip.style.opacity = 1-ease(p,.854,.869)
    fingers.setAttribute('transform',`translate(${right-204} 0) `+hand.getAttribute('transform'))
    fingers.style.opacity = holding ? 0 : ease(p,.853,.864)
    // Track the feet for the two painted shadows, including the wide ending.
    pair.parentElement.style.setProperty('--gap',gap / 11 + '%')
    pair.dataset.holder = holding ? 'her' : 'him'
  }
}
