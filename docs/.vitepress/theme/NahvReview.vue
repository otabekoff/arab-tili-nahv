<template>
  <div class="tk-form" ref="root" v-html="body"></div>
</template>

<script setup>
// The teacher's form. Drawing and behaviour: review-form.mjs.
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { withBase } from 'vitepress'
import { html, wire } from './review-form.mjs'

const props = defineProps({ payload: { type: String, required: true } })
const decode = b => {
  const bin = typeof atob === 'function' ? atob(b) : Buffer.from(b, 'base64').toString('binary')
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, c => c.charCodeAt(0))))
}
const data = decode(props.payload)
const body = html(data, withBase('/').replace(/\/$/, ''))
const root = ref(null)
let off
onMounted(() => { off = wire(root.value, data) })
onBeforeUnmount(() => off && off())
</script>
