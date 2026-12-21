// markdown-it plugin: turns the book's multiple-choice tests into one
// <NahvQuiz> component that shows one question at a time.
// It reads the page's own text and the answer key from the part's
// javoblar.md; it changes no wording.
//
// Two layouts are recognised:
//   **1.** Question            1. Question
//   - a) option                   a) option
//   - b) option                   b) option
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const DOCS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

const Q1 = /^\*\*(\d+)\.\*\*\s+(.*)$/
const Q2 = /^(\d+)\.\s+(.*)$/
const O1 = /^\s*[-*]\s+([a-e])\)\s+(.*)$/
const O2 = /^\s{2,}(?:[-*]\s+)?([a-e])\)\s+(.*)$/
const GROUP = /^#{2,4}\s+(\d+-blok\..*)$/
const AR = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g
const arabicOnly = s => {
  const t = s.replace(/[\s\u00a0.,،؛؟!?:;()\[\]«»"'\-–—…/0-9\u0660-\u0669*_←→]/g, '')
  return t.length > 0 && (t.match(AR) || []).length === t.length
}

// one question starting at line i, or null
function question (L, i) {
  const m = L[i].match(Q1) || L[i].match(Q2)
  if (!m) return null
  const opt = L[i].match(Q1) ? O1 : O2
  const q = [m[2]]
  let j = i + 1
  while (j < L.length && L[j].trim() && !opt.test(L[j]) && !Q1.test(L[j]) && !Q2.test(L[j]) && j - i <= 3) q.push(L[j].trim()), j++
  const opts = []
  while (j < L.length && opt.test(L[j])) {
    const o = L[j].match(opt)
    // several options on one line: "a) 3  b) 4  c) 5  d) 6"
    const parts = (o[1] + ') ' + o[2]).split(/\s{2,}(?=[a-e]\)\s)/)
    for (const p of parts) {
      const x = p.match(/^([a-e])\)\s+(.*)$/)
      if (x) opts.push({ k: x[1], t: x[2].trim() })
    }
    j++
  }
  if (opts.length < 2 || opts.some((o, k) => o.k !== 'abcde'[k])) return null
  return { n: +m[1], q: q.join(' '), opts, end: j }
}

// the answer key for this page, by question number
function keyFor (rel) {
  const dir = path.dirname(rel)
  let file, section, sub
  if (rel === 'kirish-testi.md') { file = 'qism-01/javoblar.md'; section = /^## Darajani aniqlash testi/; sub = /^### Javoblar jadvali/ }
  else if (/imtihon\.md$/.test(rel)) { file = path.join(dir, 'javoblar.md'); section = /^## \d+-qism imtihoni/; sub = /^### A bo'limi/ }
  else {
    const m = rel.match(/bob-(\d+)\.md$/)
    if (!m) return null
    file = path.join(dir, 'javoblar.md'); section = new RegExp(`^#{2,3} ${+m[1]}-bob javoblari`); sub = /^#{3,4} Test\b/
  }
  let text
  try { text = fs.readFileSync(path.join(DOCS, file), 'utf8') } catch { return null }
  const L = text.split('\n')
  let i = L.findIndex(l => section.test(l))
  if (i < 0) return null
  let j = i + 1
  const lvl = L[i].match(/^#+/)[0].length
  const ends = l => { const h = l.match(/^(#+)\s/); return h && h[1].length <= lvl }
  while (j < L.length && !ends(L[j]) && !sub.test(L[j])) j++
  if (j >= L.length || !sub.test(L[j])) return null
  const subLvl = L[j].match(/^#+/)[0].length
  const key = {}
  let header = null
  for (j++; j < L.length; j++) {
    const h = L[j].match(/^(#+)\s/)
    if (h && h[1].length <= subLvl) break
    const l = L[j]
    if (/^\|/.test(l)) {
      const cells = l.split('|').map(c => c.trim()).filter((c, k, a) => k > 0 && k < a.length - 1)
      // a wide table: "| Savol | 1 | 2 |..." over "| Javob | d | c |..."
      if (/^Savol$/i.test(cells[0]) && cells.slice(1).every(c => /^\d+$/.test(c))) { header = cells.slice(1).map(Number); continue }
      if (header && /^Javob$/i.test(cells[0])) { header.forEach((n, k) => { if (/^[a-e]$/.test(cells[k + 1])) key[n] = cells[k + 1] }); continue }
      for (let c = 0; c + 1 < cells.length; c += 2) if (/^\d+$/.test(cells[c]) && /^[a-e]$/.test(cells[c + 1])) key[+cells[c]] = cells[c + 1]
    } else {
      // "1 – b; 2 – a" or "1. b" or "1) b"
      for (const m of l.matchAll(/(?:^|[\s;,])(\d+)\s*(?:[–—-]|\.|\))?\s*\*{0,2}([a-e])\*{0,2}(?=\)|[\s;,.]|$)/g)) key[+m[1]] = m[2]
    }
  }
  return Object.keys(key).length ? key : null
}

const b64 = s => Buffer.from(s, 'utf8').toString('base64')

export default function quizPlugin (md) {
  md.core.ruler.after('normalize', 'nahv_quiz', state => {
    if (state.inlineMode) return
    const rel = (state.env && state.env.relativePath) || ''
    if (!rel || /javoblar\.md$/.test(rel)) return
    const L = state.src.split('\n')
    const runs = []
    for (let i = 0; i < L.length; i++) {
      if (!question(L, i)) continue
      // a run: questions, blank lines and "N-blok." headings between them
      const qs = []
      let j = i, group = null, last = i
      // a "N-blok." heading right above the first question belongs to the run
      let start = i
      for (let b = i - 1; b >= 0 && !L[b].trim(); b--) start = b
      if (start > 0 && GROUP.test(L[start - 1])) { group = L[start - 1].match(GROUP)[1]; start-- } else start = i
      while (j < L.length) {
        const q = question(L, j)
        if (q) { qs.push({ ...q, g: group }); j = last = q.end; continue }
        if (!L[j].trim()) { j++; continue }
        const g = L[j].match(GROUP)
        if (g) {
          let k = j + 1
          while (k < L.length && !L[k].trim()) k++
          if (question(L, k)) { group = g[1]; j = k; continue }
        }
        break
      }
      if (qs.length >= 2) runs.push({ start, end: last, qs })
      i = last
    }
    if (!runs.length) return

    // which run gets the answer key: the one under "### Test" in a chapter,
    // under "### A bo'limi" in an exam, every run in the placement test
    const key = keyFor(rel)
    const exam = rel === 'kirish-testi.md' || /imtihon\.md$/.test(rel)
    const heading = idx => { for (let k = idx - 1; k >= 0; k--) if (/^#{2,4} /.test(L[k])) return L[k]; return '' }

    for (let r = runs.length - 1; r >= 0; r--) {
      const run = runs[r]
      const h = heading(run.start)
      const keyed = key && (rel === 'kirish-testi.md' || (exam ? /^### A bo'limi/.test(h) : /^### Test\b/.test(h)))
      const data = {
        mode: keyed ? (exam ? 'exam' : 'practice') : 'free',
        qs: run.qs.map(q => ({
          n: q.n,
          g: q.g,
          q: md.renderInline(q.q, { ...state.env }),
          ar: arabicOnly(q.q),
          a: keyed ? (key[q.n] || null) : null,
          o: q.opts.map(o => ({ k: o.k, h: md.renderInline(o.t, { ...state.env }), ar: arabicOnly(o.t) }))
        }))
      }
      if (keyed && data.qs.some(q => !q.a)) { data.mode = 'free'; data.qs.forEach(q => { q.a = null }) }
      L.splice(run.start, run.end - run.start, '', `<NahvQuiz payload="${b64(JSON.stringify(data))}" />`, '')
    }
    state.src = L.join('\n')
  })
}
