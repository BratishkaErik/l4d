<script setup lang="ts">
import type { ExpiryStatus } from '~/types/api'

defineProps<{
  status: ExpiryStatus
  label: string
}>()
</script>

<template>
  <span
    class="badge"
    :class="{
      'badge-expired': status === 'EXPIRED',
      'badge-soon': status === 'EXPIRING_SOON',
      'badge-fresh': status === 'FRESH',
    }"
  >
    <span class="badge-dot" aria-hidden="true" />
    <span>{{ label }}</span>
  </span>
</template>
