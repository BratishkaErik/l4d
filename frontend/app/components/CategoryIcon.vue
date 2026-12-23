<script setup lang="ts">
import type { FoodCategory } from '~/types/api'
import { CATEGORY_MAP, ICONIFY_BASE } from '~/config/constants'

const props = withDefaults(defineProps<{
  category: FoodCategory
  /** Опциональное название продукта для подбора более точной иконки */
  name?: string
  /** Размер контейнера (px) */
  size?: number
  /** Показывать ли цветную подложку */
  framed?: boolean
}>(), {
  name: '',
  size: 38,
  framed: true,
})

const failed = ref(false)

const meta = computed(() => CATEGORY_MAP[props.category] ?? CATEGORY_MAP.OTHER)

/**
 * Подбирает более точную иконку из набора Fluent Emoji Flat по названию продукта,
 * иначе использует иконку категории.
 */
const resolvedIconUrl = computed(() => {
  const n = (props.name || '').toLowerCase()
  if (n.includes('песто') || n.includes('паста') || n.includes('спагетти') || n.includes('макарон') || n.includes('лапш')) {
    return `${ICONIFY_BASE}/spaghetti.svg`
  }
  if (n.includes('пельмен') || n.includes('мант') || n.includes('варен') || n.includes('хинкал')) {
    return `${ICONIFY_BASE}/dumpling.svg`
  }
  if (n.includes('куриц') || n.includes('курин') || n.includes('филе') || n.includes('окороч')) {
    return `${ICONIFY_BASE}/poultry-leg.svg`
  }
  if (n.includes('сыр') || n.includes('моцарелл') || n.includes('пармезан')) {
    return `${ICONIFY_BASE}/cheese-wedge.svg`
  }
  if (n.includes('авокадо')) {
    return `${ICONIFY_BASE}/avocado.svg`
  }
  if (n.includes('помидор') || n.includes('томат') || n.includes('черри')) {
    return `${ICONIFY_BASE}/tomato.svg`
  }
  if (n.includes('огурец') || n.includes('огурц')) {
    return `${ICONIFY_BASE}/cucumber.svg`
  }
  if (n.includes('банан')) {
    return `${ICONIFY_BASE}/banana.svg`
  }
  if (n.includes('яйц')) {
    return `${ICONIFY_BASE}/egg.svg`
  }
  if (n.includes('лепёш') || n.includes('лепеш') || n.includes('баурсак') || n.includes('лаваш') || n.includes('нан')) {
    return `${ICONIFY_BASE}/flatbread.svg`
  }
  if (n.includes('масл')) {
    return `${ICONIFY_BASE}/butter.svg`
  }
  if (n.includes('кофе') || n.includes('чай')) {
    return `${ICONIFY_BASE}/hot-beverage.svg`
  }
  if (n.includes('печень') || n.includes('куки')) {
    return `${ICONIFY_BASE}/cookie.svg`
  }
  if (n.includes('творог') || n.includes('йогурт')) {
    return `${ICONIFY_BASE}/bowl-with-spoon.svg`
  }
  if (n.includes('зелен') || n.includes('салат') || n.includes('шпинат')) {
    return `${ICONIFY_BASE}/leafy-green.svg`
  }
  return meta.value.iconUrl
})

watch(resolvedIconUrl, () => {
  failed.value = false
})

const imgSize = computed(() => Math.round(props.size * (props.framed ? 0.62 : 0.92)))
</script>

<template>
  <span
    class="cat-icon"
    :class="{ 'cat-icon-framed': framed }"
    :style="framed ? { width: `${size}px`, height: `${size}px`, background: meta.bg } : { width: `${size}px`, height: `${size}px` }"
    :title="meta.label"
  >
    <img
      v-if="!failed"
      :src="resolvedIconUrl"
      :width="imgSize"
      :height="imgSize"
      :alt="meta.label"
      loading="lazy"
      decoding="async"
      @error="failed = true"
    >
    <!-- Резервный SVG на случай отсутствия интернета -->
    <svg
      v-else
      :width="imgSize"
      :height="imgSize"
      viewBox="0 0 24 24"
      fill="none"
      :stroke="meta.color"
      stroke-width="2"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="8" />
      <path d="M9 12h6" />
      <path d="M12 9v6" />
    </svg>
  </span>
</template>

<style scoped>
.cat-icon {
  display: inline-grid;
  place-items: center;
  flex-shrink: 0;
  line-height: 1;
}

.cat-icon-framed {
  border-radius: 10px;
}

.cat-icon img {
  display: block;
  object-fit: contain;
}
</style>
