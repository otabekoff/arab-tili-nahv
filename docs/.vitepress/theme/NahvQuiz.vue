<template>
  <section class="nq" :class="'nq--' + data.mode" ref="root" aria-label="Test" @keydown="onKey">
    <header class="nq-head">
      <span class="nq-title">
        <template v-if="view === 'result'">Natija</template>
        <template v-else-if="view === 'list'">Barcha savollar · {{ total }}</template>
        <template v-else>Savol <b>{{ idx + 1 }}</b> / {{ total }}</template>
      </span>
      <span class="nq-group" v-if="view === 'step' && cur.g">{{ cur.g }}</span>
      <button type="button" class="nq-ghost nq-switch" :aria-pressed="view === 'list'" @click="toggleList">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path v-if="view !== 'list'" d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/><path v-else d="M4 5h16v14H4zM4 15h16"/></svg>
        {{ view === 'list' ? 'Bittadan' : 'Hammasi' }}
      </button>
    </header>

    <!-- progress: one segment a question -->
    <ol class="nq-bar" v-if="view !== 'list'" aria-hidden="true">
      <li v-for="(q, k) in data.qs" :key="k" :class="seg(k)" @click="go(k)"></li>
    </ol>

    <!-- one question -->
    <div v-if="view === 'step'" class="nq-body">
      <Transition :name="dir" mode="out-in">
        <div :key="idx" class="nq-card">
          <p class="nq-q" :class="{ 'is-ar': cur.ar }" :dir="cur.ar ? 'rtl' : null"><span class="nq-n">{{ cur.n }}.</span> <span v-html="cur.q"></span></p>
          <div class="nq-opts" role="radiogroup" :aria-label="'Savol ' + cur.n">
            <button v-for="o in cur.o" :key="o.k" type="button" role="radio"
                    class="nq-opt" :class="optClass(idx, o.k)" :aria-checked="picks[idx] === o.k"
                    :disabled="locked(idx)" @click="pick(o.k)">
              <span class="nq-letter">{{ o.k }}</span>
              <span class="nq-text" :class="{ 'is-ar': o.ar }" :dir="o.ar ? 'rtl' : null" v-html="o.h"></span>
              <svg v-if="mark(idx, o.k) === 'ok'" class="nq-mark" viewBox="0 0 24 24" aria-label="to'g'ri"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>
              <svg v-else-if="mark(idx, o.k) === 'bad'" class="nq-mark" viewBox="0 0 24 24" aria-label="noto'g'ri"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></svg>
            </button>
          </div>
          <p class="nq-say" v-if="checked[idx] && cur.a" :class="picks[idx] === cur.a ? 'is-ok' : 'is-bad'" role="status">
            <template v-if="picks[idx] === cur.a">To'g'ri.</template>
            <template v-else>To'g'ri javob: <b>{{ cur.a }})</b></template>
          </p>
        </div>
      </Transition>
    </div>

    <!-- every question, for reading or printing -->
    <ol v-else-if="view === 'list'" class="nq-list">
      <li v-for="(q, k) in data.qs" :key="k">
        <p class="nq-q" :class="{ 'is-ar': q.ar }" :dir="q.ar ? 'rtl' : null"><span class="nq-n">{{ q.n }}.</span> <span v-html="q.q"></span></p>
        <ul class="nq-plain">
          <li v-for="o in q.o" :key="o.k"><span class="nq-letter">{{ o.k }}</span><span class="nq-text" :class="{ 'is-ar': o.ar }" :dir="o.ar ? 'rtl' : null" v-html="o.h"></span></li>
        </ul>
      </li>
    </ol>

    <!-- result -->
    <div v-else class="nq-result">
      <p class="nq-score" v-if="hasKey"><b>{{ score }}</b> / {{ total }}<span>to'g'ri javob</span></p>
      <p class="nq-score" v-else><b>{{ answered }}</b> / {{ total }}<span>savolga javob berdingiz</span></p>
      <table class="nq-groups" v-if="groups.length > 1">
        <thead><tr><th>Blok</th><th>To'g'ri</th></tr></thead>
        <tbody><tr v-for="g in groups" :key="g.name"><td>{{ g.name }}</td><td>{{ g.ok }} / {{ g.all }}</td></tr></tbody>
      </table>
      <p class="nq-hint">Savol raqamini bosib, javobingizni qayta ko'ring.</p>
      <div class="nq-chips">
        <button v-for="(q, k) in data.qs" :key="k" type="button" class="nq-chip" :class="seg(k)" @click="review(k)">{{ q.n }}<span v-if="picks[k]">{{ picks[k] }}</span></button>
      </div>
    </div>

    <footer class="nq-foot" v-if="view !== 'list'">
      <template v-if="view === 'step'">
        <button type="button" class="nq-ghost" :disabled="idx === 0" @click="go(idx - 1)">Oldingi</button>
        <span class="nq-keys" aria-hidden="true">a–{{ lastLetter }} tanlash · Enter davom etish</span>
        <button type="button" class="nq-primary" :disabled="!canNext" @click="next">{{ nextLabel }}</button>
      </template>
      <template v-else>
        <button type="button" class="nq-ghost" @click="restart">Qaytadan</button>
        <button type="button" class="nq-primary" @click="review(0)">Ko'rib chiqish</button>
      </template>
    </footer>
  </section>
</template>

<script setup>
// A test shown one question at a time.
// practice: each answer is checked at once (chapter tests);
// exam: answers are checked at the end (part exams, placement test);
// free: no key, answers are only collected.
import { computed, nextTick, onMounted, ref, watch } from 'vue'

const props = defineProps({ payload: { type: String, required: true } })

const decode = b => {
  const bin = typeof atob === 'function' ? atob(b) : Buffer.from(b, 'base64').toString('binary')
  const bytes = Uint8Array.from(bin, c => c.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes))
}
const data = decode(props.payload)
const total = data.qs.length
const hasKey = data.mode !== 'free'

const root = ref(null)
const idx = ref(0)
const view = ref('step')
const dir = ref('nq-next')
const picks = ref(Array(total).fill(null))
const checked = ref(Array(total).fill(false))
const finished = ref(false)

const cur = computed(() => data.qs[idx.value])
const lastLetter = computed(() => cur.value.o[cur.value.o.length - 1].k)
const answered = computed(() => picks.value.filter(Boolean).length)
const score = computed(() => data.qs.filter((q, k) => q.a && picks.value[k] === q.a).length)
const groups = computed(() => {
  const out = []
  data.qs.forEach((q, k) => {
    if (!q.g) return
    let g = out.find(x => x.name === q.g)
    if (!g) out.push(g = { name: q.g, ok: 0, all: 0 })
    g.all++
    if (q.a && picks.value[k] === q.a) g.ok++
  })
  return hasKey ? out : []
})

const locked = k => (data.mode === 'practice' && checked.value[k]) || (data.mode === 'exam' && finished.value)
const revealed = k => (data.mode === 'practice' && checked.value[k]) || (data.mode === 'exam' && finished.value)
const mark = (k, letter) => {
  const q = data.qs[k]
  if (!q.a || !revealed(k)) return null
  if (letter === q.a) return 'ok'
  if (letter === picks.value[k]) return 'bad'
  return null
}
const optClass = (k, letter) => ({
  'is-picked': picks.value[k] === letter,
  'is-ok': mark(k, letter) === 'ok',
  'is-bad': mark(k, letter) === 'bad'
})
const seg = k => {
  const q = data.qs[k]
  return {
    'is-cur': view.value === 'step' && k === idx.value,
    'is-done': !!picks.value[k],
    'is-ok': revealed(k) && q.a && picks.value[k] === q.a,
    'is-bad': revealed(k) && q.a && picks.value[k] !== q.a
  }
}

const canNext = computed(() => {
  if (data.mode === 'practice' && !checked.value[idx.value]) return !!picks.value[idx.value]
  return true
})
const nextLabel = computed(() => {
  if (data.mode === 'practice' && !checked.value[idx.value]) return 'Tekshirish'
  if (idx.value === total - 1) return finished.value ? 'Natija' : 'Yakunlash'
  return 'Keyingi'
})

function pick (letter) {
  if (locked(idx.value)) return
  picks.value[idx.value] = letter
  save()
}
function go (k) {
  if (k < 0 || k >= total) return
  dir.value = k < idx.value ? 'nq-back' : 'nq-next'
  idx.value = k
  view.value = 'step'
  save()
}
function next () {
  if (!canNext.value) return
  if (data.mode === 'practice' && !checked.value[idx.value]) { checked.value[idx.value] = true; save(); return }
  if (idx.value === total - 1) { finished.value = true; view.value = 'result'; save(); focusTop(); return }
  go(idx.value + 1)
}
function review (k) { go(k) }
function restart () {
  picks.value = Array(total).fill(null)
  checked.value = Array(total).fill(false)
  finished.value = false
  idx.value = 0
  view.value = 'step'
  save()
}
function toggleList () { view.value = view.value === 'list' ? (finished.value && idx.value === total - 1 ? 'result' : 'step') : 'list' }
function focusTop () { nextTick(() => root.value && root.value.scrollIntoView({ block: 'nearest', behavior: 'smooth' })) }

function onKey (e) {
  if (view.value !== 'step' || e.altKey || e.ctrlKey || e.metaKey) return
  const t = e.target
  if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) return
  const k = e.key.toLowerCase()
  const n = '1234'.indexOf(k)
  const letter = n >= 0 ? 'abcd'[n] : k
  if (cur.value.o.some(o => o.k === letter) && k.length === 1) { pick(letter); e.preventDefault() }
  else if (e.key === 'Enter') { next(); e.preventDefault() }
  else if (e.key === 'ArrowRight') { go(idx.value + 1); e.preventDefault() }
  else if (e.key === 'ArrowLeft') { go(idx.value - 1); e.preventDefault() }
}

// answers are kept in this browser, so a reader can come back to the test
let storeKey = ''
function save () {
  if (!storeKey) return
  try { localStorage.setItem(storeKey, JSON.stringify({ p: picks.value, c: checked.value, f: finished.value, i: idx.value })) } catch {}
}
onMounted(() => {
  const all = [...document.querySelectorAll('.nq')]
  storeKey = 'nahv-quiz:' + location.pathname + ':' + all.indexOf(root.value) + ':' + total
  try {
    const s = JSON.parse(localStorage.getItem(storeKey) || 'null')
    if (s && s.p && s.p.length === total) {
      picks.value = s.p; checked.value = s.c; finished.value = !!s.f; idx.value = Math.min(s.i || 0, total - 1)
      if (finished.value) view.value = 'result'
    }
  } catch {}
})
watch(view, v => { if (v === 'list') dir.value = 'nq-next' })
</script>
