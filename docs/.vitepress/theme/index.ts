import DefaultTheme from 'vitepress/theme'
import '@fontsource-variable/onest/wght.css'
import '@fontsource/amiri/arabic-400.css'
import '@fontsource/amiri/arabic-700.css'
import '@fontsource-variable/jetbrains-mono/wght.css'
import './tokens.css'
import './style.css'
import NahvMermaid from './NahvMermaid.vue'
import NahvQuiz from './NahvQuiz.vue'

export default {
  extends: DefaultTheme,
  enhanceApp ({ app }) {
    app.component('Mermaid', NahvMermaid)
    app.component('NahvQuiz', NahvQuiz)
  }
}
