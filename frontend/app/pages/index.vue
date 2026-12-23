<script setup lang="ts">
import type { ExpiryStatus, FoodCategory, StorageZone } from '~/types/api'
import type { FridgeItemView, ViewMode } from '~/types/domain'
import { CATEGORIES, STORAGE_KEYS, STORAGE_ZONES, ZONE_MAP } from '~/config/constants'
import { formatNumber, formatPrice, formatQuantity, formatShortDate, pluralizeItems } from '~/utils/format'
import { calcMacroPercents } from '~/utils/nutrition'

const fridge = useFridge()

const search = ref('')
const statusFilter = ref<'ALL' | ExpiryStatus>('ALL')
const categoryFilter = ref<'ALL' | FoodCategory>('ALL')
const zoneFilter = ref<'ALL' | StorageZone>('ALL')
const sortBy = ref<'expiresAt' | 'price' | 'calories' | 'name' | 'createdAt'>('expiresAt')
const sortDir = ref<'asc' | 'desc'>('asc')
const viewMode = ref<ViewMode>('grid')

onMounted(() => {
  const savedView = localStorage.getItem(STORAGE_KEYS.VIEW_MODE)
  if (savedView === 'grid' || savedView === 'table') {
    viewMode.value = savedView
  }
})

watch(viewMode, (mode) => {
  if (import.meta.client) {
    localStorage.setItem(STORAGE_KEYS.VIEW_MODE, mode)
  }
})

const filteredItems = computed<FridgeItemView[]>(() => {
  let list = [...fridge.enrichedItems.value]

  if (search.value.trim()) {
    const q = search.value.trim().toLowerCase()
    list = list.filter(
      i =>
        i.name.toLowerCase().includes(q)
        || (i.brand && i.brand.toLowerCase().includes(q))
        || (i.notes && i.notes.toLowerCase().includes(q)),
    )
  }

  if (statusFilter.value !== 'ALL') {
    list = list.filter(i => i.status === statusFilter.value)
  }

  if (categoryFilter.value !== 'ALL') {
    list = list.filter(i => i.category === categoryFilter.value)
  }

  if (zoneFilter.value !== 'ALL') {
    list = list.filter(i => i.zone === zoneFilter.value)
  }

  const dir = sortDir.value === 'desc' ? -1 : 1
  list.sort((a, b) => {
    if (sortBy.value === 'expiresAt') return (a.daysLeft - b.daysLeft) * dir
    if (sortBy.value === 'price') return (a.remainingValue - b.remainingValue) * dir
    if (sortBy.value === 'calories') return (a.totalNutrition.caloriesKcal - b.totalNutrition.caloriesKcal) * dir
    if (sortBy.value === 'createdAt') return a.createdAt.localeCompare(b.createdAt) * dir
    return a.name.localeCompare(b.name, 'ru') * dir
  })

  return list
})

const macroPercents = computed(() =>
  calcMacroPercents({
    caloriesKcal: fridge.summary.value.totalCaloriesKcal,
    proteinG: fridge.summary.value.totalProteinG,
    fatG: fridge.summary.value.totalFatG,
    carbsG: fridge.summary.value.totalCarbsG,
  }),
)

const hasActiveFilters = computed(() =>
  Boolean(
    search.value.trim()
    || statusFilter.value !== 'ALL'
    || categoryFilter.value !== 'ALL'
    || zoneFilter.value !== 'ALL',
  ),
)

function resetFilters() {
  search.value = ''
  statusFilter.value = 'ALL'
  categoryFilter.value = 'ALL'
  zoneFilter.value = 'ALL'
}

function toggleStatusCard(status: ExpiryStatus) {
  statusFilter.value = statusFilter.value === status ? 'ALL' : status
}

async function handleConsumeStep(item: FridgeItemView, deltaConsume: number) {
  if (deltaConsume > 0) {
    await fridge.consumeItem(item.id, { amount: deltaConsume, reason: 'EATEN' })
  }
  else {
    const nextQty = Math.round((item.quantity + Math.abs(deltaConsume)) * 100) / 100
    await fridge.updateItem(item.id, { quantity: nextQty })
  }
}

async function handleConsumeAll(item: FridgeItemView) {
  await fridge.consumeItem(item.id, { amount: item.quantity, reason: 'EATEN' })
}

async function handleDelete(item: FridgeItemView) {
  if (!import.meta.client) return
  if (window.confirm(`Удалить «${item.name}» из холодильника?`)) {
    await fridge.deleteItem(item.id)
  }
}
</script>

<template>
  <div class="fridge-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">Мой холодильник</h1>
        <p class="page-subtitle">
          {{ fridge.summary.value.totalItems }} {{ pluralizeItems(fridge.summary.value.totalItems) }} ·
          порог: красный ≤ {{ fridge.settings.value.dangerThresholdDays }} дн., жёлтый ≤ {{ fridge.settings.value.warningThresholdDays }} дн.
        </p>
      </div>
      <div class="head-actions">
        <NuxtLink to="/catalog" class="btn btn-secondary">
          Каталог ({{ fridge.templates.value.length }})
        </NuxtLink>
        <button type="button" class="btn btn-primary" @click="fridge.openAddModal()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round">
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          Добавить продукт
        </button>
      </div>
    </div>

    <!-- KPI сводка -->
    <section class="kpi-grid" aria-label="Сводка по холодильнику">
      <div class="kpi-card card">
        <span class="kpi-label">Статус свежести</span>
        <div class="kpi-main tabular">{{ fridge.summary.value.totalItems }}</div>
        <div class="kpi-status-dots tabular">
          <button type="button" class="status-pill pill-r" @click="toggleStatusCard('EXPIRED')">
            <span class="dot" /> {{ fridge.summary.value.expiredCount }}
          </button>
          <button type="button" class="status-pill pill-y" @click="toggleStatusCard('EXPIRING_SOON')">
            <span class="dot" /> {{ fridge.summary.value.expiringSoonCount }}
          </button>
          <button type="button" class="status-pill pill-g" @click="toggleStatusCard('FRESH')">
            <span class="dot" /> {{ fridge.summary.value.freshCount }}
          </button>
        </div>
      </div>

      <div class="kpi-card card">
        <span class="kpi-label">Стоимость запасов</span>
        <div class="kpi-main tabular">
          {{ formatPrice(fridge.summary.value.totalValue, fridge.summary.value.currency) }}
        </div>
        <p class="kpi-sub tabular">
          <template v-if="fridge.summary.value.atRiskValue > 0">
            Под риском:
            <strong class="risk-value">
              {{ formatPrice(fridge.summary.value.atRiskValue, fridge.summary.value.currency) }}
            </strong>
          </template>
          <template v-else>
            Всё свежее, потерь нет
          </template>
        </p>
      </div>

      <div class="kpi-card card">
        <span class="kpi-label">Запас КБЖУ</span>
        <div class="kpi-main tabular">
          {{ formatNumber(fridge.summary.value.totalCaloriesKcal, 0) }} <span class="kpi-unit">ккал</span>
        </div>
        <div class="kpi-macro-bar" aria-hidden="true">
          <span class="bar-p" :style="{ width: `${macroPercents.protein}%` }" />
          <span class="bar-f" :style="{ width: `${macroPercents.fat}%` }" />
          <span class="bar-c" :style="{ width: `${macroPercents.carbs}%` }" />
        </div>
        <p class="kpi-sub tabular">
          Б {{ formatNumber(fridge.summary.value.totalProteinG, 0) }} ·
          Ж {{ formatNumber(fridge.summary.value.totalFatG, 0) }} ·
          У {{ formatNumber(fridge.summary.value.totalCarbsG, 0) }} г
        </p>
      </div>

      <button
        type="button"
        class="kpi-card card kpi-attention"
        :class="{
          'attn-danger': fridge.summary.value.expiredCount > 0,
          'attn-warn': fridge.summary.value.expiredCount === 0 && fridge.summary.value.expiringSoonCount > 0,
          'attn-ok': fridge.summary.value.expiredCount === 0 && fridge.summary.value.expiringSoonCount === 0,
        }"
        @click="statusFilter = fridge.summary.value.expiredCount > 0 ? 'EXPIRED' : (fridge.summary.value.expiringSoonCount > 0 ? 'EXPIRING_SOON' : 'ALL')"
      >
        <span class="kpi-label">Требуют внимания</span>
        <div class="kpi-main tabular">
          {{ fridge.summary.value.expiredCount + fridge.summary.value.expiringSoonCount }}
        </div>
        <p class="kpi-sub">
          <template v-if="fridge.summary.value.expiredCount > 0">
            Просрочено/сегодня: {{ fridge.summary.value.expiredCount }} — показать →
          </template>
          <template v-else-if="fridge.summary.value.expiringSoonCount > 0">
            Скоро истекут — показать →
          </template>
          <template v-else>
            Отлично! Все продукты свежие
          </template>
        </p>
      </button>
    </section>

    <!-- Калькулятор нормы КБЖУ на человека -->
    <NutritionCalculatorWidget :default-expanded="false" />

    <!-- Панель фильтров -->
    <section class="toolbar card">
      <div class="status-tabs" role="tablist" aria-label="Фильтр по сроку годности">
        <button
          type="button"
          class="tab-btn"
          :class="{ active: statusFilter === 'ALL' }"
          @click="statusFilter = 'ALL'"
        >
          Все <span class="tab-count tabular">{{ fridge.summary.value.totalItems }}</span>
        </button>
        <button
          type="button"
          class="tab-btn tab-danger"
          :class="{ active: statusFilter === 'EXPIRED' }"
          @click="statusFilter = 'EXPIRED'"
        >
          <span class="tab-dot dot-r" />
          Красные <span class="tab-count tabular">{{ fridge.summary.value.expiredCount }}</span>
        </button>
        <button
          type="button"
          class="tab-btn tab-warn"
          :class="{ active: statusFilter === 'EXPIRING_SOON' }"
          @click="statusFilter = 'EXPIRING_SOON'"
        >
          <span class="tab-dot dot-y" />
          Жёлтые <span class="tab-count tabular">{{ fridge.summary.value.expiringSoonCount }}</span>
        </button>
        <button
          type="button"
          class="tab-btn tab-fresh"
          :class="{ active: statusFilter === 'FRESH' }"
          @click="statusFilter = 'FRESH'"
        >
          <span class="tab-dot dot-g" />
          Зелёные <span class="tab-count tabular">{{ fridge.summary.value.freshCount }}</span>
        </button>
      </div>

      <div class="filters-row">
        <div class="search-wrap">
          <svg class="search-icon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>
          <input
            v-model="search"
            type="search"
            class="input search-input"
            placeholder="Поиск по названию, бренду, заметке…"
          >
        </div>

        <select v-model="categoryFilter" class="select filter-select" aria-label="Категория">
          <option value="ALL">Все категории</option>
          <option v-for="c in CATEGORIES" :key="c.value" :value="c.value">
            {{ c.label }}
          </option>
        </select>

        <select v-model="zoneFilter" class="select filter-select" aria-label="Зона хранения">
          <option value="ALL">Все зоны</option>
          <option v-for="z in STORAGE_ZONES" :key="z.value" :value="z.value">
            {{ z.label }}
          </option>
        </select>

        <div class="sort-group">
          <select v-model="sortBy" class="select filter-select" aria-label="Сортировка">
            <option value="expiresAt">По сроку годности</option>
            <option value="price">По цене</option>
            <option value="calories">По калориям</option>
            <option value="name">По названию</option>
            <option value="createdAt">По добавлению</option>
          </select>
          <button
            type="button"
            class="btn btn-secondary btn-icon"
            :title="sortDir === 'asc' ? 'По возрастанию' : 'По убыванию'"
            @click="sortDir = sortDir === 'asc' ? 'desc' : 'asc'"
          >
            {{ sortDir === 'asc' ? '↑' : '↓' }}
          </button>
        </div>

        <div class="view-toggle" role="group" aria-label="Вид списка">
          <button
            type="button"
            class="view-btn"
            :class="{ active: viewMode === 'grid' }"
            title="Карточки"
            @click="viewMode = 'grid'"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
            </svg>
          </button>
          <button
            type="button"
            class="view-btn"
            :class="{ active: viewMode === 'table' }"
            title="Таблица"
            @click="viewMode = 'table'"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>
        </div>
      </div>
    </section>

    <!-- Состояние загрузки -->
    <div v-if="fridge.loading.value && !fridge.initialized.value" class="items-grid">
      <div v-for="n in 6" :key="n" class="skeleton" style="height: 240px" />
    </div>

    <!-- Ошибка API -->
    <div v-else-if="fridge.error.value && fridge.items.value.length === 0" class="empty-state">
      <div class="empty-state-icon">⚠️</div>
      <h3>Не удалось загрузить холодильник</h3>
      <p>{{ fridge.error.value }}</p>
      <div class="empty-actions">
        <button type="button" class="btn btn-primary" @click="fridge.loadAll(true)">Повторить</button>
        <NuxtLink to="/settings" class="btn btn-secondary">Проверить настройки API</NuxtLink>
      </div>
    </div>

    <!-- Пустой список -->
    <div v-else-if="filteredItems.length === 0" class="empty-state">
      <div class="empty-state-icon">{{ hasActiveFilters ? '🔍' : '🧊' }}</div>
      <h3>{{ hasActiveFilters ? 'Ничего не найдено' : 'Холодильник пока пуст' }}</h3>
      <p>
        {{
          hasActiveFilters
            ? 'Попробуйте изменить фильтры или сбросить поисковый запрос.'
            : 'Добавьте первый продукт — приложение запомнит его КБЖУ, цену и подсветит срок годности.'
        }}
      </p>
      <button v-if="hasActiveFilters" type="button" class="btn btn-secondary" @click="resetFilters">
        Сбросить фильтры
      </button>
      <button v-else type="button" class="btn btn-primary" @click="fridge.openAddModal()">
        + Добавить продукт
      </button>
    </div>

    <!-- Карточки -->
    <section v-else-if="viewMode === 'grid'" class="items-grid">
      <FridgeItemCard
        v-for="item in filteredItems"
        :key="item.id"
        :item="item"
        @edit="fridge.openEditModal"
        @delete="handleDelete"
        @consume-step="handleConsumeStep"
        @consume-all="handleConsumeAll"
      />
    </section>

    <!-- Табличный вид -->
    <section v-else class="card table-wrap">
      <table class="data-table">
        <thead>
          <tr>
            <th>Продукт</th>
            <th>Статус</th>
            <th>Годен до</th>
            <th>Остаток</th>
            <th>КБЖУ (всего)</th>
            <th>Цена</th>
            <th style="text-align: right">Действия</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="item in filteredItems"
            :key="item.id"
            :class="{
              'row-expired': item.status === 'EXPIRED',
              'row-soon': item.status === 'EXPIRING_SOON',
              'row-fresh': item.status === 'FRESH',
            }"
          >
            <td>
              <div class="tbl-product">
                <CategoryIcon :category="item.category" :name="item.name" :size="30" />
                <div>
                  <strong>{{ item.name }}</strong>
                  <div class="tbl-sub">
                    {{ item.brand ? `${item.brand} · ` : '' }}{{ (ZONE_MAP[item.zone] ?? ZONE_MAP.MAIN).label }}
                  </div>
                </div>
              </div>
            </td>
            <td>
              <StatusBadge :status="item.status" :label="item.statusLabel" />
            </td>
            <td class="tabular">{{ formatShortDate(item.expiresAt) }}</td>
            <td class="tabular">{{ formatQuantity(item.quantity, item.unit) }}</td>
            <td class="tabular">
              <strong style="color: var(--kcal-color)">{{ formatNumber(item.totalNutrition.caloriesKcal, 0) }} ккал</strong>
              <div class="tbl-sub">
                Б {{ formatNumber(item.totalNutrition.proteinG, 1) }} ·
                Ж {{ formatNumber(item.totalNutrition.fatG, 1) }} ·
                У {{ formatNumber(item.totalNutrition.carbsG, 1) }}
              </div>
            </td>
            <td class="tabular">
              <strong>{{ formatPrice(item.remainingValue, item.currency) }}</strong>
              <div v-if="item.unitPriceLabel" class="tbl-sub">{{ item.unitPriceLabel }}</div>
            </td>
            <td>
              <div class="tbl-actions">
                <button type="button" class="btn btn-secondary btn-sm" @click="handleConsumeAll(item)">
                  Съел
                </button>
                <button type="button" class="btn btn-ghost btn-sm" @click="fridge.openEditModal(item)">
                  Изм.
                </button>
                <button type="button" class="btn btn-ghost btn-sm delete-text" @click="handleDelete(item)">
                  ×
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </section>
  </div>
</template>

<style scoped>
.fridge-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.head-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.kpi-card {
  padding: 16px 18px;
  display: flex;
  flex-direction: column;
  gap: 6px;
  text-align: left;
}

.kpi-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--text-muted);
}

.kpi-main {
  font-size: 26px;
  font-weight: 750;
  letter-spacing: -0.025em;
  line-height: 1.1;
}

.kpi-unit {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-muted);
}

.kpi-sub {
  margin: 0;
  font-size: 12px;
  color: var(--text-secondary);
}

.risk-value {
  color: var(--danger-strong);
}

.kpi-status-dots {
  display: flex;
  gap: 6px;
  margin-top: 2px;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 2px 8px;
  border-radius: var(--radius-full);
  border: 1px solid transparent;
  font-size: 12px;
  font-weight: 700;
}

.status-pill .dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}

.pill-r {
  background: var(--danger-bg);
  border-color: var(--danger-border);
  color: var(--danger-strong);
}
.pill-r .dot { background: var(--danger); }

.pill-y {
  background: var(--warn-bg);
  border-color: var(--warn-border);
  color: var(--warn-strong);
}
.pill-y .dot { background: var(--warn); }

.pill-g {
  background: var(--fresh-bg);
  border-color: var(--fresh-border);
  color: var(--fresh-strong);
}
.pill-g .dot { background: var(--fresh); }

.kpi-macro-bar {
  display: flex;
  height: 6px;
  width: 100%;
  border-radius: var(--radius-full);
  overflow: hidden;
  background: #e7eeea;
  margin-top: 2px;
}

.bar-p { background: var(--protein-color); }
.bar-f { background: var(--warn); }
.bar-c { background: var(--fresh); }

.kpi-attention {
  cursor: pointer;
  transition: transform 0.14s ease, box-shadow 0.14s ease;
}

.kpi-attention:hover {
  transform: translateY(-1px);
  box-shadow: var(--shadow-sm);
}

.attn-danger {
  background: linear-gradient(135deg, #fef2f2 0%, #ffffff 70%);
  border-color: var(--danger-border);
}

.attn-danger .kpi-main {
  color: var(--danger-strong);
}

.attn-warn {
  background: linear-gradient(135deg, #fffbeb 0%, #ffffff 70%);
  border-color: var(--warn-border);
}

.attn-warn .kpi-main {
  color: var(--warn-strong);
}

.attn-ok {
  background: linear-gradient(135deg, #f0fdf4 0%, #ffffff 70%);
  border-color: var(--fresh-border);
}

.attn-ok .kpi-main {
  color: var(--fresh-strong);
}

.toolbar {
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.status-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 34px;
  padding: 0 12px;
  border-radius: var(--radius-full);
  border: 1px solid var(--border);
  background: var(--surface-muted);
  color: var(--text-secondary);
  font-size: 13px;
  font-weight: 600;
  transition: all 0.15s ease;
}

.tab-btn:hover {
  background: var(--surface-hover);
  color: var(--text);
}

.tab-btn.active {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
}

.tab-btn.tab-danger.active {
  background: var(--danger);
  border-color: var(--danger);
}

.tab-btn.tab-warn.active {
  background: var(--warn);
  border-color: var(--warn);
}

.tab-btn.tab-fresh.active {
  background: var(--fresh);
  border-color: var(--fresh);
}

.tab-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.tab-btn.active .tab-dot {
  background: #ffffff;
}

.dot-r { background: var(--danger); }
.dot-y { background: var(--warn); }
.dot-g { background: var(--fresh); }

.tab-count {
  font-size: 11.5px;
  opacity: 0.85;
}

.filters-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.search-wrap {
  position: relative;
  flex: 1 1 220px;
}

.search-icon {
  position: absolute;
  left: 11px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--text-muted);
  pointer-events: none;
}

.search-input {
  padding-left: 34px;
}

.filter-select {
  width: auto;
  min-width: 150px;
  flex: 0 1 auto;
}

.sort-group {
  display: flex;
  align-items: center;
  gap: 4px;
}

.view-toggle {
  display: inline-flex;
  padding: 2px;
  border-radius: var(--radius-md);
  background: var(--surface-muted);
  border: 1px solid var(--border);
}

.view-btn {
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  color: var(--text-muted);
  border-radius: var(--radius-sm);
  display: grid;
  place-items: center;
}

.view-btn.active {
  background: var(--surface);
  color: var(--accent);
  box-shadow: var(--shadow-xs);
}

.items-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.empty-actions {
  display: flex;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
}

.tbl-product {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13.5px;
}

.tbl-sub {
  font-size: 11.5px;
  color: var(--text-muted);
}

.tbl-actions {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
}

.delete-text:hover {
  color: var(--danger-strong);
  background: var(--danger-bg);
}

@media (max-width: 1080px) {
  .items-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 680px) {
  .items-grid {
    grid-template-columns: 1fr;
  }
  .kpi-grid {
    gap: 10px;
  }
  .kpi-card {
    padding: 12px 13px;
  }
  .kpi-main {
    font-size: 20px;
  }
  .head-actions {
    width: 100%;
  }
  .head-actions .btn {
    flex: 1;
  }
  .status-tabs {
    flex-wrap: nowrap;
    overflow-x: auto;
    scrollbar-width: none;
    padding-bottom: 2px;
  }
  .status-tabs::-webkit-scrollbar {
    display: none;
  }
  .tab-btn {
    flex-shrink: 0;
  }
  .filter-select {
    flex: 1 1 calc(50% - 4px);
    min-width: 0;
  }
  .sort-group {
    flex: 1 1 100%;
  }
  .sort-group .filter-select {
    flex: 1;
  }
}
</style>
