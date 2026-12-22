// The teacher's form: plain HTML and plain events, no framework,
// so the same code draws the page at build time and works in the browser.
// Answers stay in this browser. Nothing is sent until the teacher shares the text.
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const KEY = 'nahv-tekshiruv'
const RESET = "Hamma javobni o'chirish"

export const asked = data => data.items.filter(x => x.t !== 'x')
const empty = () => ({ a: {}, name: '', note: '' })
const isDone = r => !!(r && (r.c || (r.t && r.t.trim())))
export const doneCount = (data, s) => asked(data).filter(x => isDone(s.a[x.n])).length

// the text the teacher sends
export function compose (data, s) {
  const list = asked(data)
  const done = list.filter(x => isDone(s.a[x.n]))
  const left = list.filter(x => !isDone(s.a[x.n]))
  const out = ["Nahv kitobi: o'qituvchi javoblari", `Javoblar: ${done.length} / ${list.length} (ro'yxat ${data.v})`]
  if (s.name.trim()) out.push(`O'qituvchi: ${s.name.trim()}`)
  if (done.length) out.push('')
  for (const x of done) {
    const r = s.a[x.n]
    const t = (r.t || '').trim().replace(/\s*\n\s*/g, ' ')
    out.push(`№${x.n}${x.ch ? ` (${x.ch})` : ''}: ${[r.c, t && `Izoh: ${t}`].filter(Boolean).join('. ')}`)
  }
  if (s.note.trim()) out.push('', `Umumiy izoh: ${s.note.trim()}`)
  if (done.length && left.length) out.push('', `Javobsiz: ${left.map(x => '№' + x.n).join(', ')}`)
  return out.join('\n')
}

const point = (x, base) => `
<section class="tk" data-n="${x.n}" aria-labelledby="tk-${x.n}">
<p class="tk-no">№${x.n}${x.ch ? ` · ${esc(x.ch)}` : ''}</p>
<h3 id="tk-${x.n}" tabindex="-1">${x.h}</h3>
<p class="tk-q">${x.q}</p>
<p class="tk-now"><b>Kitobda:</b> ${x.now}</p>
${x.src ? `<p class="tk-src"><b>Manba:</b> ${x.src}</p>` : ''}
<p class="tk-to"><a href="${base}${x.to}">Kitobdagi joyini ochish</a></p>
<div class="tk-opts" role="radiogroup" aria-label="№${x.n} javobi">
${x.o.map((o, i) => `<label class="tk-opt"><input type="radio" name="tk-c-${x.n}" value="${esc(o.k)}" id="tk-c-${x.n}-${i}"><span>${o.h}</span></label>`).join('\n')}
</div>
<textarea class="tk-t" id="tk-t-${x.n}" rows="1" dir="auto" aria-label="№${x.n} uchun izoh" placeholder="Izoh yoki manba (ixtiyoriy)"></textarea>
</section>`

export function html (data, base = '') {
  const a = data.items.filter(x => x.t === 'a')
  const b = data.items.filter(x => x.t === 'b')
  const x = data.items.filter(y => y.t === 'x')
  return `
<p>Assalomu alaykum! Bu yerda kitobning <b>${a.length + b.length} ta joyi</b> bor: ularni nahv o'qituvchisi ko'rib berishi kerak. Hammasiga birdan javob berish shart emas.</p>
<ol class="tk-how">
<li>Savolga mos javobni tanlang. Kerak bo'lsa, izoh yoki manba yozing.</li>
<li>Javoblar shu brauzerda saqlanib turadi, keyin davom ettirsangiz bo'ladi.</li>
<li>Oxirida <a href="#yuborish">javoblarni yuboring</a>. Ular o'zi yuborilmaydi.</li>
</ol>
<h2 id="ochiq-savollar" tabindex="-1">Ochiq savollar</h2>
<p class="tk-lead">${a.length} ta. Bularga javob topilmagan, shuning uchun eng muhimi shular.</p>
${a.map(i => point(i, base)).join('')}
<h2 id="tasdiqlash" tabindex="-1">Tasdiqlash kerak</h2>
<p class="tk-lead">${b.length} ta. Kitobda javobi bor, to'g'riligini tasdiqlash kerak.</p>
${b.map(i => point(i, base)).join('')}
<h2 id="yuborish" tabindex="-1">Javoblarni yuborish</h2>
<p>Javoblaringiz bitta matn bo'lib yig'iladi. Uni muallifga Telegram yoki boshqa ilova orqali yuboring.</p>
<div class="tk-send">
<label for="tk-name">Ismingiz (ixtiyoriy)</label>
<input id="tk-name" type="text" autocomplete="name" dir="auto">
<label for="tk-note">Umumiy izoh (ixtiyoriy)</label>
<textarea id="tk-note" class="tk-t" rows="3" dir="auto"></textarea>
<div class="tk-acts">
<button type="button" class="nq-primary" data-do="share" hidden>Ulashish</button>
<button type="button" class="nq-primary" data-do="copy">Nusxa olish</button>
<button type="button" class="nq-ghost" data-do="file">Faylga saqlash</button>
</div>
<p class="tk-say" role="status" aria-live="polite"></p>
<details class="tk-see"><summary>Yuboriladigan matnni ko'rish</summary><pre class="tk-out" dir="auto"></pre></details>
<p class="tk-reset"><button type="button" data-do="reset">${RESET}</button></p>
</div>
${x.length ? `<details class="tk-rest" id="oqituvchisiz"><summary>O'qituvchi kerak bo'lmagan ${x.length} ta band</summary>
<ul>${x.map(i => `<li id="tk-${i.n}"><b>№${i.n}${i.ch ? ` · ${esc(i.ch)}` : ''}. ${i.h}.</b> ${i.why}</li>`).join('')}</ul></details>` : ''}
<div class="tk-bar"><span class="tk-count"><b>0</b> / ${a.length + b.length}</span><span class="tk-track" aria-hidden="true"><i></i></span><button type="button" class="nq-ghost" data-do="next">Keyingi savol</button><a class="nq-primary" href="#yuborish">Yuborish</a></div>`
}

// make a drawn form work; returns a function that takes the listeners off
export function wire (el, data, win = window) {
  const doc = el.ownerDocument
  const $ = s => el.querySelector(s)
  const list = asked(data)
  let s = empty()
  try {
    const old = JSON.parse(win.localStorage.getItem(KEY) || 'null')
    if (old && old.a) s = { a: old.a, name: old.name || '', note: old.note || '' }
  } catch {}
  const save = () => { try { win.localStorage.setItem(KEY, JSON.stringify(s)); return true } catch { return false } }
  const say = t => { $('.tk-say').textContent = t }

  const paint = () => {
    const n = doneCount(data, s)
    $('.tk-count b').textContent = n
    $('.tk-track i').style.width = (100 * n / list.length) + '%'
    $('[data-do="next"]').disabled = n === list.length
    for (const x of list) el.querySelector(`.tk[data-n="${x.n}"]`).classList.toggle('is-done', isDone(s.a[x.n]))
    $('.tk-out').textContent = compose(data, s)
  }
  const fill = () => {
    for (const x of list) {
      const r = s.a[x.n] || {}
      el.querySelectorAll(`input[name="tk-c-${x.n}"]`).forEach(i => { i.checked = i.value === r.c })
      $(`#tk-t-${x.n}`).value = r.t || ''
    }
    $('#tk-name').value = s.name
    $('#tk-note').value = s.note
    paint()
  }

  let armed = false
  const onInput = e => {
    const box = e.target.closest('.tk')
    if (box) {
      const r = s.a[box.dataset.n] || (s.a[box.dataset.n] = {})
      if (e.target.type === 'radio') r.c = e.target.value
      else r.t = e.target.value
    } else if (e.target.id === 'tk-name') s.name = e.target.value
    else if (e.target.id === 'tk-note') s.note = e.target.value
    else return
    say(save() ? '' : "Bu brauzer javoblarni saqlamayapti. Sahifani yopishdan oldin yuboring.")
    if (armed) { armed = false; $('[data-do="reset"]').textContent = RESET }
    paint()
  }

  // the text without the browser's help: select it for a manual copy
  const pickText = () => {
    $('.tk-see').open = true
    const r = doc.createRange()
    r.selectNodeContents($('.tk-out'))
    const sel = win.getSelection()
    sel.removeAllRanges()
    sel.addRange(r)
  }
  const acts = {
    async copy () {
      try {
        await win.navigator.clipboard.writeText(compose(data, s))
        say("Nusxa olindi. Endi uni Telegramda muallifga yuboring.")
      } catch { pickText(); say("Matn belgilandi. Uni o'zingiz nusxalab, muallifga yuboring.") }
    },
    async share () {
      try { await win.navigator.share({ title: 'Nahv kitobi: javoblar', text: compose(data, s) }) }
      catch (e) { if (e && e.name !== 'AbortError') say("Ulashib bo'lmadi. «Nusxa olish»ni bosing.") }
    },
    file () {
      const url = win.URL.createObjectURL(new win.Blob(['\ufeff' + compose(data, s)], { type: 'text/plain;charset=utf-8' }))
      const a = doc.createElement('a')
      a.href = url
      a.download = 'nahv-javoblar.txt'
      a.click()
      win.setTimeout(() => win.URL.revokeObjectURL(url), 1000)
      say("Fayl saqlandi: nahv-javoblar.txt. Uni muallifga yuboring.")
    },
    next () {
      const x = list.find(i => !isDone(s.a[i.n]))
      if (!x) return
      const h = $(`#tk-${x.n}`)
      h.closest('.tk').scrollIntoView({ block: 'start' })
      h.focus({ preventScroll: true })
    },
    reset (b) {
      if (!armed) { armed = true; b.textContent = "Ha, hammasini o'chirish"; return }
      s = empty()
      armed = false
      save()
      fill()
      b.textContent = RESET
      say("Javoblar o'chirildi.")
    }
  }
  const onClick = e => {
    const b = e.target.closest('[data-do]')
    if (b) { if (b.dataset.do !== 'reset') say(''); acts[b.dataset.do](b) }
  }

  if (typeof win.navigator.share === 'function') {
    $('[data-do="share"]').hidden = false
    $('[data-do="copy"]').className = 'nq-ghost'
  }
  el.addEventListener('input', onInput)
  el.addEventListener('click', onClick)
  fill()
  return () => { el.removeEventListener('input', onInput); el.removeEventListener('click', onClick) }
}
