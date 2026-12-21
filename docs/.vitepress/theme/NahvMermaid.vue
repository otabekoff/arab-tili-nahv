<template>
  <div :class="props.class" :data-state="state" v-html="svg"></div>
</template>

<script setup>
// Draws a mermaid diagram in the site's own colours, for light and dark.
// Replaces the plugin's component: renders one at a time with a fresh id,
// and redraws only when the theme really changes (no "Syntax error" flash).
import { onMounted, onUnmounted, ref } from 'vue'

const props = defineProps({
  graph: { type: String, required: true },
  id: { type: String, required: true },
  class: { type: String, default: 'mermaid' }
})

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
    fontFamily: "'Onest Variable', Onest, system-ui, sans-serif",
    fontSize: '14px',
    background: bg,
    mainBkg: soft,
    primaryColor: soft,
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

// question boxes: a flat hexagon instead of a tall diamond, so diagrams stay short
const shape = g => g.replace(/([A-Za-z0-9_]+)\{(?!\{)([^{}]*)\}(?!\})/g, '$1{{$2}}')

async function draw () {
  const dark = document.documentElement.classList.contains('dark')
  if (dark === lastDark) return
  lastDark = dark
  const mine = ++run
  const queue = (globalThis.__nahvMermaidQueue || Promise.resolve()).then(async () => {
    if (mine !== run) return
    const { default: mermaid } = await import('mermaid')
    const src = shape(decodeURIComponent(props.graph))
    const across = /^\s*(flowchart|graph)\s+(LR|RL)/m.test(src)
    mermaid.initialize({
      startOnLoad: false,
      securityLevel: 'strict',
      suppressErrorRendering: true,
      theme: 'base',
      darkMode: dark,
      themeVariables: themeVariables(),
      flowchart: { htmlLabels: true, curve: across ? 'basis' : 'linear', padding: 10, nodeSpacing: 28, rankSpacing: across ? 48 : 40, wrappingWidth: 150, diagramPadding: 4, useMaxWidth: true }
    })
    try {
      // the first parse on a page can fail while mermaid loads its parts:
      // try a few times quietly instead of showing mermaid's error picture
      let ok = false
      for (let k = 0; k < 4 && !ok; k++) {
        ok = await mermaid.parse(src, { suppressErrors: true })
        if (!ok) await new Promise(r => setTimeout(r, 250 * (k + 1)))
      }
      if (!ok) throw new Error('parse')
      const { svg: out } = await mermaid.render(`${props.id}-${mine}-${Date.now()}`, src)
      if (mine === run) { svg.value = out; state.value = 'ready' }
    } catch (e) {
      if (mine === run) { svg.value = '<p class="mermaid-error">Diagrammani chizib bo\'lmadi.</p>'; state.value = 'error' }
    }
  }).catch(() => {})
  globalThis.__nahvMermaidQueue = queue
  await queue
}

onMounted(async () => {
  await document.fonts?.ready
  observer = new MutationObserver(() => draw())
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
  await draw()
})

onUnmounted(() => observer && observer.disconnect())
</script>
