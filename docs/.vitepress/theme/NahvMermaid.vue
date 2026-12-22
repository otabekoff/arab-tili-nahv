<template>
  <div :class="[props.class === 'mermaid' ? 'diagram' : props.class, 'nd', { 'is-free': free }]" :data-state="state" ref="root">
    <div class="nd-tools" v-if="state === 'ready'">
      <template v-if="free">
        <button type="button" class="nd-btn" @click="zoomBy(1 / 1.25)" aria-label="Kichiklashtirish" title="Kichiklashtirish">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12h12"/></svg>
        </button>
        <button type="button" class="nd-btn" @click="zoomBy(1.25)" aria-label="Kattalashtirish" title="Kattalashtirish">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v12M6 12h12"/></svg>
        </button>
        <button type="button" class="nd-btn" @click="reset" aria-label="Asl holiga qaytarish" title="Asl holiga qaytarish">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>
        </button>
      </template>
      <button type="button" class="nd-btn nd-toggle" :aria-pressed="free" @click="toggle"
              :title="free ? 'Surish va kattalashtirishni o\'chirish' : 'Surish va kattalashtirish'"
              :aria-label="free ? 'Surish va kattalashtirishni o\'chirish' : 'Surish va kattalashtirish'">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>
      </button>
    </div>
    <div class="nd-view" ref="view" :style="viewStyle"
         @wheel="onWheel" @pointerdown="onDown" @pointermove="onMove" @pointerup="onUp" @pointercancel="onUp" @dblclick="onDbl">
      <div class="nd-stage" :style="stageStyle" v-html="svg"></div>
    </div>
    <div class="nd-measure" ref="measure" aria-hidden="true"></div>
  </div>
</template>

<script setup>
// Draws a mermaid diagram in the site's own colours, for light and dark.
// - one render at a time, measured inside the page (so labels fit their boxes)
// - boxes coloured by their job: start, question, result, and the case names
// - authors can colour a box with :::raf, :::nasb, :::jarr, :::jazm, :::mabniy,
//   :::accent, :::info, :::ok, :::warn, :::bad, :::teal, :::muted
// - a button turns on moving and zooming (drag, wheel, pinch)
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue'

const props = defineProps({
  graph: { type: String, required: true },
  id: { type: String, required: true },
  class: { type: String, default: 'diagram' }
})

const root = ref(null)
const view = ref(null)
const measure = ref(null)
const svg = ref('')
const state = ref('loading')
let observer = null
let lastDark = null
let run = 0

const css = name => getComputedStyle(document.documentElement).getPropertyValue(name).trim()

function themeVariables () {
  const fg = css('--n-fg'), muted = css('--n-fg-muted'), bg = css('--n-bg')
  const soft = css('--n-bg-soft'), line = css('--n-line-strong')
  return {
    fontFamily: "'Onest Variable', Onest, 'Segoe UI', system-ui, sans-serif",
    fontSize: '14px',
    background: bg,
    mainBkg: bg,
    primaryColor: bg,
    primaryTextColor: fg,
    primaryBorderColor: line,
    secondaryColor: soft,
    secondaryTextColor: fg,
    secondaryBorderColor: line,
    tertiaryColor: bg,
    tertiaryTextColor: fg,
    tertiaryBorderColor: line,
    nodeBorder: line,
    nodeTextColor: fg,
    textColor: fg,
    lineColor: muted,
    edgeLabelBackground: bg,
    clusterBkg: bg,
    clusterBorder: line,
    titleColor: fg
  }
}

// named colours an author can give a box
const PAL = {
  raf: ['--n-raf', '--n-raf-soft'],
  nasb: ['--n-nasb', '--n-nasb-soft'],
  jarr: ['--n-jarr', '--n-jarr-soft'],
  jazm: ['--n-jazm', '--n-jazm-soft'],
  mabniy: ['--n-mabniy', '--n-mabniy-soft'],
  accent: ['--n-accent', '--n-accent-soft'],
  info: ['--n-raf', '--n-raf-soft'],
  ok: ['--n-ok', '--n-ok-soft'],
  warn: ['--n-warning', '--n-warning-soft'],
  bad: ['--n-bad', '--n-bad-soft'],
  teal: ['--n-teal', '--n-teal-soft'],
  muted: ['--n-fg-subtle', '--n-bg-soft']
}
const classDefs = () => Object.entries(PAL)
  .map(([k, [c, s]]) => `classDef ${k} fill:${css(s)},stroke:${css(c)},color:${css(c)},font-weight:600`).join('\n')

// a box whose text starts with a case name takes that case's colour
const CASE = [
  ['raf', /^(marfu|raf)['ʼ’]/i],
  ['nasb', /^(mansub|nasb)/i],
  ['jarr', /^(majrur|jarr|maxfuz|xafz)/i],
  ['jazm', /^(majzum|jazm)/i],
  ['mabniy', /^mabniy/i]
]

// question boxes: a flat hexagon instead of a tall diamond, so diagrams stay short
const shape = g => g.replace(/([A-Za-z0-9_]+)\{(?!\{)([^{}]*)\}(?!\})/g, '$1{{$2}}')
const withDefs = g => g.replace(/^(\s*(?:flowchart|graph)\b[^\n]*\n)/, `$1${classDefs()}\n`)
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function paint (el, src) {
  const nodes = [...el.querySelectorAll('g.node')]
  const id = g => (g.id || '').replace(/^.*flowchart-/, '').replace(/-\d+$/, '')
  const ids = nodes.map(id)
  const into = {}, out = {}
  const seen = new Set()
  for (const p of el.querySelectorAll('[data-edge="true"], .edgePaths path, path.flowchart-link')) {
    const eid = p.getAttribute('data-id') || p.id || ''
    if (!eid || seen.has(eid)) continue
    seen.add(eid)
    for (const s of ids) {
      if (!eid.startsWith(`L_${s}_`)) continue
      const rest = eid.slice(s.length + 3)
      const t = ids.find(x => new RegExp(`^${escRe(x)}_\\d+$`).test(rest))
      if (t) { out[s] = (out[s] || 0) + 1; into[t] = (into[t] || 0) + 1; break }
    }
  }
  const asked = new Set([...src.matchAll(/([A-Za-z0-9_]+)\{\{/g)].map(m => m[1]))
  const own = new Set([
    ...[...src.matchAll(/([A-Za-z0-9_]+)(?:\[[^\]]*\]|\{\{[^}]*\}\}|\([^)]*\))?:::/g)].map(m => m[1]),
    ...[...src.matchAll(/^\s*style\s+([A-Za-z0-9_]+)/gm)].map(m => m[1]),
    ...[...src.matchAll(/^\s*class\s+([A-Za-z0-9_,\s]+?)\s+\w+\s*$/gm)].flatMap(m => m[1].split(/[,\s]+/))
  ])
  const set = (g, fill, stroke, color, weight, width) => {
    for (const s of g.querySelectorAll(':scope > rect, :scope > polygon, :scope > path, :scope > circle, :scope > g > path, :scope > g > rect, :scope > g > polygon')) {
      s.style.fill = fill; s.style.stroke = stroke
      if (width) s.style.strokeWidth = width
    }
    for (const t of g.querySelectorAll('.nodeLabel, .nodeLabel p, span, p')) {
      if (color) t.style.color = color
      if (weight) t.style.fontWeight = weight
    }
  }
  nodes.forEach((g, k) => {
    const n = ids[k]
    if (own.has(n)) return
    const text = (g.textContent || '').trim()
    const c = CASE.find(([, re]) => re.test(text))
    if (c) { const [col, soft] = PAL[c[0]]; set(g, css(soft), css(col), css(col), '600'); return }
    if (asked.has(n)) { set(g, css('--n-accent-soft'), css('--n-accent'), null, null); return }
    if (!into[n] && out[n]) { set(g, css('--n-bg'), css('--n-fg-muted'), null, '600', '1.5px'); return }
    if (!out[n] && into[n]) set(g, css('--n-bg-soft'), css('--n-line-strong'), null, '600')
  })
}

// make each box at least as wide as its text, as the text is drawn now.
// Mermaid measures labels once; if the font or the browser draws them wider
// later (Windows, slow font load), the box grows around its centre, so the
// arrows still meet it.
function fit (el) {
  const vb = el.viewBox && el.viewBox.baseVal
  const ratio = vb && vb.width ? el.getBoundingClientRect().width / vb.width : 1
  if (!ratio) return
  let changed = false
  for (const g of el.querySelectorAll('g.node')) {
    const fo = g.querySelector('foreignObject')
    const lab = fo && fo.querySelector('.nodeLabel')
    if (!lab) continue
    const div = fo.firstElementChild
    const foW = parseFloat(fo.getAttribute('width')) || 0
    // the text's own width: an unwrapped line, or the widest wrapped line
    const r = document.createRange(); r.selectNodeContents(lab)
    let need = 0
    for (const b of r.getClientRects()) need = Math.max(need, b.width)
    need = Math.max(need, div ? div.scrollWidth * (div.getBoundingClientRect().width / (div.offsetWidth || 1)) : 0) / ratio
    let d = Math.ceil(need + 2 - foW)
    // a wrapped label that now takes more lines than its box is tall: give it width until it fits
    const foH = parseFloat(fo.getAttribute('height')) || 0
    if (div && div.style.width && div.scrollHeight > foH + 1) {
      const w0 = parseFloat(div.style.width)
      let w = w0
      while (div.scrollHeight > foH + 1 && w < w0 * 1.8) { w += 8; div.style.width = w + 'px'; div.style.maxWidth = 'none' }
      d = Math.max(d, Math.ceil(w - w0))
      div.style.width = w0 + 'px'
    }
    if (d <= 0) continue
    changed = true
    fo.setAttribute('width', foW + d)
    if (div && div.style.width) div.style.width = (parseFloat(div.style.width) + d) + 'px'
    if (div) div.style.maxWidth = 'none'
    const lg = fo.parentElement
    const m = (lg.getAttribute('transform') || '').match(/translate\(\s*(-?[\d.]+)[ ,]+(-?[\d.]+)\s*\)/)
    if (m) lg.setAttribute('transform', `translate(${+m[1] - d / 2}, ${m[2]})`)
    for (const rect of g.querySelectorAll(':scope > rect, :scope > g > rect')) {
      const w = parseFloat(rect.getAttribute('width'))
      if (!w) continue
      rect.setAttribute('x', parseFloat(rect.getAttribute('x')) - d / 2)
      rect.setAttribute('width', w + d)
    }
    for (const poly of g.querySelectorAll(':scope > polygon, :scope > g > polygon')) {
      const pts = (poly.getAttribute('points') || '').trim().split(/\s+/).map(p => p.split(',').map(Number))
      const xs = pts.map(p => p[0]), mid = (Math.min(...xs) + Math.max(...xs)) / 2
      poly.setAttribute('points', pts.map(([x, y]) => `${x + (x > mid ? d / 2 : x < mid ? -d / 2 : 0)},${y}`).join(' '))
    }
    for (const path of g.querySelectorAll(':scope > path, :scope > g > path')) {
      // a shape drawn as a path: stretch it sideways around its centre
      const bb = path.getBBox()
      if (!bb.width) continue
      const k = (bb.width + d) / bb.width, cx = bb.x + bb.width / 2
      path.setAttribute('transform', `translate(${cx} 0) scale(${k} 1) translate(${-cx} 0)`)
      path.style.vectorEffect = 'non-scaling-stroke'
    }
  }
  if (changed && vb) {
    const bb = el.getBBox(), pad = 8
    const x0 = Math.min(vb.x, bb.x - pad), x1 = Math.max(vb.x + vb.width, bb.x + bb.width + pad)
    if (x0 < vb.x || x1 > vb.x + vb.width) {
      el.setAttribute('viewBox', `${x0} ${vb.y} ${x1 - x0} ${vb.height}`)
      const mw = parseFloat(el.style.maxWidth)
      if (mw) el.style.maxWidth = (mw + (x1 - x0 - vb.width)) + 'px'
    }
  }
}

// leave a little air between an arrow and the box it touches
function gaps (el, gap = 5) {
  for (const p of el.querySelectorAll('.edgePaths path, path.flowchart-link, path[data-edge="true"]')) {
    if (p.dataset.gap) continue
    p.dataset.gap = '1'
    const d = p.getAttribute('d')
    if (!d || /[aA]/.test(d.replace(/e[-+]?\d/gi, ''))) continue
    const re = /-?\d*\.?\d+(?:e[-+]?\d+)?/gi
    const v = [...d.matchAll(re)].map(m => +m[0])
    const n = v.length
    if (n < 4 || n % 2) continue
    const move = (ix, iy, jx, jy) => {
      const dx = v[jx] - v[ix], dy = v[jy] - v[iy], len = Math.hypot(dx, dy)
      if (len < gap * 3) return
      v[ix] += dx / len * gap; v[iy] += dy / len * gap
    }
    move(0, 1, 2, 3)
    move(n - 2, n - 1, n - 4, n - 3)
    let k = 0
    p.setAttribute('d', d.replace(re, () => {
      const x = v[k++]
      return Number.isInteger(x) ? String(x) : x.toFixed(2)
    }))
  }
}

async function draw () {
  const dark = document.documentElement.classList.contains('dark')
  if (dark === lastDark) return
  lastDark = dark
  const mine = ++run
  const queue = (globalThis.__nahvMermaidQueue || Promise.resolve()).then(async () => {
    if (mine !== run) return
    const { default: mermaid } = await import('mermaid')
    const raw = shape(decodeURIComponent(props.graph))
    const src = withDefs(raw)
    const across = /^\s*(flowchart|graph)\s+(LR|RL)/m.test(raw)
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      theme: 'base',
      darkMode: dark,
      fontFamily: "'Onest Variable', Onest, 'Segoe UI', system-ui, sans-serif",
      themeVariables: themeVariables(),
      flowchart: {
        htmlLabels: true,
        curve: across ? 'basis' : 'linear',
        padding: 14,
        nodeSpacing: 44,
        rankSpacing: across ? 56 : 50,
        wrappingWidth: 220,
        diagramPadding: 8,
        useMaxWidth: true
      }
    })
    try {
      // labels are measured with the real font, so wait for it
      try { await Promise.all(['400 14px "Onest Variable"', '600 14px "Onest Variable"'].map(f => document.fonts.load(f))) } catch {}
      let ok = false
      for (let k = 0; k < 4 && !ok; k++) {
        ok = await mermaid.parse(src, { suppressErrors: true })
        if (!ok) await new Promise(r => setTimeout(r, 250 * (k + 1)))
      }
      if (!ok) throw new Error('parse')
      // render inside the page, so the labels get the same styles as when shown
      const { svg: out } = await mermaid.render(`${props.id}-${mine}-${Date.now()}`, src, measure.value || undefined)
      if (mine !== run) return
      svg.value = out
      state.value = 'ready'
      await nextTick()
      const el = view.value && view.value.querySelector('svg')
      if (el) { paint(el, raw); gaps(el); fit(el) }
    } catch (e) {
      if (mine === run) { svg.value = '<p class="diagram-error">Diagrammani chizib bo\'lmadi.</p>'; state.value = 'error' }
    } finally {
      if (measure.value) measure.value.innerHTML = ''
    }
  }).catch(() => {})
  globalThis.__nahvMermaidQueue = queue
  await queue
}

// ── moving and zooming ──
const free = ref(false)
const z = ref({ s: 1, x: 0, y: 0 })
const lockH = ref(0)
const stageStyle = computed(() => free.value ? { transform: `translate(${z.value.x}px, ${z.value.y}px) scale(${z.value.s})` } : null)
const viewStyle = computed(() => free.value && lockH.value ? { height: lockH.value + 'px' } : null)
const clamp = s => Math.min(6, Math.max(0.3, s))

function toggle () {
  if (!free.value) lockH.value = Math.max(260, Math.min(view.value.offsetHeight, window.innerHeight * 0.8))
  free.value = !free.value
  reset()
}
function reset () { z.value = { s: 1, x: 0, y: 0 } }
function zoomAt (k, cx, cy) {
  const s = clamp(z.value.s * k), r = s / z.value.s
  z.value = { s, x: cx - (cx - z.value.x) * r, y: cy - (cy - z.value.y) * r }
}
function zoomBy (k) {
  const r = view.value.getBoundingClientRect()
  zoomAt(k, r.width / 2, r.height / 2)
}
function onWheel (e) {
  if (!free.value) return
  e.preventDefault()
  const r = view.value.getBoundingClientRect()
  zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top)
}
function onDbl (e) {
  if (!free.value) return
  const r = view.value.getBoundingClientRect()
  zoomAt(1.5, e.clientX - r.left, e.clientY - r.top)
}
const ptrs = new Map()
let pinch = null
function onDown (e) {
  if (!free.value) return
  view.value.setPointerCapture(e.pointerId)
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (ptrs.size === 2) {
    const [a, b] = [...ptrs.values()]
    pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, s: z.value.s }
  }
}
function onMove (e) {
  if (!free.value || !ptrs.has(e.pointerId)) return
  const prev = ptrs.get(e.pointerId)
  ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY })
  if (ptrs.size === 1) {
    z.value = { ...z.value, x: z.value.x + e.clientX - prev.x, y: z.value.y + e.clientY - prev.y }
  } else if (ptrs.size === 2 && pinch) {
    const [a, b] = [...ptrs.values()]
    const r = view.value.getBoundingClientRect()
    const k = clamp(pinch.s * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d) / z.value.s
    zoomAt(k, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top)
  }
}
function onUp (e) {
  ptrs.delete(e.pointerId)
  if (ptrs.size < 2) pinch = null
}

// fonts that arrive after drawing can widen the text: check the boxes again
const refit = () => { const el = view.value && view.value.querySelector('svg'); if (el && state.value === 'ready') fit(el) }

onMounted(async () => {
  document.fonts?.addEventListener?.('loadingdone', refit)
  window.addEventListener('nahv-refit', refit)
  await document.fonts?.ready
  observer = new MutationObserver(() => draw())
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  await draw()
})

onUnmounted(() => {
  observer && observer.disconnect()
  document.fonts?.removeEventListener?.('loadingdone', refit)
  window.removeEventListener('nahv-refit', refit)
})
</script>
