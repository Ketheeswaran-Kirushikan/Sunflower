// All tracks use the same fraction of the document's scroll range. Each pose
// gives the centre of the aircraft and its width as fractions of the frame.
export function fraction(p, start, end) {
  return Math.max(0, Math.min(1, (p - start) / (end - start)))
}

export function ease(p, start, end) {
  const t = fraction(p, start, end)
  return t * t * (3 - 2 * t)
}

export const mix = (from, to, t) => from + (to - from) * t

// Cubic Hermite interpolation with shared tangents at the waypoints.
// A change in direction has a horizontal tangent and never overshoots.
function track(rows) {
  const times = rows.map(([t]) => t)
  const columns = rows[0].slice(1).map((_, i) => {
    const values = rows.map(row => row[i+1])
    const slopes = values.slice(1).map((v, k) => (v - values[k]) / (times[k+1] - times[k]))
    const tangent = values.map((_, k) => {
      const a = slopes[k-1], b = slopes[k]
      return a*b > 0 ? 2*a*b / (a+b) : 0
    })
    return {values, tangent}
  })
  return p => {
    let i = 0
    while (i < times.length-2 && p > times[i+1]) i++
    const t = fraction(p, times[i], times[i+1])
    const span = times[i+1] - times[i]
    return columns.map(({values, tangent}) =>
      mix(values[i],values[i+1], t*t*(3-2*t)) +
      span*t*(1-t) * ((1-t)*tangent[i] - t*tangent[i+1]))
  }
}

// Progress, x, y, width, pitch. The portrait paintings have different
// sightlines above the rooftops, and a shorter sweep across the sky.
const landscape = track([
  [0,    .114, .434, .135, -2],
  [.14,  .15,  .415, .142, -4],
  [.20,  .182, .387, .162,-10],
  [.28,  .242, .34,  .245,-13],
  [.39,  .376, .374, .388, -5],
  [.51,  .497, .451, .462, -2],
  [.635, .596, .382, .372, -4],
  [.74,  .663, .304, .263,  2],
  [.84,  .715, .298, .147,  4],
  [1,    .758, .343, .105,  0]
])
const portrait = track([
  [0,    .34,  .243, .274, -3],
  [.14,  .363, .214, .295, -5],
  [.21,  .377, .203, .346,-12],
  [.29,  .398, .284, .483,-10],
  [.405, .439, .383, .665, -5],
  [.51,  .50,  .445, .761, -2],
  [.64,  .575, .389, .637, -4],
  [.74,  .664, .282, .479,  3],
  [.84,  .743, .242, .299,  4],
  [1,    .84,  .328, .205,  1]
])

export function aircraft(p, tall, reduced) {
  const [x, y, width, pitch] = (tall ? portrait : landscape)(p)
  if (reduced) return {x, y, width:Math.min(width,tall ? .48 : .26), pitch:0}
  return {x, y, width, pitch}
}
