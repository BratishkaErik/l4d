<script setup lang="ts">
import type { FridgeItemView } from '~/types/domain'
import { CATEGORY_MAP, UNIT_MAP, ZONE_MAP } from '~/config/constants'
import { formatNumber, formatPrice, formatQuantity, formatShortDate } from '~/utils/format'
import { formatNutritionBasisLabel } from '~/utils/nutrition'

const props = defineProps<{
  item: FridgeItemView
}>()

const emit = defineEmits<{
  edit: [item: FridgeItemView]
  delete: [item: FridgeItemView]
  consumeStep: [item: FridgeItemView, amount: number]
  consumeAll: [item: FridgeItemView]
}>()

const category = computed(() => CATEGORY_MAP[props.item.category] ?? CATEGORY_MAP.OTHER)
const zone = computed(() => ZONE_MAP[props.item.zone] ?? ZONE_MAP.MAIN)
const unit = computed(() => UNIT_MAP[props.item.unit])

const barColor = computed(() => {
  if (props.item.status === 'EXPIRED') return 'var(--danger)'
  if (props.item.status === 'EXPIRING_SOON') return 'var(--warn)'
  return 'var(--fresh)'
})

const basisText = computed(() => formatNutritionBasisLabel(props.item.nutritionBasis, props.item.unit))
</script>

<template>
  <article
    class="item-card card"
    :class="`status-${item.status.toLowerCase()}`"
  >
    <div class="item-top">
      <div class="item-identity">
        <CategoryIcon :category="item.category" :name="item.name" :size="38" />
        <div class="item-titles">
          <h3 class="item-name">{{ item.name }}</h3>
          <p class="item-meta">
            <span v-if="item.brand">{{ item.brand }} · </span>
            <span>{{ category.shortLabel }}</span>
            <span> · {{ zone.shortLabel }}</span>
          </p>
        </div>
      </div>

      <StatusBadge :status="item.status" :label="item.statusLabel" />
    </div>

    <div class="expiry-block">
      <div class="expiry-row">
        <span class="expiry-date tabular">
          До <strong>{{ formatShortDate(item.expiresAt) }}</strong>
        </span>
        <span v-if="item.openedAt" class="opened-tag">
          Вскрыто {{ formatShortDate(item.openedAt) }}
        </span>
      </div>
      <div class="progress-track">
        <div
          class="progress-fill"
          :style="{ width: `${item.freshnessProgress}%`, background: barColor }"
        />
      </div>
    </div>

    <div class="metrics-row">
      <div class="metric-box">
        <span class="metric-label">Остаток</span>
        <div class="qty-control">
          <button
            type="button"
            class="qty-btn"
            :title="`Списать ${unit.step} ${unit.shortLabel}`"
            @click="emit('consumeStep', item, unit.step)"
          >
            −
          </button>
          <strong class="tabular">{{ formatQuantity(item.quantity, item.unit) }}</strong>
          <button
            type="button"
            class="qty-btn"
            :title="`Прибавить ${unit.step} ${unit.shortLabel}`"
            @click="emit('consumeStep', item, -unit.step)"
          >
            +
          </button>
        </div>
      </div>

      <div class="metric-box metric-price">
        <span class="metric-label">Цена остатка</span>
        <strong class="tabular price-value">
          {{ formatPrice(item.remainingValue, item.currency) }}
        </strong>
        <small v-if="item.unitPriceLabel" class="metric-sub tabular">
          {{ item.unitPriceLabel }}
        </small>
      </div>
    </div>

    <div class="nutrition-panel">
      <div class="nutrition-header">
        <span class="kcal-total tabular">
          {{ formatNumber(item.totalNutrition.caloriesKcal, 0) }} ккал
        </span>
        <span class="nutrition-basis">
          всего ({{ formatNumber(item.nutrition.caloriesKcal, 0) }} ккал {{ basisText }})
        </span>
      </div>
      <div class="macro-chips tabular">
        <span class="macro-chip macro-p">Б {{ formatNumber(item.totalNutrition.proteinG, 1) }}г</span>
        <span class="macro-chip macro-f">Ж {{ formatNumber(item.totalNutrition.fatG, 1) }}г</span>
        <span class="macro-chip macro-c">У {{ formatNumber(item.totalNutrition.carbsG, 1) }}г</span>
      </div>
    </div>

    <p v-if="item.notes" class="item-notes">
      {{ item.notes }}
    </p>

    <div class="item-actions">
      <button
        type="button"
        class="btn btn-secondary btn-sm action-grow"
        @click="emit('consumeAll', item)"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
        Съедено
      </button>
      <button
        type="button"
        class="btn btn-ghost btn-sm btn-icon"
        title="Редактировать"
        aria-label="Редактировать"
        @click="emit('edit', item)"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.121 2.121 0 1 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      </button>
      <button
        type="button"
        class="btn btn-ghost btn-sm btn-icon delete-btn"
        title="Удалить"
        aria-label="Удалить"
        @click="emit('delete', item)"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6" />
          <path d="M14 11v6" />
          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
        </svg>
      </button>
    </div>
  </article>
</template>

<style scoped>
.item-card {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 16px;
  overflow: hidden;
  transition: transform 0.14s ease, box-shadow 0.14s ease, border-color 0.14s ease;
}

.item-card::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
}

.item-card.status-expired {
  border-color: var(--danger-border);
  background: linear-gradient(180deg, #fffafa 0%, #ffffff 36%);
}

.item-card.status-expired::before {
  background: var(--danger);
}

.item-card.status-expiring_soon {
  border-color: var(--warn-border);
  background: linear-gradient(180deg, #fffdf5 0%, #ffffff 36%);
}

.item-card.status-expiring_soon::before {
  background: var(--warn);
}

.item-card.status-fresh::before {
  background: var(--fresh);
}

.item-card:hover {
  box-shadow: var(--shadow-sm);
  transform: translateY(-1px);
}

.item-top {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.item-identity {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  min-width: 0;
}

.item-emoji {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 19px;
  flex-shrink: 0;
}

.item-titles {
  min-width: 0;
}

.item-name {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.25;
  overflow: hidden;
  text-overflow: ellipsis;
}

.item-meta {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--text-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.expiry-block {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.expiry-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font-size: 12.5px;
  color: var(--text-secondary);
}

.opened-tag {
  font-size: 11px;
  color: var(--text-muted);
}

.metrics-row {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.metric-box {
  padding: 9px 10px;
  border-radius: var(--radius-md);
  background: var(--surface-muted);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.metric-price {
  align-items: flex-end;
  text-align: right;
}

.metric-label {
  font-size: 11px;
  color: var(--text-muted);
  font-weight: 600;
}

.qty-control {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
}

.qty-btn {
  width: 22px;
  height: 22px;
  border-radius: 6px;
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text);
  display: grid;
  place-items: center;
  font-weight: 700;
  line-height: 1;
  padding: 0;
}

.qty-btn:hover {
  background: var(--surface-hover);
  border-color: var(--border-strong);
}

.price-value {
  font-size: 14.5px;
  font-weight: 750;
}

.metric-sub {
  font-size: 11px;
  color: var(--text-muted);
}

.nutrition-panel {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding-top: 2px;
}

.nutrition-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 6px;
  flex-wrap: wrap;
}

.kcal-total {
  font-size: 13.5px;
  font-weight: 700;
  color: var(--kcal-color);
}

.nutrition-basis {
  font-size: 11px;
  color: var(--text-muted);
}

.macro-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
}

.macro-chip {
  padding: 2px 7px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 600;
}

.macro-p {
  background: #eff6ff;
  color: var(--protein-color);
}

.macro-f {
  background: #fffbeb;
  color: var(--warn-strong);
}

.macro-c {
  background: #f0fdf4;
  color: var(--fresh-strong);
}

.item-notes {
  margin: 0;
  font-size: 12px;
  color: var(--text-secondary);
  background: var(--surface-muted);
  padding: 7px 10px;
  border-radius: var(--radius-sm);
}

.item-actions {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 6px;
  padding-top: 4px;
}

.action-grow {
  flex: 1;
}

.delete-btn:hover {
  color: var(--danger-strong);
  background: var(--danger-bg);
}

@media (max-width: 680px) {
  .qty-btn {
    width: 28px;
    height: 28px;
    border-radius: 8px;
    font-size: 15px;
  }

  .btn-icon {
    width: 36px;
    height: 36px;
  }
}
</style>
