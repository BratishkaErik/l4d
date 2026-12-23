<script setup lang="ts">
import type { FoodCategory } from '~/types/api'
import { CATEGORY_MAP } from '~/config/constants'
import { formatNumber, formatPrice, formatShortDate } from '~/utils/format'
import { calcMacroPercents } from '~/utils/nutrition'

const fridge = useFridge()
const toasts = useToasts()

const summary = computed(() => fridge.summary.value)

const donutData = computed(() => {
  const total = Math.max(1, summary.value.totalItems)
  const r = 52
  const c = 2 * Math.PI * r
  const expiredLen = (summary.value.expiredCount / total) * c
  const soonLen = (summary.value.expiringSoonCount / total) * c
  const freshLen = (summary.value.freshCount / total) * c
  return {
    circumference: c,
    expiredLen,
    soonLen,
    freshLen,
    expiredOffset: 0,
    soonOffset: -expiredLen,
    freshOffset: -(expiredLen + soonLen),
  }
})

const categoryStats = computed(() => {
  const map = new Map<FoodCategory, { count: number; value: number; calories: number }>()
  for (const item of fridge.enrichedItems.value) {
    const prev = map.get(item.category) ?? { count: 0, value: 0, calories: 0 }
    prev.count += 1
    prev.value += item.remainingValue
    prev.calories += item.totalNutrition.caloriesKcal
    map.set(item.category, prev)
  }
  const totalValue = Math.max(1, summary.value.totalValue)
  return [...map.entries()]
    .map(([category, stats]) => ({
      category,
      meta: CATEGORY_MAP[category] ?? CATEGORY_MAP.OTHER,
      ...stats,
      share: Math.round((stats.value / totalValue) * 100),
    }))
    .sort((a, b) => b.value - a.value)
})

const macroPercents = computed(() =>
  calcMacroPercents({
    caloriesKcal: summary.value.totalCaloriesKcal,
    proteinG: summary.value.totalProteinG,
    fatG: summary.value.totalFatG,
    carbsG: summary.value.totalCarbsG,
  }),
)

const urgentItems = computed(() =>
  fridge.enrichedItems.value
    .filter(i => i.status === 'EXPIRED' || i.status === 'EXPIRING_SOON')
    .sort((a, b) => a.daysLeft - b.daysLeft),
)

const daysOfFood = computed(() => {
  const goal = Math.max(500, fridge.settings.value.dailyCalorieGoal || 2200)
  return Math.round((summary.value.totalCaloriesKcal / goal) * 10) / 10
})

async function downloadExport() {
  if (!import.meta.client) return
  try {
    const bundle = await fridge.exportData()
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `l4d-fridge-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toasts.success('Экспорт готов', 'JSON-файл сохранён на устройство')
  }
  catch (err) {
    toasts.error('Ошибка экспорта', err instanceof Error ? err.message : undefined)
  }
}
</script>

<template>
  <div class="analytics-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">Сводка и аналитика</h1>
        <p class="page-subtitle">
          Распределение свежести, стоимость по категориям и запас калорий на несколько дней.
        </p>
      </div>
      <button type="button" class="btn btn-secondary" @click="downloadExport">
        Экспорт JSON
      </button>
    </div>

    <div class="analytics-grid">
      <!-- Кольцевая диаграмма свежести -->
      <section class="card card-pad">
        <h2 class="section-title">Состояние продуктов</h2>
        <div class="donut-layout">
          <div class="donut-wrap">
            <svg viewBox="0 0 140 140" class="donut-svg" aria-label="Диаграмма свежести">
              <circle cx="70" cy="70" r="52" fill="none" stroke="#e9efeb" stroke-width="18" />
              <circle
                v-if="summary.expiredCount > 0"
                cx="70" cy="70" r="52"
                fill="none"
                stroke="var(--danger)"
                stroke-width="18"
                :stroke-dasharray="`${donutData.expiredLen} ${donutData.circumference}`"
                :stroke-dashoffset="donutData.expiredOffset"
                transform="rotate(-90 70 70)"
              />
              <circle
                v-if="summary.expiringSoonCount > 0"
                cx="70" cy="70" r="52"
                fill="none"
                stroke="var(--warn)"
                stroke-width="18"
                :stroke-dasharray="`${donutData.soonLen} ${donutData.circumference}`"
                :stroke-dashoffset="donutData.soonOffset"
                transform="rotate(-90 70 70)"
              />
              <circle
                v-if="summary.freshCount > 0"
                cx="70" cy="70" r="52"
                fill="none"
                stroke="var(--fresh)"
                stroke-width="18"
                :stroke-dasharray="`${donutData.freshLen} ${donutData.circumference}`"
                :stroke-dashoffset="donutData.freshOffset"
                transform="rotate(-90 70 70)"
              />
            </svg>
            <div class="donut-center">
              <strong class="tabular">{{ summary.totalItems }}</strong>
              <span>всего</span>
            </div>
          </div>

          <div class="donut-legend tabular">
            <div class="legend-row">
              <span class="dot dot-r" />
              <span>Красные (просрочено / сегодня)</span>
              <strong>{{ summary.expiredCount }}</strong>
            </div>
            <div class="legend-row">
              <span class="dot dot-y" />
              <span>Жёлтые (скоро истекут)</span>
              <strong>{{ summary.expiringSoonCount }}</strong>
            </div>
            <div class="legend-row">
              <span class="dot dot-g" />
              <span>Зелёные (свежие)</span>
              <strong>{{ summary.freshCount }}</strong>
            </div>
            <div class="legend-divider" />
            <div class="legend-row">
              <span>Общая стоимость</span>
              <strong>{{ formatPrice(summary.totalValue, summary.currency) }}</strong>
            </div>
            <div class="legend-row">
              <span>Сумма под риском</span>
              <strong style="color: var(--danger-strong)">{{ formatPrice(summary.atRiskValue, summary.currency) }}</strong>
            </div>
          </div>
        </div>
      </section>

      <!-- Баланс КБЖУ -->
      <section class="card card-pad">
        <h2 class="section-title">Энергетический запас (КБЖУ)</h2>
        <div class="kcal-hero tabular">
          <div>
            <span class="kcal-num">{{ formatNumber(summary.totalCaloriesKcal, 0) }}</span>
            <span class="kcal-label"> ккал всего</span>
          </div>
          <span class="badge badge-accent">
            ≈ {{ formatNumber(daysOfFood, 1) }} дн. рациона ({{ formatNumber(fridge.settings.value.dailyCalorieGoal, 0) }} ккал/д)
          </span>
        </div>

        <div class="macro-bar-lg">
          <span class="m-p" :style="{ width: `${macroPercents.protein}%` }" />
          <span class="m-f" :style="{ width: `${macroPercents.fat}%` }" />
          <span class="m-c" :style="{ width: `${macroPercents.carbs}%` }" />
        </div>

        <div class="macro-cards tabular">
          <div class="macro-card mc-p">
            <small>Белки</small>
            <strong>{{ formatNumber(summary.totalProteinG, 1) }} г</strong>
            <span>{{ macroPercents.protein }}% калорий</span>
          </div>
          <div class="macro-card mc-f">
            <small>Жиры</small>
            <strong>{{ formatNumber(summary.totalFatG, 1) }} г</strong>
            <span>{{ macroPercents.fat }}% калорий</span>
          </div>
          <div class="macro-card mc-c">
            <small>Углеводы</small>
            <strong>{{ formatNumber(summary.totalCarbsG, 1) }} г</strong>
            <span>{{ macroPercents.carbs }}% калорий</span>
          </div>
        </div>
      </section>
    </div>

    <div class="analytics-grid">
      <!-- Стоимость по категориям -->
      <section class="card card-pad">
        <h2 class="section-title">Стоимость по категориям</h2>
        <div v-if="categoryStats.length === 0" class="muted-empty">Нет данных</div>
        <div v-else class="cat-bars tabular">
          <div v-for="row in categoryStats" :key="row.category" class="cat-bar-row">
            <div class="cat-bar-head">
              <span class="cat-bar-label">
                <CategoryIcon :category="row.category" :size="20" :framed="false" />
                <span>{{ row.meta.label }} ({{ row.count }})</span>
              </span>
              <strong>{{ formatPrice(row.value, summary.currency) }} · {{ row.share }}%</strong>
            </div>
            <div class="progress-track">
              <div
                class="progress-fill"
                :style="{ width: `${Math.max(4, row.share)}%`, background: row.meta.color }"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- Съесть в первую очередь -->
      <section class="card card-pad">
        <h2 class="section-title">Съесть в первую очередь</h2>
        <div v-if="urgentItems.length === 0" class="muted-empty">
          Отлично! Нет просроченных или скоропортящихся продуктов.
        </div>
        <div v-else class="urgent-list">
          <div v-for="item in urgentItems" :key="item.id" class="urgent-row">
            <div class="urgent-left">
              <CategoryIcon :category="item.category" :name="item.name" :size="32" />
              <div>
                <strong>{{ item.name }}</strong>
                <small class="tabular">до {{ formatShortDate(item.expiresAt) }} · {{ formatPrice(item.remainingValue, item.currency) }}</small>
              </div>
            </div>
            <StatusBadge :status="item.status" :label="item.statusLabel" />
          </div>
        </div>
      </section>
    </div>

    <!-- Калькулятор нормы КБЖУ на человека -->
    <NutritionCalculatorWidget :default-expanded="true" :collapsible="false" />
  </div>
</template>

<style scoped>
.analytics-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.analytics-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.donut-layout {
  display: flex;
  align-items: center;
  gap: 24px;
  flex-wrap: wrap;
}

.donut-wrap {
  position: relative;
  width: 148px;
  height: 148px;
  flex-shrink: 0;
}

.donut-svg {
  width: 100%;
  height: 100%;
}

.donut-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.donut-center strong {
  font-size: 28px;
  line-height: 1;
}

.donut-center span {
  font-size: 12px;
  color: var(--text-muted);
}

.donut-legend {
  flex: 1 1 200px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.legend-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.legend-row strong {
  margin-left: auto;
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.dot-r { background: var(--danger); }
.dot-y { background: var(--warn); }
.dot-g { background: var(--fresh); }

.legend-divider {
  height: 1px;
  background: var(--border);
  margin: 4px 0;
}

.kcal-hero {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 14px;
}

.kcal-num {
  font-size: 32px;
  font-weight: 750;
  color: var(--kcal-color);
  letter-spacing: -0.025em;
}

.kcal-label {
  font-size: 14px;
  color: var(--text-secondary);
}

.macro-bar-lg {
  display: flex;
  height: 12px;
  border-radius: var(--radius-full);
  overflow: hidden;
  background: #e9efeb;
  margin-bottom: 16px;
}

.m-p { background: var(--protein-color); }
.m-f { background: var(--warn); }
.m-c { background: var(--fresh); }

.macro-cards {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.macro-card {
  padding: 12px;
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.macro-card small {
  font-size: 11.5px;
  font-weight: 600;
}

.macro-card strong {
  font-size: 18px;
}

.macro-card span {
  font-size: 11px;
  opacity: 0.85;
}

.mc-p {
  background: #eff6ff;
  color: #1d4ed8;
}

.mc-f {
  background: #fffbeb;
  color: #b45309;
}

.mc-c {
  background: #f0fdf4;
  color: #15803d;
}

.cat-bars {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cat-bar-row {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.cat-bar-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.cat-bar-label {
  display: inline-flex;
  align-items: center;
  gap: 7px;
}

.urgent-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.urgent-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background: var(--surface-muted);
  border: 1px solid var(--border);
}

.urgent-left {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.urgent-left strong {
  display: block;
  font-size: 13.5px;
}

.urgent-left small {
  display: block;
  font-size: 11.5px;
  color: var(--text-muted);
}

.muted-empty {
  color: var(--text-muted);
  font-size: 13px;
  padding: 18px 0;
}

@media (max-width: 860px) {
  .analytics-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 560px) {
  .donut-layout {
    justify-content: center;
  }
  .macro-cards {
    grid-template-columns: 1fr;
  }
  .kcal-num {
    font-size: 26px;
  }
}
</style>
