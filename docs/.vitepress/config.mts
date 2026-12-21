import { defineConfig } from 'vitepress'
import { withMermaid } from 'vitepress-plugin-mermaid'
import arabicPlugin from './arabic.mjs'
import componentsPlugin from './components.mjs'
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
    ['meta', { name: 'theme-color', content: '#f4f3ef' }]
  ],
  markdown: {
    config: md => { md.use(arabicPlugin); md.use(componentsPlugin) }
  },
  themeConfig: {
    logo: { light: '/logo.svg', dark: '/logo-dark.svg', alt: '' },
    siteTitle: 'Nahv',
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
  mermaid: {
    theme: 'base',
    themeVariables: {
      fontFamily: "'Onest Variable', Onest, system-ui, sans-serif",
      fontSize: '14px',
      primaryColor: '#fdfcfa',
      primaryBorderColor: '#8b867c',
      primaryTextColor: '#1b1a17',
      secondaryColor: '#f2e9e0',
      tertiaryColor: '#efede7',
      lineColor: '#8b867c',
      textColor: '#1b1a17',
      edgeLabelBackground: '#fdfcfa',
      clusterBkg: '#f4f3ef',
      clusterBorder: '#e4e1d9'
    }
  },
  mermaidPlugin: { class: 'mermaid' }
}))
