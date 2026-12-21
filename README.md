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
- `docs/.vitepress/arabic.mjs` — arabcha matnni Amiri shriftida, o'ngdan chapga ko'rsatadi va i'rob so'zlarini rang bilan belgilaydi (raf' ko'k, nasb qizil, jarr yashil, jazm binafsha, mabniy kulrang)

Boblardagi «Tekshirish kerak» belgilari va bob boshidagi sariq quti tekshiruv ro'yxatidagi tegishli bandga olib boradi.

## Dizayn (Daftar)

Sayt Daftar dizayn tizimida: yong'oq rangi (brend), Literata (o'qish matni), Onest (tugmalar, menyu), Noto Naskh Arabic (arabcha).

- `docs/.vitepress/theme/tokens.css` — ranglar, shriftlar, oraliqlar, burchaklar (kunduzgi va tungi rejim)
- `docs/.vitepress/theme/style.css` — komponentlar: sahifa varag'i, xato qutisi, o'zbekcha solishtirish, manba iqtiboslari, o'qituvchi tekshiruvi, jadvallar, mashq bloklari, qiyinlik nuqtalari, bosh sahifa
- `docs/.vitepress/components.mjs` — kitobdagi takrorlanuvchi bloklarga (Ko'p uchraydigan xato, O'zbekcha bilan solishtiring, Mashq, Kashf qiling va h.k.) klass beradi
- `docs/public/logo.svg`, `logo-dark.svg`, `favicon.svg` — logo: kvadrat ichidagi «ن», nuqtasi ramka chizig'ida

Ranglar qoidasi: ko'k, qizil, yashil va binafsha faqat to'rt holat (raf', nasb, jarr, jazm) uchun; to'q sariq faqat ko'p uchraydigan xatolar uchun; yong'oq rangi faqat «siz shu yerdasiz» va asosiy tugma uchun.
