<template>
  <span v-if="draft && tag" class="draft-tag">Qoralama</span>
  <aside v-else-if="draft" class="draft-note" aria-label="Qoralama nashr">
    <p><b>Qoralama nashr.</b> Kitobni hali nahv o'qituvchisi tekshirib chiqmagan. Tekshiruv kutayotgan {{ draft.count }} ta joy matnda raqam bilan belgilangan (masalan, №15).</p>
    <p><a :href="withBase('/tekshiruv')">Tekshiruv ro'yxatini ochish</a></p>
  </aside>
</template>

<script setup>
// The draft label. Turn it off with `draft: false` in config.mts.
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
defineProps({ tag: Boolean })
const { theme } = useData()
const draft = computed(() => theme.value.draft)
</script>
