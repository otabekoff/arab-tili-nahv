// markdown-it plugin: gives the book's recurring blocks their own classes,
// so the theme can draw them as components. It changes no text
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

// "ARABIC. — Uzbek translation": where the Arabic part ends (in the inline children)
const exSplit = kids => {
  const f = firstReal(kids)
  if (!kids[f] || kids[f].type !== 'html_inline' || !kids[f].content.startsWith('<span class="ar"')) return null
  for (let q = f; q < kids.length; q++) {
    const c = kids[q]
    if (c.type === 'text') {
      const m = c.content.match(/\s+[—–]\s+/)
      const before = m ? c.content.slice(0, m.index) : c.content
      if (/[A-Za-z]/.test(before)) return null
      if (m) return /[A-Za-z]/.test(c.content.slice(m.index)) || kids.slice(q + 1).some(k => /[A-Za-z]/.test(k.content || '')) ? { f, q, m } : null
    } else if (c.type !== 'html_inline') return null
  }
  return null
}
const applyEx = (state, kids, { f, q, m }) => {
  const c = kids[q]
  const head = new state.Token('text', '', 0); head.content = c.content.slice(0, m.index)
  c.content = c.content.slice(m.index + m[0].length)
  const oa = new state.Token('html_inline', '', 0); oa.content = '<span class="ex-ar" dir="rtl" lang="ar">'
  const ca = new state.Token('html_inline', '', 0); ca.content = '</span><span class="ex-tr">'
  const ct = new state.Token('html_inline', '', 0); ct.content = '</span>'
  kids.splice(q, 0, head, ca)
  kids.splice(f, 0, oa)
  kids.push(ct)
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
        // a chapter title "Uzbek name ARABIC NAME" or "Uzbek name (ARABIC NAME)":
        // the Arabic name goes on its own line, without brackets
        if (t.tag === 'h1' && inl.children) {
          const kids = inl.children
          let end = kids.findIndex(c => c.type === 'link_open' && /header-anchor/.test(c.attrGet('class') || ''))
          if (end < 0) end = kids.length
          let k = end - 1
          while (k >= 0 && kids[k].type === 'text' && /^[\s)]*$/.test(kids[k].content)) k--
          const last = kids[k]
          if (last && last.type === 'html_inline' && last.content.startsWith('<span class="ar"') && k > 0) {
            const tail = kids.slice(k + 1, end).map(c => c.content || '').join('')
            const prev = kids[k - 1]
            const wrapped = prev.type === 'text' && /\(\s*$/.test(prev.content)
            kids.splice(k + 1, end - k - 1)
            last.content = last.content.replace('<span class="ar"', '<span class="ar h1-ar"')
            // a closing bracket that belongs to the Arabic stays inside it
            if (!wrapped && tail.includes(')')) last.content = last.content.replace(/<\/span>$/, ')</span>')
            if (prev.type === 'text') prev.content = prev.content.replace(wrapped ? /\s*\(\s*$/ : /\s+$/, '')
          }
        }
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
        if (!hit && exSplit(kids)) {
          t.attrJoin('class', 'q-ex')
        } else if (hit) {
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

      // a paragraph "ARABIC. — Uzbek": Arabic on the right, translation on the left
      if (t.type === 'paragraph_open' && !t.hidden) {
        const inl = toks[i + 1]
        const kids = (inl && inl.children) || []
        const ex = inl && inl.type === 'inline' && exSplit(kids)
        if (ex) { applyEx(state, kids, ex); t.attrJoin('class', 'p-ex'); continue }
      }

      // a paragraph that is only Arabic reads right to left
      if (t.type === 'paragraph_open' && !t.hidden) {
        const inl = toks[i + 1]
        if (inl && inl.type === 'inline' && arabicOnly(inl.content)) {
          t.attrJoin('class', 'p-ar')
          t.attrSet('dir', 'rtl')
          t.attrSet('lang', 'ar')
        }
      }

      // a list of example sentences "ARABIC. — Uzbek translation":
      // drawn as two columns, Arabic on the right, translation on the left
      if (t.type === 'bullet_list_open' || t.type === 'ordered_list_open') {
        const close = t.type.replace('_open', '_close')
        let depth = 0, items = [], j = i
        for (; j < toks.length; j++) {
          const x = toks[j]
          if (x.type === t.type) depth++
          if (x.type === close && --depth === 0) break
          if (depth === 1 && x.type === 'list_item_open') items.push(j)
        }
        const ex = items.map(li => {
          const inl = toks.slice(li, j).find(x => x.type === 'inline')
          const hit = inl && exSplit(inl.children || [])
          return hit ? { inl, ...hit } : null
        })
        if (items.length > 1 && ex.every(Boolean)) {
          t.attrJoin('class', 'list-ex')
          ex.forEach(({ inl, f, q, m }) => applyEx(state, inl.children, { f, q, m }))
        } else if (items.length && items.every(li => {
          // a list whose items start with Arabic: its lines need room for Amiri's marks
          const inl = toks.slice(li, j).find(x => x.type === 'inline')
          const kids = (inl && inl.children) || []
          const f = firstReal(kids)
          return kids[f] && kids[f].type === 'html_inline' && kids[f].content.startsWith('<span class="ar"')
        })) {
          t.attrJoin('class', 'list-ar')
        }
      }

      // a table column that holds only Arabic: its heading goes right too
      if (t.type === 'table_open') {
        let j = i, row = [], rows = [], heads = []
        for (; j < toks.length && toks[j].type !== 'table_close'; j++) {
          const x = toks[j]
          if (x.type === 'th_open') heads.push(x)
          if (x.type === 'tr_open') row = []
          if (x.type === 'td_open') row.push(toks[j + 1] && arabicOnly(toks[j + 1].content || ''))
          if (x.type === 'tr_close' && row.length) rows.push(row)
        }
        heads.forEach((h, c) => { if (rows.length && rows.every(r => r[c])) h.attrJoin('class', 'ar-head') })
      }

      // table cells that hold only Arabic
      if (t.type === 'td_open') {
        const inl = toks[i + 1]
        if (inl && inl.type === 'inline' && arabicOnly(inl.content)) t.attrJoin('class', inl.content.trim().length > 28 ? 'ar-cell ar-long' : 'ar-cell')
      }
    }
  })
}
