// 대기실과 게임 화면의 판·버튼을 그때그때 필요한 크기로 그린다 (SVG 글자를 돌려준다)
// 작은 그림을 늘려 쓰면 테두리가 뭉개져서, 같은 모양과 색을 크기에 맞춰 새로 그린다. 그래서 어떤 크기에서도 또렷하다.
// 모서리 모양: round 둥근 모서리, notch 안으로 파인 모서리 (도트 개수로 적은 [x, y])
const CORNERS = {
  round: [[0, 4], [1, 4], [1, 2], [2, 2], [2, 1], [4, 1], [4, 0]],
  small: [[0, 2], [1, 2], [1, 1], [2, 1], [2, 0]],
  notch: [[0, 5], [2, 5], [2, 4], [4, 4], [4, 2], [5, 2], [5, 0]],
}

// 이름 → 모양과 색. line 바깥 선, rim 테두리, light 윗테두리, dark 아랫테두리, fill 바탕, hi·lo 바탕의 윗줄·아랫줄
const GOLD = { line: '#3a1a12', rim: '#eeb766', light: '#ffe9b8', dark: '#b9742f' }
const NAVY = { fill: '#35215e', hi: '#46307a', lo: '#2a184c' }
const LOOKS = {
  badge: { ...GOLD, rim: '#c98f58', light: '#e8bd87', dark: '#8a5730', corner: 'small', rimW: 1, fill: '#70401f', hi: '#8a5530', lo: '#5a3016' },
  'badge-host': { ...GOLD, corner: 'small', rimW: 1, fill: '#b5342c', hi: '#d04f40', lo: '#8f2420' },
  'bot-button': { ...GOLD, corner: 'round', rimW: 1, fill: '#8f5430', hi: '#aa6c42', lo: '#744022' },
  'code-tile': { ...GOLD, corner: 'small', rimW: 1, fill: '#fde8c8', hi: '#fff6e2', lo: '#eccfa2' },
  exit: { ...GOLD, corner: 'notch', rimW: 2, ...NAVY },
  notice: { line: '#1d1038', rim: '#d8cdf2', light: '#ffffff', dark: '#a493cf', corner: 'round', rimW: 1, ...NAVY },
  start: { ...GOLD, corner: 'notch', rimW: 2, fill: '#a92e2c', hi: '#c4443c', lo: '#842020', snow: true },
  throw: { ...GOLD, corner: 'round', rimW: 2, fill: '#d9542b', hi: '#ee7342', lo: '#b23d1c' },
  bar: { ...GOLD, corner: 'round', rimW: 1, ...NAVY },
  dock: { ...GOLD, corner: 'notch', rimW: 2, ...NAVY },
  panel: { line: '#2a1650', rim: '#a77fd6', light: '#f1e8ff', dark: '#7a55ad', corner: 'round', rimW: 2, fill: '#432d6b', hi: '#523a80', lo: '#36235a', snow: true },
}

export const FRAMES = Object.keys(LOOKS)

// 판 안의 작은 그림 (#이 도트). k 도트 크기(배), x 왼쪽에서 떨어진 거리(도트)
const GLYPHS = {
  crown: ['#...#...#', '##.###.##', '#########', '#########', '.#######.'],
  arrow: ['...##......', '..###......', '.##########', '###########', '.##########', '..###......', '...##......'],
  alert: ['..######..', '.########.', '####..####', '####..####', '####..####', '####..####', '##########', '####..####', '.########.', '..######..'],
  x: ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##'],
}
const ICONS = {
  'badge-host': { glyph: 'crown', k: 0.75, x: 5.5, color: '#ffe9b8' },
  exit: { glyph: 'arrow', k: 0.9, x: 9, color: '#fff3db' },
  notice: { glyph: 'alert', k: 1.2, x: 9, color: '#ffe9b8' },
}

const dots = (glyph, k, left, top, color) =>
  `<g fill="${color}">` +
  GLYPHS[glyph]
    .flatMap((row, y) => [...row].map((dot, x) => (dot === '#' ? `<rect x="${left + x * k}" y="${top + y * k}" width="${k}" height="${k}"/>` : '')))
    .join('') +
  '</g>'

// 작은 그림 하나만 (빼기 버튼의 ×). k = 도트 하나의 크기
export function glyphSvg(glyph, k, color = '#fff3db') {
  const rows = GLYPHS[glyph]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${rows[0].length * k}" height="${rows.length * k}" shape-rendering="crispEdges">${dots(glyph, k, 0, 0, color)}</svg>`
}

// 가장자리에서 inset만큼 들어간 판의 테두리 점들. u = 도트 하나의 크기
function outline(w, h, inset, corner, u) {
  const at = CORNERS[corner].map(([x, y]) => [x * u, y * u])
  const left = at.map(([x, y]) => [inset + x, inset + y])
  const right = [...at].reverse().map(([x, y]) => [w - inset - x, inset + y])
  const down = at.map(([x, y]) => [w - inset - x, h - inset - y])
  const back = [...at].reverse().map(([x, y]) => [inset + x, h - inset - y])
  return [...left, ...right, ...down, ...back].map((p) => p.join(',')).join(' ')
}

// 윗변에 쌓인 눈: 끊기지 않는 한 줄. 양쪽 끝이 두툼하고 가운데는 얇다 (숫자는 눈 높이, 도트)
const HEAPS = [2, 3, 4, 4, 5, 5, 5, 4, 4, 3, 3, 4, 4, 3, 3, 2]
function snow(w, u) {
  const step = u * 2
  const n = Math.floor(w / step)
  let out = ''
  for (let i = 0; i < n; i++) {
    const side = Math.min(i, n - 1 - i)
    const heap = HEAPS[side] ?? (Math.floor(side / 5) % 2 ? 2 : 3)
    const width = i === n - 1 ? w - i * step : step
    out += `<rect x="${i * step}" y="${(3 - heap) * u}" width="${width}" height="${heap * u}" fill="#fff"/>`
    out += `<rect x="${i * step}" y="${3 * u}" width="${width}" height="${u}" fill="#cdbdf0"/>`
  }
  return out
}

// u = 도트 하나의 크기. 큰 화면에서는 크게 해서 테두리도 같이 두꺼워지게 한다
export function frameSvg(name, width, height, u = 2) {
  const look = LOOKS[name]
  const w = Math.round(width)
  const h = Math.round(height)
  const poly = (inset, color, extra = '') => `<polygon points="${outline(w, h, inset, look.corner, u)}" fill="${color}"${extra}/>`
  const rim = u * (1 + look.rimW) // 테두리가 끝나는 곳
  const inner = rim + u // 안쪽 선이 끝나는 곳
  const icon = ICONS[name]
  const iconTop = icon && (h - GLYPHS[icon.glyph].length * icon.k * u) / 2
  const clip = `f-${name}-${w}-${h}-${u}`
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" overflow="visible">` +
    `<clipPath id="${clip}"><polygon points="${outline(w, h, u, look.corner, u)}"/></clipPath><clipPath id="${clip}-in"><polygon points="${outline(w, h, inner, look.corner, u)}"/></clipPath>` +
    poly(0, look.line) +
    poly(u, look.rim) +
    `<g clip-path="url(#${clip})"><rect width="${w}" height="${u * 2}" fill="${look.light}"/><rect y="${h - u * 2}" width="${w}" height="${u * 2}" fill="${look.dark}"/></g>` +
    poly(rim, look.line) +
    poly(inner, look.fill) +
    `<g clip-path="url(#${clip}-in)"><rect y="${inner}" width="${w}" height="${u}" fill="${look.hi}"/><rect y="${h - inner - u}" width="${w}" height="${u}" fill="${look.lo}"/></g>` +
    (look.snow ? snow(w, u) : '') +
    (icon ? dots(icon.glyph, icon.k * u, icon.x * u, iconTop, icon.color) : '') +
    '</svg>'
  )
}
