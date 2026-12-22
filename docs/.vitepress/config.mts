import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import arabicPlugin from './arabic.mjs'
import componentsPlugin from './components.mjs'
import quizPlugin from './quiz.mjs'
import reviewPlugin from './review.mjs'
import { TEACHER_COUNT } from './review-data.mjs'
import sidebar from './sidebar.json'

// Hosting is not chosen yet. For a sub-folder host (for example GitHub Pages
// at /repo-name/), set `base` to that folder name with slashes on both sides.
export default withMermaid(defineConfig({
  lang: 'uz-Latn',
  title: 'Arab tili grammatikasi: Nahv',
  description: "Arab tili nahvi o'zbek tilida. Muallif: Otabek Sadiridinov",
  base: '/arab-tili-nahv/',
  cleanUrls: true,
  lastUpdated: false,
  ignoreDeadLinks: true,
  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/arab-tili-nahv/favicon.svg' }],
    ['meta', { name: 'theme-color', content: '#ffffff' }],
    ['link', { rel: 'apple-touch-icon', href: '/arab-tili-nahv/logo.svg' }]
  ],
  markdown: {
    config: md => { md.use(quizPlugin); md.use(reviewPlugin); md.use(arabicPlugin); md.use(componentsPlugin) }
  },
  themeConfig: {
    logo: { light: '/wordmark.svg', dark: '/wordmark-dark.svg', alt: 'Nahv' },
    siteTitle: false,
    // the draft label on the site; set to false once the teacher has checked the book
    draft: { count: TEACHER_COUNT },
    nav: [
      { text: 'Kirish', link: '/kirish' },
      { text: 'Test', link: '/kirish-testi' },
      { text: 'Ilova', link: '/ilova/' },
      { text: "Tekshiruv ro'yxati", link: '/tekshiruv' }
    ],
    sidebar,
    outline: { level: [2, 3], label: 'Shu sahifada' },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Qidirish', buttonAriaLabel: 'Qidirish' },
          modal: {
            noResultsText: 'Hech narsa topilmadi',
            resetButtonTitle: 'Tozalash',
            footer: { selectText: 'tanlash', navigateText: "o'tish", closeText: 'yopish' }
          }
        }
      }
    },
    docFooter: { prev: 'Oldingi', next: 'Keyingi' },
    sidebarMenuLabel: 'Mundarija',
    returnToTopLabel: 'Tepaga',
    darkModeSwitchLabel: 'Mavzu',
    footer: { message: 'Arab tili grammatikasi: Nahv', copyright: '© Otabek Sadiridinov' }
  },
  mermaid: {},
  mermaidPlugin: { class: 'diagram' }
}))
