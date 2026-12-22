// markdown-it plugin for the teacher's check:
//   docs/tekshiruv.md  the list becomes one <NahvReview> form
//   chapters           a small number at every open point, linked to its question;
//                      points that need no teacher leave the box at the top
// The points come from docs/tekshiruv.md, the questions from review-data.mjs.
import { POINTS, DEFAULT_ANSWERS, LIST_VERSION } from './review-data.mjs'

const b64 = s => Buffer.from(s, 'utf8').toString('base64')
const pageLink = rel => '/' + rel.replace(/(index)?\.md$/, '')

// "### 11. 36-bob: Nakira inna ismi {#tk-11}" and the lines under it
export function readList (text) {
  const out = []
  let cur = null
  for (const l of text.split('\n')) {
    const h = l.match(/^### (\d+)\. (.*?)\s*\{#tk-\d+\}\s*$/)
    if (h) {
      const c = h[2].match(/^(\d+-bob): (.*)$/)
      out.push(cur = { n: +h[1], ch: c ? c[1] : '', title: c ? c[2] : h[2], src: '' })
      continue
    }
    if (/^## /.test(l)) { cur = null; continue }
    const s = cur && l.match(/^- \*\*Manbalar:\*\* (.*)$/)
    if (s && s[1].trim() !== '—') cur.src = s[1].trim()
  }
  return out
}

export function buildPayload (text, render) {
  const items = readList(text).map(x => {
    const p = POINTS[x.n]
    if (!p) throw new Error(`review-data.mjs: №${x.n} yo'q`)
    if (p.t === 'x') return { n: x.n, t: 'x', ch: x.ch, h: render(x.title), why: render(p.why) }
    return {
      n: x.n,
      t: p.t,
      ch: x.ch,
      h: render(x.title),
      q: render(p.q),
      now: render(p.now),
      src: x.src ? render(x.src) : '',
      o: (p.o || DEFAULT_ANSWERS).map(k => ({ k, h: render(k) })),
      to: pageLink(p.at[0]) + '#joy-' + x.n
    }
  })
  return { v: LIST_VERSION, items }
}

// the small number at the end of an open point's line
export function markLines (src, rel) {
  const L = src.split('\n')
  for (const [n, p] of Object.entries(POINTS)) {
    if (!p.at || p.at[0] !== rel) continue
    const i = L.findIndex(l => l.includes(p.at[1]))
    if (i < 0) throw new Error(`review-data.mjs: №${n} joyi topilmadi (${rel})`)
    if (L[i].includes('<span class="tekshir">')) {
      // already marked in the text: only give it an address
      L[i] = L[i].replace('<span class="tekshir">', `<span class="tekshir" id="joy-${n}">`)
      continue
    }
    const mark = ` <span class="tk-mark" id="joy-${n}">[№${n}](/tekshiruv#tk-${n})</span>`
    L[i] = /^\s*\|.*\|\s*$/.test(L[i]) ? L[i].replace(/\s*\|\s*$/, mark + ' |') : L[i].replace(/\s*$/, mark)
  }
  // the box at the top of a chapter
  const a = L.findIndex(l => /^::: warning O'qituvchi tekshiradigan joylar/.test(l))
  if (a >= 0) {
    let b = a
    while (b < L.length && L[b].trim() !== ':::') b++
    const num = l => { const m = l.match(/\/tekshiruv#tk-(\d+)\)/); return m && +m[1] }
    const box = L.slice(a, b + 1).filter(l => !num(l) || POINTS[num(l)].t !== 'x')
    const left = box.filter(num).length
    box[0] = box[0].replace(/\(\d+\)/, `(${left})`)
    L.splice(a, b + 1 - a, ...(left ? box : []))
  }
  return L.join('\n')
}

export default function reviewPlugin (md) {
  md.core.ruler.after('normalize', 'nahv_review', state => {
    if (state.inlineMode) return
    const rel = (state.env && state.env.relativePath) || ''
    if (rel === 'tekshiruv.md') {
      const h1 = state.src.match(/^# .*$/m)
      const data = buildPayload(state.src, s => md.renderInline(s, { ...state.env }))
      state.src = `${h1 ? h1[0] : ''}\n\n<NahvReview payload="${b64(JSON.stringify(data))}" />\n`
    } else if (rel) state.src = markLines(state.src, rel)
  })
}
