<script setup lang="ts">
import type { DiaryDayDto, FoodCategory, MealType, UnitType } from '~/types/api'
import { CATEGORIES, CURRENCY_MAP, MEAL_TYPES, UNITS } from '~/config/constants'
import { addDaysToDate, toLocalDateString } from '~/utils/expiry'
import { formatNumber, formatPrice, formatQuantity, formatShortDate } from '~/utils/format'
import { calcTotalNutrition } from '~/utils/nutrition'

const fridge = useFridge()

const selectedDate = ref(toLocalDateString())
const expandedHistoryDate = ref<string | null>(null)
const archiveNote = ref('')
const showAddForm = ref(false)
const sourceTab = ref<'fridge' | 'template' | 'manual'>('fridge')

const mealForm = reactive({
  mealType: 'BREAKFAST' as MealType,
  fridgeItemId: '',
  templateId: '',
  deductFromFridge: true,
  name: '',
  category: 'READY_MEAL' as FoodCategory,
  quantity: 100,
  unit: 'GRAM' as UnitType,
  caloriesKcal: 0,
  proteinG: 0,
  fatG: 0,
  carbsG: 0,
  cost: 0,
  notes: '',
})

async function syncDate(date: string) {
  selectedDate.value = date
  await fridge.loadDiaryDay(date)
  archiveNote.value = fridge.currentDiaryDay.value?.notes ?? ''
}

onMounted(async () => {
  await fridge.loadAll()
  await Promise.all([
    syncDate(selectedDate.value),
    fridge.loadDiaryHistory(),
  ])
})

const day = computed<DiaryDayDto | null>(() => fridge.currentDiaryDay.value)
const isArchived = computed(() => day.value?.status === 'ARCHIVED')
const isToday = computed(() => selectedDate.value === toLocalDateString())
const currencySymbol = computed(() => CURRENCY_MAP[fridge.settings.value.currency]?.symbol ?? '₸')

// Прогресс за день
const kcalGoal = computed(() => Math.max(1, day.value?.calorieGoalSnapshot || fridge.settings.value.dailyCalorieGoal || 2200))
const kcalEaten = computed(() => day.value?.totalCaloriesKcal ?? 0)
const kcalDiff = computed(() => kcalGoal.value - kcalEaten.value)
const kcalPercent = computed(() => Math.min(100, Math.round((kcalEaten.value / kcalGoal.value) * 100)))

const ringData = computed(() => {
  const r = 56
  const c = 2 * Math.PI * r
  const ratio = Math.min(1, kcalEaten.value / kcalGoal.value)
  return {
    c,
    dash: ratio * c,
    color: kcalEaten.value > kcalGoal.value * 1.05
      ? 'var(--danger)'
      : kcalEaten.value >= kcalGoal.value * 0.85
        ? 'var(--fresh)'
        : 'var(--accent)',
  }
})

function macroPercent(value: number, goal: number): number {
  if (!goal || goal <= 0) return 0
  return Math.min(100, Math.round((value / goal) * 100))
}

// Группировка записей по приёмам пищи
const groupedMeals = computed(() => {
  const entries = day.value?.entries ?? []
  return MEAL_TYPES.map((meal) => {
    const items = entries.filter(e => e.mealType === meal.value)
    const kcal = Math.round(items.reduce((acc, i) => acc + i.caloriesKcal, 0))
    const cost = items.reduce((acc, i) => acc + i.cost, 0)
    return { ...meal, items, kcal, cost }
  })
})

// Связь с выбранным продуктом из холодильника / каталога
const selectedFridgeItem = computed(() =>
  fridge.items.value.find(i => i.id === mealForm.fridgeItemId) ?? null,
)
const selectedTemplate = computed(() =>
  fridge.templates.value.find(t => t.id === mealForm.templateId) ?? null,
)

function applyFridgeSelection() {
  const item = selectedFridgeItem.value
  if (!item) return
  mealForm.name = item.name
  mealForm.category = item.category
  mealForm.unit = item.unit
  mealForm.quantity = item.unit === 'PIECE' ? 1 : Math.min(item.quantity, 150)
  recalcFromSource()
}

function applyTemplateSelection() {
  const tpl = selectedTemplate.value
  if (!tpl) return
  mealForm.name = tpl.name
  mealForm.category = tpl.category
  mealForm.unit = tpl.defaultUnit
  mealForm.quantity = tpl.defaultUnit === 'PIECE' ? 1 : Math.min(tpl.defaultQuantity, 150)
  recalcFromSource()
}

function recalcFromSource() {
  if (sourceTab.value === 'fridge' && selectedFridgeItem.value) {
    const item = selectedFridgeItem.value
    const nut = calcTotalNutrition(mealForm.quantity, item.unit, item.nutritionBasis, item.nutrition)
    const baseQty = item.initialQuantity > 0 ? item.initialQuantity : item.quantity
    const cost = baseQty > 0 ? (item.price * (mealForm.quantity / baseQty)) : 0
    mealForm.caloriesKcal = nut.caloriesKcal
    mealForm.proteinG = nut.proteinG
    mealForm.fatG = nut.fatG
    mealForm.carbsG = nut.carbsG
    mealForm.cost = Math.round(cost)
  }
  else if (sourceTab.value === 'template' && selectedTemplate.value) {
    const tpl = selectedTemplate.value
    const nut = calcTotalNutrition(mealForm.quantity, tpl.defaultUnit, tpl.nutritionBasis, tpl.nutrition)
    const cost = tpl.defaultQuantity > 0 ? (tpl.defaultPrice * (mealForm.quantity / tpl.defaultQuantity)) : 0
    mealForm.caloriesKcal = nut.caloriesKcal
    mealForm.proteinG = nut.proteinG
    mealForm.fatG = nut.fatG
    mealForm.carbsG = nut.carbsG
    mealForm.cost = Math.round(cost)
  }
}

watch(() => mealForm.quantity, () => {
  if (sourceTab.value !== 'manual') recalcFromSource()
})

watch(sourceTab, (tab) => {
  if (tab === 'fridge') {
    if (!mealForm.fridgeItemId && fridge.items.value.length > 0) {
      mealForm.fridgeItemId = fridge.items.value[0]!.id
    }
    applyFridgeSelection()
  }
  else if (tab === 'template') {
    if (!mealForm.templateId && fridge.templates.value.length > 0) {
      mealForm.templateId = fridge.templates.value[0]!.id
    }
    applyTemplateSelection()
  }
  else {
    mealForm.name = ''
    mealForm.quantity = 1
    mealForm.unit = 'PIECE'
    mealForm.caloriesKcal = 0
    mealForm.proteinG = 0
    mealForm.fatG = 0
    mealForm.carbsG = 0
    mealForm.cost = 0
  }
})

function openAddMeal(mealType?: MealType) {
  if (isArchived.value) return
  mealForm.mealType = mealType ?? 'LUNCH'
  mealForm.notes = ''
  showAddForm.value = true
  if (sourceTab.value === 'fridge' && fridge.items.value.length > 0) {
    if (!selectedFridgeItem.value) {
      mealForm.fridgeItemId = fridge.items.value[0]!.id
    }
    applyFridgeSelection()
  }
  else if (fridge.templates.value.length > 0) {
    sourceTab.value = 'template'
    mealForm.templateId = fridge.templates.value[0]!.id
    applyTemplateSelection()
  }
  else {
    sourceTab.value = 'manual'
  }
}

async function submitMeal() {
  if (!mealForm.name.trim()) return
  const ok = await fridge.addDiaryEntry(selectedDate.value, {
    mealType: mealForm.mealType,
    fridgeItemId: sourceTab.value === 'fridge' ? mealForm.fridgeItemId || null : null,
    templateId: sourceTab.value === 'template' ? mealForm.templateId || null : null,
    deductFromFridge: sourceTab.value === 'fridge' && mealForm.deductFromFridge,
    name: mealForm.name.trim(),
    category: mealForm.category,
    quantity: Math.max(0.01, Number(mealForm.quantity) || 1),
    unit: mealForm.unit,
    caloriesKcal: Math.max(0, Number(mealForm.caloriesKcal) || 0),
    proteinG: Math.max(0, Number(mealForm.proteinG) || 0),
    fatG: Math.max(0, Number(mealForm.fatG) || 0),
    carbsG: Math.max(0, Number(mealForm.carbsG) || 0),
    cost: Math.max(0, Number(mealForm.cost) || 0),
    currency: fridge.settings.value.currency,
    notes: mealForm.notes.trim() || null,
  })
  if (ok) {
    showAddForm.value = false
  }
}

async function removeEntry(entryId: string) {
  await fridge.deleteDiaryEntry(selectedDate.value, entryId)
}

async function archiveCurrentDay() {
  await fridge.archiveDiaryDay(selectedDate.value, { notes: archiveNote.value })
}

async function reopenCurrentDay() {
  await fridge.reopenDiaryDay(selectedDate.value)
}

async function removeArchivedDay(date: string) {
  if (!import.meta.client) return
  if (window.confirm(`Удалить день ${formatShortDate(date)} из истории?`)) {
    await fridge.deleteDiaryDay(date)
  }
}

function dayResultBadge(d: DiaryDayDto): { label: string; cls: string } {
  const ratio = d.calorieGoalSnapshot > 0 ? d.totalCaloriesKcal / d.calorieGoalSnapshot : 0
  if (ratio > 1.07) return { label: 'Профицит', cls: 'badge-expired' }
  if (ratio >= 0.85) return { label: 'В норме', cls: 'badge-fresh' }
  return { label: 'Дефицит', cls: 'badge-soon' }
}

const historyAvgKcal = computed(() => {
  const list = fridge.diaryHistory.value
  if (list.length === 0) return 0
  return Math.round(list.reduce((acc, d) => acc + d.totalCaloriesKcal, 0) / list.length)
})

const historyTotalCost = computed(() =>
  fridge.diaryHistory.value.reduce((acc, d) => acc + d.totalCost, 0),
)
</script>

<template>
  <div class="diary-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">Дневник калорий</h1>
        <p class="page-subtitle">
          Трекинг питания за день со списанием из холодильника и архивацией в историю.
        </p>
      </div>

      <div class="date-controls">
        <button
          type="button"
          class="btn btn-secondary btn-icon"
          title="Предыдущий день"
          @click="syncDate(addDaysToDate(selectedDate, -1))"
        >
          ←
        </button>
        <input
          :value="selectedDate"
          type="date"
          class="input date-input tabular"
          @change="syncDate(($event.target as HTMLInputElement).value)"
        >
        <button
          type="button"
          class="btn btn-secondary btn-icon"
          title="Следующий день"
          @click="syncDate(addDaysToDate(selectedDate, 1))"
        >
          →
        </button>
        <button
          v-if="!isToday"
          type="button"
          class="btn btn-ghost btn-sm"
          @click="syncDate(toLocalDateString())"
        >
          Сегодня
        </button>
      </div>
    </div>

    <!-- Сводка выбранного дня -->
    <section class="summary-grid">
      <div class="card card-pad day-ring-card">
        <div class="ring-wrap">
          <svg viewBox="0 0 140 140" class="ring-svg" aria-label="Прогресс калорий за день">
            <circle cx="70" cy="70" r="56" fill="none" stroke="#e9efeb" stroke-width="14" />
            <circle
              cx="70" cy="70" r="56"
              fill="none"
              :stroke="ringData.color"
              stroke-width="14"
              stroke-linecap="round"
              :stroke-dasharray="`${ringData.dash} ${ringData.c}`"
              transform="rotate(-90 70 70)"
            />
          </svg>
          <div class="ring-center tabular">
            <strong>{{ formatNumber(kcalEaten, 0) }}</strong>
            <span>из {{ formatNumber(kcalGoal, 0) }}</span>
          </div>
        </div>

        <div class="ring-info">
          <div class="ring-status-line">
            <span class="badge" :class="isArchived ? 'badge-accent' : 'badge-fresh'">
              {{ isArchived ? 'В архиве' : 'День открыт' }}
            </span>
            <span class="tabular ring-pct">{{ kcalPercent }}% нормы</span>
          </div>

          <div class="ring-diff tabular">
            <template v-if="kcalDiff >= 0">
              Осталось: <strong>{{ formatNumber(kcalDiff, 0) }} ккал</strong>
            </template>
            <template v-else>
              Сверх нормы: <strong style="color: var(--danger-strong)">+{{ formatNumber(Math.abs(kcalDiff), 0) }} ккал</strong>
            </template>
          </div>

          <div class="ring-cost tabular">
            Стоимость питания за день:
            <strong>{{ formatPrice(day?.totalCost ?? 0, fridge.settings.value.currency) }}</strong>
          </div>

          <div class="ring-actions">
            <button
              v-if="!isArchived"
              type="button"
              class="btn btn-primary btn-sm"
              @click="openAddMeal()"
            >
              + Добавить приём пищи
            </button>
            <button
              v-else
              type="button"
              class="btn btn-secondary btn-sm"
              @click="reopenCurrentDay"
            >
              Открыть день снова
            </button>
          </div>
        </div>
      </div>

      <div class="card card-pad day-macros-card">
        <div class="macros-head">
          <h2 class="section-title" style="margin: 0">БЖУ за {{ formatShortDate(selectedDate) }}</h2>
          <span class="field-hint">Цель из калькулятора / настроек</span>
        </div>

        <div class="macro-bars tabular">
          <div class="mb-row">
            <div class="mb-label">
              <span>Белки</span>
              <strong>{{ formatNumber(day?.totalProteinG ?? 0, 1) }} / {{ formatNumber(day?.proteinGoalG ?? 120, 0) }} г</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill" :style="{ width: `${macroPercent(day?.totalProteinG ?? 0, day?.proteinGoalG ?? 120)}%`, background: 'var(--protein-color)' }" />
            </div>
          </div>

          <div class="mb-row">
            <div class="mb-label">
              <span>Жиры</span>
              <strong>{{ formatNumber(day?.totalFatG ?? 0, 1) }} / {{ formatNumber(day?.fatGoalG ?? 70, 0) }} г</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill" :style="{ width: `${macroPercent(day?.totalFatG ?? 0, day?.fatGoalG ?? 70)}%`, background: 'var(--warn)' }" />
            </div>
          </div>

          <div class="mb-row">
            <div class="mb-label">
              <span>Углеводы</span>
              <strong>{{ formatNumber(day?.totalCarbsG ?? 0, 1) }} / {{ formatNumber(day?.carbsGoalG ?? 250, 0) }} г</strong>
            </div>
            <div class="progress-track">
              <div class="progress-fill" :style="{ width: `${macroPercent(day?.totalCarbsG ?? 0, day?.carbsGoalG ?? 250)}%`, background: 'var(--fresh)' }" />
            </div>
          </div>
        </div>

        <!-- Архивация дня -->
        <div class="archive-bar">
          <input
            v-model="archiveNote"
            type="text"
            class="input"
            placeholder="Заметка за день (например: тренировка, ужин в кафе…)"
            :disabled="isArchived"
          >
          <button
            v-if="!isArchived"
            type="button"
            class="btn btn-primary"
            :disabled="fridge.saving.value"
            @click="archiveCurrentDay"
          >
            Сохранить день в историю
          </button>
          <button
            v-else
            type="button"
            class="btn btn-secondary"
            @click="reopenCurrentDay"
          >
            Разархивировать
          </button>
        </div>
      </div>
    </section>

    <!-- Форма добавления приёма пищи -->
    <section v-if="showAddForm && !isArchived" class="card card-pad add-meal-panel">
      <div class="add-meal-head">
        <h2 class="section-title" style="margin: 0">Добавить приём пищи</h2>
        <button type="button" class="btn btn-ghost btn-icon" aria-label="Закрыть" @click="showAddForm = false">×</button>
      </div>

      <div class="source-tabs">
        <button type="button" class="src-tab" :class="{ active: sourceTab === 'fridge' }" @click="sourceTab = 'fridge'">
          Из холодильника
        </button>
        <button type="button" class="src-tab" :class="{ active: sourceTab === 'template' }" @click="sourceTab = 'template'">
          Из каталога
        </button>
        <button type="button" class="src-tab" :class="{ active: sourceTab === 'manual' }" @click="sourceTab = 'manual'">
          Вручную
        </button>
      </div>

      <form class="meal-form" @submit.prevent="submitMeal">
        <div class="form-grid-3">
          <div class="field">
            <label class="field-label" for="m-type">Приём пищи</label>
            <select id="m-type" v-model="mealForm.mealType" class="select">
              <option v-for="m in MEAL_TYPES" :key="m.value" :value="m.value">{{ m.label }}</option>
            </select>
          </div>

          <div v-if="sourceTab === 'fridge'" class="field span-2-desktop">
            <label class="field-label" for="m-fridge">Продукт из холодильника</label>
            <select id="m-fridge" v-model="mealForm.fridgeItemId" class="select" @change="applyFridgeSelection">
              <option v-for="item in fridge.items.value" :key="item.id" :value="item.id">
                {{ item.name }} ({{ formatQuantity(item.quantity, item.unit) }})
              </option>
            </select>
          </div>

          <div v-else-if="sourceTab === 'template'" class="field span-2-desktop">
            <label class="field-label" for="m-tpl">Шаблон из каталога</label>
            <select id="m-tpl" v-model="mealForm.templateId" class="select" @change="applyTemplateSelection">
              <option v-for="tpl in fridge.templates.value" :key="tpl.id" :value="tpl.id">
                {{ tpl.name }} {{ tpl.brand ? `(${tpl.brand})` : '' }}
              </option>
            </select>
          </div>

          <template v-else>
            <div class="field">
              <label class="field-label" for="m-name">Название блюда *</label>
              <input id="m-name" v-model="mealForm.name" type="text" class="input" required placeholder="Например, Лагман">
            </div>
            <div class="field">
              <label class="field-label" for="m-cat">Категория</label>
              <select id="m-cat" v-model="mealForm.category" class="select">
                <option v-for="c in CATEGORIES" :key="c.value" :value="c.value">{{ c.label }}</option>
              </select>
            </div>
          </template>
        </div>

        <div class="form-grid-4">
          <div class="field">
            <label class="field-label" for="m-qty">Порция</label>
            <input id="m-qty" v-model.number="mealForm.quantity" type="number" step="any" min="0.01" class="input tabular">
          </div>
          <div class="field">
            <label class="field-label" for="m-unit">Ед.</label>
            <select id="m-unit" v-model="mealForm.unit" class="select" :disabled="sourceTab !== 'manual'">
              <option v-for="u in UNITS" :key="u.value" :value="u.value">{{ u.shortLabel }}</option>
            </select>
          </div>
          <div class="field">
            <label class="field-label" for="m-kcal">Ккал</label>
            <input id="m-kcal" v-model.number="mealForm.caloriesKcal" type="number" step="1" min="0" class="input tabular">
          </div>
          <div class="field">
            <label class="field-label" for="m-cost">Цена ({{ currencySymbol }})</label>
            <input id="m-cost" v-model.number="mealForm.cost" type="number" step="1" min="0" class="input tabular">
          </div>
        </div>

        <div class="form-grid-3">
          <div class="field">
            <label class="field-label" for="m-p">Белки, г</label>
            <input id="m-p" v-model.number="mealForm.proteinG" type="number" step="0.1" min="0" class="input tabular">
          </div>
          <div class="field">
            <label class="field-label" for="m-f">Жиры, г</label>
            <input id="m-f" v-model.number="mealForm.fatG" type="number" step="0.1" min="0" class="input tabular">
          </div>
          <div class="field">
            <label class="field-label" for="m-c">Углеводы, г</label>
            <input id="m-c" v-model.number="mealForm.carbsG" type="number" step="0.1" min="0" class="input tabular">
          </div>
        </div>

        <label v-if="sourceTab === 'fridge'" class="deduct-check">
          <input v-model="mealForm.deductFromFridge" type="checkbox">
          <span>Автоматически списать это количество из холодильника</span>
        </label>

        <div class="meal-form-actions">
          <button type="button" class="btn btn-secondary" @click="showAddForm = false">Отмена</button>
          <button type="submit" class="btn btn-primary" :disabled="fridge.saving.value">
            Добавить в дневник
          </button>
        </div>
      </form>
    </section>

    <!-- Приёмы пищи за день -->
    <section class="meals-grid">
      <div v-for="meal in groupedMeals" :key="meal.value" class="card meal-card">
        <div class="meal-head">
          <div class="meal-title-row">
            <img :src="meal.iconUrl" width="22" height="22" :alt="meal.label" class="meal-svg-icon">
            <h3>{{ meal.label }}</h3>
          </div>
          <div class="meal-right tabular">
            <strong class="meal-kcal">{{ formatNumber(meal.kcal, 0) }} ккал</strong>
            <button
              v-if="!isArchived"
              type="button"
              class="btn btn-secondary btn-sm"
              @click="openAddMeal(meal.value)"
            >
              +
            </button>
          </div>
        </div>

        <div v-if="meal.items.length === 0" class="meal-empty">
          Пока ничего не добавлено
        </div>
        <div v-else class="meal-entries">
          <div v-for="entry in meal.items" :key="entry.id" class="entry-row">
            <div class="entry-main">
              <CategoryIcon :category="entry.category" :name="entry.name" :size="30" />
              <div class="entry-info">
                <strong>{{ entry.name }}</strong>
                <small class="tabular">
                  {{ formatQuantity(entry.quantity, entry.unit) }} ·
                  Б {{ formatNumber(entry.proteinG, 1) }} ·
                  Ж {{ formatNumber(entry.fatG, 1) }} ·
                  У {{ formatNumber(entry.carbsG, 1) }}
                </small>
              </div>
            </div>
            <div class="entry-side tabular">
              <span class="entry-kcal">{{ formatNumber(entry.caloriesKcal, 0) }} ккал</span>
              <span class="entry-cost">{{ formatPrice(entry.cost, entry.currency) }}</span>
              <button
                v-if="!isArchived"
                type="button"
                class="entry-del"
                aria-label="Удалить запись"
                @click="removeEntry(entry.id)"
              >
                ×
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- История (архив дней) -->
    <section class="card card-pad history-section">
      <div class="history-head">
        <div>
          <h2 class="section-title" style="margin: 0">История (архив дней)</h2>
          <p class="field-hint" style="margin: 2px 0 0">
            Сохранённые дни с зафиксированной нормой КБЖУ и стоимостью питания.
          </p>
        </div>
        <div v-if="fridge.diaryHistory.value.length > 0" class="history-kpis tabular">
          <span class="badge badge-neutral">Дней: {{ fridge.diaryHistory.value.length }}</span>
          <span class="badge badge-accent">Среднее: {{ formatNumber(historyAvgKcal, 0) }} ккал/д</span>
          <span class="badge badge-neutral">Всего: {{ formatPrice(historyTotalCost, fridge.settings.value.currency) }}</span>
        </div>
      </div>

      <div v-if="fridge.diaryHistory.value.length === 0" class="history-empty">
        Архив пока пуст. Заполните дневник и нажмите «Сохранить день в историю».
      </div>

      <div v-else class="history-list">
        <article
          v-for="h in fridge.diaryHistory.value"
          :key="h.id"
          class="history-card"
        >
          <div class="history-row" @click="expandedHistoryDate = expandedHistoryDate === h.date ? null : h.date">
            <div class="history-date-col">
              <strong class="tabular">{{ formatShortDate(h.date) }}</strong>
              <span class="badge" :class="dayResultBadge(h).cls">{{ dayResultBadge(h).label }}</span>
            </div>

            <div class="history-metrics tabular">
              <span class="hm-kcal">{{ formatNumber(h.totalCaloriesKcal, 0) }} / {{ formatNumber(h.calorieGoalSnapshot, 0) }} ккал</span>
              <span class="hm-macro">
                Б {{ formatNumber(h.totalProteinG, 0) }} ·
                Ж {{ formatNumber(h.totalFatG, 0) }} ·
                У {{ formatNumber(h.totalCarbsG, 0) }} г
              </span>
              <span class="hm-cost">{{ formatPrice(h.totalCost, h.currency) }}</span>
            </div>

            <div class="history-actions" @click.stop>
              <button type="button" class="btn btn-secondary btn-sm" @click="syncDate(h.date)">
                Открыть
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-sm del-btn"
                aria-label="Удалить день из истории"
                @click="removeArchivedDay(h.date)"
              >
                ×
              </button>
            </div>
          </div>

          <p v-if="h.notes" class="history-note">{{ h.notes }}</p>

          <div v-if="expandedHistoryDate === h.date" class="history-details">
            <div v-for="entry in h.entries" :key="entry.id" class="hist-entry tabular">
              <CategoryIcon :category="entry.category" :name="entry.name" :size="24" :framed="false" />
              <span class="hist-entry-name">{{ entry.name }} ({{ formatQuantity(entry.quantity, entry.unit) }})</span>
              <span class="hist-entry-kcal">{{ formatNumber(entry.caloriesKcal, 0) }} ккал</span>
              <span class="hist-entry-cost">{{ formatPrice(entry.cost, entry.currency) }}</span>
            </div>
          </div>
        </article>
      </div>
    </section>
  </div>
</template>

<style scoped>
.diary-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.date-controls {
  display: flex;
  align-items: center;
  gap: 6px;
}

.date-input {
  width: 155px;
  min-height: 34px;
}

.summary-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
  gap: 14px;
}

.day-ring-card {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-wrap: wrap;
}

.ring-wrap {
  position: relative;
  width: 144px;
  height: 144px;
  flex-shrink: 0;
}

.ring-svg {
  width: 100%;
  height: 100%;
}

.ring-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.ring-center strong {
  font-size: 24px;
  line-height: 1.05;
}

.ring-center span {
  font-size: 11.5px;
  color: var(--text-muted);
}

.ring-info {
  flex: 1 1 180px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.ring-status-line {
  display: flex;
  align-items: center;
  gap: 8px;
}

.ring-pct {
  font-size: 12px;
  color: var(--text-muted);
  font-weight: 600;
}

.ring-diff {
  font-size: 14px;
}

.ring-cost {
  font-size: 13px;
  color: var(--text-secondary);
}

.day-macros-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.macros-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.macro-bars {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.mb-row {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.mb-label {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
}

.archive-bar {
  margin-top: auto;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.archive-bar .input {
  flex: 1 1 200px;
}

.add-meal-panel {
  display: flex;
  flex-direction: column;
  gap: 14px;
  border-color: var(--accent-border);
}

.add-meal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.source-tabs {
  display: inline-flex;
  padding: 3px;
  border-radius: var(--radius-md);
  background: var(--surface-muted);
  border: 1px solid var(--border);
  align-self: flex-start;
}

.src-tab {
  border: none;
  background: transparent;
  padding: 6px 12px;
  border-radius: var(--radius-sm);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-secondary);
}

.src-tab.active {
  background: var(--accent);
  color: #fff;
}

.meal-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.deduct-check {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
  cursor: pointer;
}

.deduct-check input {
  accent-color: var(--accent);
  width: 15px;
  height: 15px;
}

.meal-form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.meals-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.meal-card {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.meal-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.meal-title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.meal-svg-icon {
  display: block;
}

.meal-title-row h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
}

.meal-right {
  display: flex;
  align-items: center;
  gap: 8px;
}

.meal-kcal {
  font-size: 13px;
  color: var(--kcal-color);
}

.meal-empty {
  padding: 14px 10px;
  border-radius: var(--radius-md);
  background: var(--surface-muted);
  color: var(--text-muted);
  font-size: 12.5px;
  text-align: center;
}

.meal-entries {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.entry-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 8px 10px;
  border-radius: var(--radius-md);
  background: var(--surface-muted);
  border: 1px solid var(--border);
}

.entry-main {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;
}

.entry-info {
  min-width: 0;
}

.entry-info strong {
  display: block;
  font-size: 13px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.entry-info small {
  font-size: 11px;
  color: var(--text-muted);
}

.entry-side {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
}

.entry-kcal {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--kcal-color);
}

.entry-cost {
  font-size: 12px;
  color: var(--text-secondary);
}

.entry-del {
  border: none;
  background: transparent;
  color: var(--text-muted);
  font-size: 18px;
  line-height: 1;
  padding: 0 4px;
}

.entry-del:hover {
  color: var(--danger-strong);
}

.history-section {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.history-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
}

.history-kpis {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.history-empty {
  color: var(--text-muted);
  font-size: 13px;
  padding: 12px 0;
}

.history-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.history-card {
  border: 1px solid var(--border);
  border-radius: var(--radius-md);
  background: var(--surface-muted);
  overflow: hidden;
}

.history-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 12px 14px;
  cursor: pointer;
  flex-wrap: wrap;
}

.history-row:hover {
  background: var(--surface-hover);
}

.history-date-col {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 150px;
}

.history-metrics {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 12px;
  font-size: 13px;
  flex: 1;
}

.hm-kcal {
  font-weight: 700;
  color: var(--kcal-color);
}

.hm-macro {
  color: var(--text-secondary);
}

.hm-cost {
  font-weight: 600;
}

.history-actions {
  display: flex;
  align-items: center;
  gap: 4px;
}

.history-note {
  margin: 0;
  padding: 0 14px 10px;
  font-size: 12px;
  color: var(--text-secondary);
}

.history-details {
  padding: 10px 14px 12px;
  border-top: 1px solid var(--border);
  background: var(--surface);
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.hist-entry {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12.5px;
}

.hist-entry-name {
  flex: 1;
}

.hist-entry-kcal {
  color: var(--kcal-color);
  font-weight: 600;
}

.hist-entry-cost {
  color: var(--text-secondary);
  min-width: 72px;
  text-align: right;
}

.del-btn:hover {
  color: var(--danger-strong);
  background: var(--danger-bg);
}

.span-2-desktop {
  grid-column: span 2;
}

@media (max-width: 900px) {
  .summary-grid,
  .meals-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 680px) {
  .date-controls {
    width: 100%;
    flex-wrap: wrap;
  }
  .date-input {
    flex: 1;
    width: auto;
  }
  .day-ring-card {
    justify-content: center;
  }
  .source-tabs {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    width: 100%;
  }
  .src-tab {
    text-align: center;
    padding: 8px 6px;
    font-size: 12px;
  }
  .span-2-desktop {
    grid-column: 1 / -1;
  }
  .archive-bar .btn {
    width: 100%;
  }
  .entry-row {
    flex-wrap: wrap;
    gap: 8px;
  }
  .entry-side {
    margin-left: auto;
  }
  .hist-entry {
    flex-wrap: wrap;
  }
  .history-metrics {
    width: 100%;
    gap: 8px;
  }
}
</style>
