// markdown-it plugin: wraps Arabic runs in <span class="ar" dir="rtl" lang="ar">
// and colours the case words (raf', nasb, jarr, jazm, mabniy) like the printed book.
const AR = '[\\u0600-\\u06FF\\u0750-\\u077F\\u08A0-\\u08FF\\uFB50-\\uFDFF\\uFE70-\\uFEFF]'
const arRe = new RegExp(AR)
const arRun = new RegExp(
  AR + "(?:[\\s\\u00a0\\u060c\\u061b\\u061f.\\-\\u2013\\u2014\\u2026()\\[\\]0-9\\u0660-\\u0669!:/]*" + AR + ")*(?:\\s*[\\u061f\\u060c\\u061b])?",
  'g'
)
const CASES = [
  ['raf', "(?:raf'|marfu')"],
  ['nasb', '(?:nasb|mansub)'],
  ['jarr', '(?:jarr|majrur|xafz|maxfuz)'],
  ['jazm', '(?:jazm|majzum)'],
  ['mab', '(?:mabniy)']
]
const caseRe = new RegExp("(?<![A-Za-z'\\u02bb\\u2019])(" + CASES.map(c => c[1]).join('|') + ")([A-Za-z'\\u02bb\\u2019]*)", 'gi')
const caseOf = w => (CASES.find(([, p]) => new RegExp('^' + p, 'i').test(w)) || ['raf'])[0]
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function split(text) {
  if (!arRe.test(text) && !caseRe.test(text)) { caseRe.lastIndex = 0; return null }
  caseRe.lastIndex = 0
  const toks = []
  let m
  arRun.lastIndex = 0
  while ((m = arRun.exec(text))) {
    let a = m.index, b = a + m[0].length
    // an Arabic sentence at the start of a line keeps its own full stop,
    // so the dot is drawn at the Arabic end (left), not before the dash
    if (!text.slice(0, a).trim() && /^[.!:]/.test(text.slice(b))) b++
    if (a > 0 && b < text.length && text[a - 1] === '\u00ab' && text[b] === '\u00bb') { a--; b++ }
    toks.push([a, b, 'ar'])
  }
  caseRe.lastIndex = 0
  while ((m = caseRe.exec(text))) {
    const s = m.index
    if (!toks.some(([a, b]) => a <= s && s < b)) toks.push([s, s + m[0].length, 'case ' + caseOf(m[1])])
  }
  toks.sort((x, y) => x[0] - y[0])
  const out = []
  let pos = 0
  for (const [a, b, k] of toks) {
    if (a < pos) continue
    if (a > pos) out.push(['t', text.slice(pos, a)])
    const inner = esc(text.slice(a, b))
    out.push(['h', k === 'ar'
      ? `<span class="ar" dir="rtl" lang="ar">${inner}</span>`
      : `<span class="${k}">${inner}</span>`])
    pos = b
  }
  if (pos < text.length) out.push(['t', text.slice(pos)])
  return out
}

export default function arabicPlugin(md) {
  md.core.ruler.push('arabic_case', state => {
    for (const tok of state.tokens) {
      if (tok.type !== 'inline' || !tok.children) continue
      const kids = []
      for (const c of tok.children) {
        if (c.type !== 'text') { kids.push(c); continue }
        const parts = split(c.content)
        if (!parts) { kids.push(c); continue }
        for (const [kind, val] of parts) {
          const t = new state.Token(kind === 't' ? 'text' : 'html_inline', '', 0)
          t.content = val
          kids.push(t)
        }
      }
      tok.children = kids
    }
  })
}
