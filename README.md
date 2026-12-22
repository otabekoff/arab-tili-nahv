# Arab tili grammatikasi: Nahv — veb-sayt nashri

Bu papka kitobning VitePress sayt nashri. Matn kitob fayllarining nusxasidan yig'ilgan; kitobning o'zi (Claude Docs va `nahw-book/part*`, `nahw-book/ilova`) bu yerda o'zgartirilmaydi.

## Ishga tushirish

Node.js 18 yoki undan yangi versiya kerak.

```bash
npm install
npm run docs:dev      # kompyuterda ko'rish: http://localhost:5173
npm run docs:build    # tayyor sayt: docs/.vitepress/dist
npm run docs:preview  # tayyor saytni ko'rish
```

`docs/.vitepress/dist` papkasi — internetga joylanadigan tayyor sayt. Sayt GitHub Pages'da https://otabekoff.github.io/arab-tili-nahv/ manzilida turadi, shuning uchun `docs/.vitepress/config.mts` ichida `base: '/arab-tili-nahv/'`. Boshqa manzilga ko'chirilsa, `base` qiymatini o'zgartirib qayta yig'ing.

## Saytni yangilash

`main` tarmog'iga push qilinsa, `.github/workflows/deploy.yml` (Saytni yangilash) saytni yig'adi va GitHub Pages'ga joylaydi. Qo'lda ham ishga tushirsa bo'ladi: Actions › Saytni yangilash › Run workflow. `gh-pages` tarmog'i endi ishlatilmaydi.

## Tuzilishi

- `docs/kirish.md`, `docs/kirish-testi.md` — kirish va darajani aniqlash testi
- `docs/qism-NN/` — har bir qism: `index.md` (qism haqida), `bob-NNN.md` (boblar), `imtihon.md`, `javoblar.md`
- `docs/ilova/` — atamalar lug'ati, so'zlik (3 sahifa), ko'rsatkich
- `docs/tekshiruv.md` — o'qituvchi uchun tekshiruv ro'yxati (har bir band `#tk-N` havolasi bilan)
- `docs/.vitepress/review-data.mjs` — o'qituvchiga beriladigan savollar, javob variantlari va har bir bandning bobdagi joyi. Band hal bo'lsa, `t: 'x'` qiling va `why` yozing: u ro'yxatdan va bob boshidagi qutidan chiqadi
- `docs/.vitepress/review.mjs` — ro'yxatni javob shakliga aylantiradi va boblarga №N belgilarini qo'yadi
- `docs/.vitepress/theme/review-form.mjs`, `NahvReview.vue` — javob shakli. Javoblar o'qituvchining brauzerida turadi, u ularni matn qilib yuboradi
- `docs/.vitepress/theme/NahvDraft.vue` — «Qoralama» yorlig'i. O'chirish uchun `config.mts` da `draft: false`
- `docs/.vitepress/arabic.mjs` — arabcha matnni Amiri shriftida, o'ngdan chapga ko'rsatadi va i'rob so'zlarini rang bilan belgilaydi (raf' ko'k, nasb qizil, jarr yashil, jazm binafsha, mabniy kulrang)

Boblardagi «Tekshirish kerak» belgilari va bob boshidagi sariq quti tekshiruv ro'yxatidagi tegishli bandga olib boradi.

## Dizayn

Oddiy o'qish sahifasi: kulrang fon, bitta urg'u rangi (oxra), kuchli ranglar faqat to'rt holat uchun. Shriftlar: Onest (matn), Amiri (arabcha), JetBrains Mono (kod).

- `docs/.vitepress/theme/tokens.css` — ranglar, shriftlar, burchaklar (kunduzgi va tungi rejim)
- `docs/.vitepress/theme/style.css` — komponentlar: xato qutisi, manba iqtiboslari, o'qituvchi tekshiruvi, misol gaplar (ikki ustun), jadvallar, diagrammalar, bosh sahifa
- `docs/.vitepress/theme/NahvMermaid.vue` — diagrammalarni sayt ranglarida, birma-bir chizadi; yuqori o'ng burchakdagi tugma surish va kattalashtirishni yoqadi (sichqoncha g'ildiragi, sudrash, ikki barmoq)
- `docs/.vitepress/quiz.mjs` va `theme/NahvQuiz.vue` — testlarni bittadan savol qilib ko'rsatadi; javob kaliti shu qismning `javoblar.md` faylidan olinadi (bob testi darhol tekshiriladi, imtihon va darajani aniqlash testi oxirida)
- `docs/.vitepress/components.mjs` — takrorlanuvchi bloklarga klass beradi, bob nomidagi arabchani alohida qatorga oladi
- `docs/public/wordmark.svg`, `wordmark-dark.svg` — yuqori panel logosi «nahv»; `logo.svg`, `logo-dark.svg`, `favicon.svg` — kvadrat logo: oxra kvadrat ichida «ن»

Diagramma qutilari vazifasiga qarab rang oladi: boshlanish — qalin chiziq, savol — oxra, natija — kulrang fon, holat nomi bilan boshlangan quti (marfu', mansub, majrur, majzum, mabniy) — shu holat rangi. Qutiga o'zingiz rang berish uchun: `A[Matn]:::raf` (raf, nasb, jarr, jazm, mabniy, accent, info, ok, warn, bad, teal, muted).

Ranglar qoidasi: ko'k, qizil, yashil va binafsha faqat to'rt holat (raf', nasb, jarr, jazm) uchun; to'q sariq faqat ko'p uchraydigan xato belgisi uchun; oxra faqat havola, tanlangan bo'lim va asosiy tugma uchun.
