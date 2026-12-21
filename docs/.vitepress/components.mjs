// markdown-it plugin: gives the book's recurring blocks their own classes,
// so the theme can draw them as Daftar components. It changes no text
// except the label colon of a callout and the difficulty stars.
const AR = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/g
const LAT = /[A-Za-z\u00C0-\u024F]/g

const count = (s, re) => (s.match(re) || []).length
const arabicOnly = s => {
  const t = s.replace(/[\s\u00a0.,،؛؟!?:;()\[\]«»"'\-–—…/0-9\u0660-\u0669*_]/g, '')
  return t.length > 0 && count(t, AR) === t.length
}

const H3 = [
  [/^Mashq\b/i, 'h-mashq'],
  [/^Kashf qiling/i, 'h-kind h-kashf'],
  [/^O'zingizni tekshiring/i, 'h-kind h-check'],
  [/^Amaliy mashg'ulot/i, 'h-kind h-amaliy'],
  [/^Yangi so'zlar/i, 'h-kind h-sozlar'],
  [/^Chuqurroq/i, 'h-kind h-chuqur']
]

const QUOTES = [
  [/^Ko'p uchraydigan xato/i, 'q-head q-xato'],
  [/^O'zbekcha bilan solishtiring/i, 'q-head q-uz'],
  [/^(Muhim|Maslahat|Eslatma|Esda tuting|Nomi haqida|Kitobning ranglari)/i, 'q-head q-note']
]

const firstReal = kids => {
  let f = 0
  while (kids[f] && kids[f].type === 'text' && kids[f].content === '') f++
  return f
}

const pips = n => {
  const k = Math.min(n, 3)
  let h = `<span class="pips" role="img" aria-label="Qiyinlik: ${k} / 3">`
  for (let i = 1; i <= 3; i++) h += `<i${i > k ? ' class="off"' : ''}></i>`
  return h + '</span>'
}

export default function componentsPlugin(md) {
  md.core.ruler.push('nahv_components', state => {
    const toks = state.tokens
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i]

      // headings: a class by their job, and stars drawn as dots
      if (t.type === 'heading_open') {
        const inl = toks[i + 1]
        if (!inl || inl.type !== 'inline') continue
        const text = inl.content.trim()
        if (t.tag === 'h3') {
          const hit = H3.find(([re]) => re.test(text))
          if (hit) t.attrJoin('class', hit[1])
        }
        if (/★/.test(text) && inl.children) {
          const kids = []
          for (const c of inl.children) {
            if (c.type === 'text' && /★/.test(c.content)) {
              const parts = c.content.split(/(★+)/)
              for (const p of parts) {
                if (!p) continue
                const n = new state.Token(/^★+$/.test(p) ? 'html_inline' : 'text', '', 0)
                n.content = /^★+$/.test(p) ? pips(p.length) : p.replace(/\s+$/, '')
                kids.push(n)
              }
            } else kids.push(c)
          }
          inl.children = kids
        }
      }

      // blockquotes: mistakes, Uzbek comparisons, notes, source quotations
      if (t.type === 'blockquote_open') {
        let j = i + 1
        while (j < toks.length && toks[j].type !== 'inline' && toks[j].type !== 'blockquote_close') j++
        const inl = toks[j]
        if (!inl || inl.type !== 'inline') continue
        const kids = inl.children || []
        const f = firstReal(kids)
        const label = kids[f] && kids[f].type === 'strong_open' && kids[f + 1] && kids[f + 1].type === 'text' ? kids[f + 1] : null
        const hit = label && QUOTES.find(([re]) => re.test(label.content.trim()))
        if (hit) {
          t.attrJoin('class', hit[1])
          label.content = label.content.trim().replace(/[:.]$/, '')
          // the text right after the label starts on its own line
          if (kids[f + 3] && kids[f + 3].type === 'text') kids[f + 3].content = kids[f + 3].content.replace(/^\s*:?\s*/, '')
        } else if (count(inl.content, AR) > 6 && count(inl.content, AR) > count(inl.content, LAT)) {
          t.attrJoin('class', 'q-matn')
        }
      }

      // a paragraph that opens an exercise: "**Mashq A.** ..."
      if (t.type === 'paragraph_open' && t.level === 0) {
        const inl = toks[i + 1]
        const kids = (inl && inl.children) || []
        const f = firstReal(kids)
        if (kids[f] && kids[f].type === 'strong_open' && kids[f + 1] && /^Mashq [A-Z]\b/.test(kids[f + 1].content)) {
          t.attrJoin('class', 'p-mashq')
        }
      }

      // table cells that hold only Arabic
      if (t.type === 'td_open') {
        const inl = toks[i + 1]
        if (inl && inl.type === 'inline' && arabicOnly(inl.content)) t.attrJoin('class', 'ar-cell')
      }
    }
  })
}
