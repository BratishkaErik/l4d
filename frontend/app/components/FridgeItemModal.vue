<script setup lang="ts">
import type {
  FoodCategory,
  FoodTemplateDto,
  NutritionBasis,
  StorageZone,
  UnitType,
} from '~/types/api'
import {
  CATEGORIES,
  CURRENCY_MAP,
  QUICK_SHELF_LIFE_DAYS,
  STORAGE_ZONES,
  UNITS,
} from '~/config/constants'
import { addDaysToDate, calcDaysLeft, calcExpiryStatus, formatExpiryLabel, toLocalDateString } from '~/utils/expiry'
import { calcTotalNutrition, formatNutritionBasisLabel } from '~/utils/nutrition'
import { formatNumber, formatPrice, formatUnitPrice } from '~/utils/format'

const fridge = useFridge()

const isEditMode = computed(() => fridge.editingItem.value !== null)

const form = reactive({
  templateId: null as string | null,
  name: '',
  brand: '',
  category: 'DAIRY' as FoodCategory,
  zone: 'MAIN' as StorageZone,
  quantity: 500,
  unit: 'GRAM' as UnitType,
  price: 0,
  nutritionBasis: 'PER_100' as NutritionBasis,
  caloriesKcal: 0,
  proteinG: 0,
  fatG: 0,
  carbsG: 0,
  purchasedAt: toLocalDateString(),
  expiresAt: addDaysToDate(toLocalDateString(), 7),
  openedAt: '',
  notes: '',
  saveAsTemplate: true,
})

const showSuggestions = ref(false)
const formError = ref<string | null>(null)

function resetForm() {
  const today = toLocalDateString()
  formError.value = null
  showSuggestions.value = false

  const edit = fridge.editingItem.value
  if (edit) {
    form.templateId = edit.templateId
    form.name = edit.name
    form.brand = edit.brand ?? ''
    form.category = edit.category
    form.zone = edit.zone
    form.quantity = edit.quantity
    form.unit = edit.unit
    form.price = edit.price
    form.nutritionBasis = edit.nutritionBasis
    form.caloriesKcal = edit.nutrition.caloriesKcal
    form.proteinG = edit.nutrition.proteinG
    form.fatG = edit.nutrition.fatG
    form.carbsG = edit.nutrition.carbsG
    form.purchasedAt = edit.purchasedAt
    form.expiresAt = edit.expiresAt
    form.openedAt = edit.openedAt ?? ''
    form.notes = edit.notes ?? ''
    form.saveAsTemplate = false
    return
  }

  const pre = fridge.itemPrefill.value
  form.templateId = pre?.templateId ?? null
  form.name = pre?.name ?? ''
  form.brand = pre?.brand ?? ''
  form.category = pre?.category ?? 'DAIRY'
  form.zone = pre?.zone ?? 'MAIN'
  form.quantity = pre?.quantity ?? 500
  form.unit = pre?.unit ?? 'GRAM'
  form.price = pre?.price ?? 0
  form.nutritionBasis = pre?.nutritionBasis ?? (pre?.unit === 'PIECE' ? 'PER_UNIT' : 'PER_100')
  form.caloriesKcal = pre?.nutrition?.caloriesKcal ?? 0
  form.proteinG = pre?.nutrition?.proteinG ?? 0
  form.fatG = pre?.nutrition?.fatG ?? 0
  form.carbsG = pre?.nutrition?.carbsG ?? 0
  form.purchasedAt = today
  form.expiresAt = addDaysToDate(today, pre?.shelfLifeDays ?? 7)
  form.openedAt = ''
  form.notes = pre?.notes ?? ''
  form.saveAsTemplate = true
}

watch(
  () => fridge.itemModalOpen.value,
  (open) => {
    if (open) {
      resetForm()
    }
  },
)

const matchedTemplates = computed(() => {
  const q = form.name.trim().toLowerCase()
  const list = fridge.templates.value
  if (!q) return list.slice(0, 5)
  return list
    .filter(
      t =>
        t.name.toLowerCase().includes(q)
        || (t.brand && t.brand.toLowerCase().includes(q)),
    )
    .slice(0, 6)
})

function applyTemplate(tpl: FoodTemplateDto) {
  const today = form.purchasedAt || toLocalDateString()
  form.templateId = tpl.id
  form.name = tpl.name
  form.brand = tpl.brand ?? ''
  form.category = tpl.category
  form.zone = tpl.defaultZone
  form.unit = tpl.defaultUnit
  form.quantity = tpl.defaultQuantity
  form.price = tpl.defaultPrice
  form.nutritionBasis = tpl.nutritionBasis
  form.caloriesKcal = tpl.nutrition.caloriesKcal
  form.proteinG = tpl.nutrition.proteinG
  form.fatG = tpl.nutrition.fatG
  form.carbsG = tpl.nutrition.carbsG
  form.expiresAt = addDaysToDate(today, tpl.defaultShelfLifeDays)
  form.notes = tpl.notes ?? ''
  showSuggestions.value = false
}

function setQuickExpiry(days: number) {
  form.expiresAt = addDaysToDate(toLocalDateString(), days)
}

function handleNameBlur() {
  window.setTimeout(() => {
    showSuggestions.value = false
  }, 150)
}

const previewDaysLeft = computed(() => calcDaysLeft(form.expiresAt))
const previewStatus = computed(() => calcExpiryStatus(previewDaysLeft.value, fridge.settings.value))
const previewStatusLabel = computed(() => formatExpiryLabel(previewDaysLeft.value, previewStatus.value))

const previewTotalNutrition = computed(() =>
  calcTotalNutrition(form.quantity, form.unit, form.nutritionBasis, {
    caloriesKcal: Number(form.caloriesKcal) || 0,
    proteinG: Number(form.proteinG) || 0,
    fatG: Number(form.fatG) || 0,
    carbsG: Number(form.carbsG) || 0,
  }),
)

const previewUnitPrice = computed(() =>
  formatUnitPrice(Number(form.price) || 0, Number(form.quantity) || 0, form.unit, fridge.settings.value.currency),
)

const basisLabel = computed(() => formatNutritionBasisLabel(form.nutritionBasis, form.unit))
const currencySymbol = computed(() => CURRENCY_MAP[fridge.settings.value.currency]?.symbol ?? '₸')

const shelfLifeDaysComputed = computed(() => {
  const diff = calcDaysLeft(form.expiresAt, new Date(form.purchasedAt + 'T00:00:00'))
  return diff > 0 ? diff : 7
})

async function handleSubmit() {
  formError.value = null
  if (!form.name.trim()) {
    formError.value = 'Укажите название продукта.'
    return
  }
  if (!form.expiresAt) {
    formError.value = 'Укажите дату окончания срока годности.'
    return
  }
  if (Number(form.quantity) <= 0) {
    formError.value = 'Количество должно быть больше нуля.'
    return
  }

  const nutrition = {
    caloriesKcal: Math.max(0, Number(form.caloriesKcal) || 0),
    proteinG: Math.max(0, Number(form.proteinG) || 0),
    fatG: Math.max(0, Number(form.fatG) || 0),
    carbsG: Math.max(0, Number(form.carbsG) || 0),
  }

  if (isEditMode.value && fridge.editingItem.value) {
    const ok = await fridge.updateItem(fridge.editingItem.value.id, {
      name: form.name.trim(),
      brand: form.brand.trim() || null,
      category: form.category,
      zone: form.zone,
      quantity: Number(form.quantity),
      unit: form.unit,
      price: Math.max(0, Number(form.price) || 0),
      currency: fridge.settings.value.currency,
      nutritionBasis: form.nutritionBasis,
      nutrition,
      purchasedAt: form.purchasedAt,
      expiresAt: form.expiresAt,
      openedAt: form.openedAt || null,
      notes: form.notes.trim() || null,
      saveAsTemplate: form.saveAsTemplate,
    })
    if (ok) fridge.closeItemModal()
  }
  else {
    const ok = await fridge.createItem({
      templateId: form.templateId,
      name: form.name.trim(),
      brand: form.brand.trim() || null,
      category: form.category,
      zone: form.zone,
      quantity: Number(form.quantity),
      unit: form.unit,
      price: Math.max(0, Number(form.price) || 0),
      currency: fridge.settings.value.currency,
      nutritionBasis: form.nutritionBasis,
      nutrition,
      purchasedAt: form.purchasedAt,
      expiresAt: form.expiresAt,
      openedAt: form.openedAt || null,
      notes: form.notes.trim() || null,
      saveAsTemplate: form.saveAsTemplate,
      defaultShelfLifeDays: shelfLifeDaysComputed.value,
    })
    if (ok) fridge.closeItemModal()
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (e.key === 'Escape' && fridge.itemModalOpen.value) {
    fridge.closeItemModal()
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="fridge.itemModalOpen.value"
        class="modal-backdrop"
        @click.self="fridge.closeItemModal()"
      >
        <form class="modal-panel" @submit.prevent="handleSubmit">
          <div class="modal-header">
            <div>
              <h2 class="modal-title">
                {{ isEditMode ? 'Редактировать продукт' : 'Новый продукт в холодильник' }}
              </h2>
            </div>
            <button
              type="button"
              class="btn btn-ghost btn-icon"
              aria-label="Закрыть окно"
              @click="fridge.closeItemModal()"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div class="modal-body">
            <div v-if="formError" class="form-error">
              {{ formError }}
            </div>

            <!-- Название с автоподстановкой из запомненных продуктов -->
            <div class="form-grid-2">
              <div class="field autocomplete-field">
                <label class="field-label" for="item-name">Название продукта *</label>
                <input
                  id="item-name"
                  v-model="form.name"
                  type="text"
                  class="input"
                  placeholder="Например, Молоко 3,2%"
                  autocomplete="off"
                  required
                  @focus="showSuggestions = !isEditMode"
                  @input="showSuggestions = true"
                  @blur="handleNameBlur"
                >
                <div
                  v-if="showSuggestions && matchedTemplates.length > 0"
                  class="suggestions-dropdown"
                >
                  <div class="suggestions-title">
                    Из запомненных продуктов (подставит КБЖУ и цену):
                  </div>
                  <button
                    v-for="tpl in matchedTemplates"
                    :key="tpl.id"
                    type="button"
                    class="suggestion-item"
                    @mousedown.prevent="applyTemplate(tpl)"
                  >
                    <div class="suggestion-main">
                      <strong>{{ tpl.name }}</strong>
                      <span v-if="tpl.brand" class="suggestion-brand">{{ tpl.brand }}</span>
                    </div>
                    <div class="suggestion-meta tabular">
                      <span>{{ formatNumber(tpl.nutrition.caloriesKcal, 0) }} ккал</span>
                      <span>·</span>
                      <span>{{ formatPrice(tpl.defaultPrice, tpl.currency) }}</span>
                    </div>
                  </button>
                </div>
              </div>

              <div class="field">
                <label class="field-label" for="item-brand">Бренд (необязательно)</label>
                <input
                  id="item-brand"
                  v-model="form.brand"
                  type="text"
                  class="input"
                  placeholder="Amiran, FoodMaster, Аксай Нан…"
                >
              </div>
            </div>

            <!-- Срок годности и живой индикатор цвета -->
            <div class="section-box">
              <div class="section-box-head">
                <span class="section-box-title">Срок годности</span>
                <StatusBadge :status="previewStatus" :label="previewStatusLabel" />
              </div>

              <div class="form-grid-3">
                <div class="field">
                  <label class="field-label" for="item-expires">Годен до *</label>
                  <input
                    id="item-expires"
                    v-model="form.expiresAt"
                    type="date"
                    class="input tabular"
                    required
                  >
                </div>
                <div class="field">
                  <label class="field-label" for="item-purchased">Дата покупки</label>
                  <input
                    id="item-purchased"
                    v-model="form.purchasedAt"
                    type="date"
                    class="input tabular"
                  >
                </div>
                <div class="field">
                  <label class="field-label" for="item-opened">Дата вскрытия</label>
                  <input
                    id="item-opened"
                    v-model="form.openedAt"
                    type="date"
                    class="input tabular"
                  >
                </div>
              </div>

              <div class="quick-days">
                <span class="quick-days-label">Быстро:</span>
                <button
                  v-for="d in QUICK_SHELF_LIFE_DAYS"
                  :key="d"
                  type="button"
                  class="quick-day-chip"
                  @click="setQuickExpiry(d)"
                >
                  +{{ d }} дн.
                </button>
              </div>
            </div>

            <!-- Категория, зона, количество, цена -->
            <div class="form-grid-2">
              <div class="field">
                <label class="field-label" for="item-category">Категория</label>
                <select id="item-category" v-model="form.category" class="select">
                  <option v-for="c in CATEGORIES" :key="c.value" :value="c.value">
                    {{ c.label }}
                  </option>
                </select>
              </div>
              <div class="field">
                <label class="field-label" for="item-zone">Зона хранения</label>
                <select id="item-zone" v-model="form.zone" class="select">
                  <option v-for="z in STORAGE_ZONES" :key="z.value" :value="z.value">
                    {{ z.label }}
                  </option>
                </select>
              </div>
            </div>

            <div class="form-grid-3">
              <div class="field">
                <label class="field-label" for="item-qty">Количество *</label>
                <input
                  id="item-qty"
                  v-model.number="form.quantity"
                  type="number"
                  step="any"
                  min="0.01"
                  class="input tabular"
                  required
                >
              </div>
              <div class="field">
                <label class="field-label" for="item-unit">Единица</label>
                <select id="item-unit" v-model="form.unit" class="select">
                  <option v-for="u in UNITS" :key="u.value" :value="u.value">
                    {{ u.label }}
                  </option>
                </select>
              </div>
              <div class="field">
                <label class="field-label" for="item-price">Цена ({{ currencySymbol }})</label>
                <input
                  id="item-price"
                  v-model.number="form.price"
                  type="number"
                  step="0.01"
                  min="0"
                  class="input tabular"
                  placeholder="0"
                >
                <span v-if="previewUnitPrice" class="field-hint tabular">{{ previewUnitPrice }}</span>
              </div>
            </div>

            <!-- КБЖУ -->
            <div class="section-box">
              <div class="section-box-head">
                <span class="section-box-title">КБЖУ ({{ basisLabel }})</span>
                <div class="basis-toggle">
                  <button
                    type="button"
                    class="basis-btn"
                    :class="{ active: form.nutritionBasis === 'PER_100' }"
                    @click="form.nutritionBasis = 'PER_100'"
                  >
                    На 100 г/мл
                  </button>
                  <button
                    type="button"
                    class="basis-btn"
                    :class="{ active: form.nutritionBasis === 'PER_UNIT' }"
                    @click="form.nutritionBasis = 'PER_UNIT'"
                  >
                    На 1 шт/ед.
                  </button>
                </div>
              </div>

              <div class="form-grid-4">
                <div class="field">
                  <label class="field-label" for="item-kcal">Ккал</label>
                  <input id="item-kcal" v-model.number="form.caloriesKcal" type="number" step="0.1" min="0" class="input tabular">
                </div>
                <div class="field">
                  <label class="field-label" for="item-p">Белки, г</label>
                  <input id="item-p" v-model.number="form.proteinG" type="number" step="0.1" min="0" class="input tabular">
                </div>
                <div class="field">
                  <label class="field-label" for="item-f">Жиры, г</label>
                  <input id="item-f" v-model.number="form.fatG" type="number" step="0.1" min="0" class="input tabular">
                </div>
                <div class="field">
                  <label class="field-label" for="item-c">Углеводы, г</label>
                  <input id="item-c" v-model.number="form.carbsG" type="number" step="0.1" min="0" class="input tabular">
                </div>
              </div>

              <div class="nutrition-preview tabular">
                Итого на весь продукт:
                <strong>{{ formatNumber(previewTotalNutrition.caloriesKcal, 0) }} ккал</strong> ·
                Б {{ formatNumber(previewTotalNutrition.proteinG, 1) }} г ·
                Ж {{ formatNumber(previewTotalNutrition.fatG, 1) }} г ·
                У {{ formatNumber(previewTotalNutrition.carbsG, 1) }} г
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="item-notes">Заметка</label>
              <input
                id="item-notes"
                v-model="form.notes"
                type="text"
                class="input"
                placeholder="Например: после вскрытия хранить 3 дня"
              >
            </div>

            <label class="checkbox-row">
              <input v-model="form.saveAsTemplate" type="checkbox">
              <span>
                <strong>Запомнить КБЖУ и цену</strong> — продукт сохранится в каталоге для быстрого ввода в будущем
              </span>
            </label>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="fridge.closeItemModal()">
              Отмена
            </button>
            <button type="submit" class="btn btn-primary" :disabled="fridge.saving.value">
              {{ fridge.saving.value ? 'Сохранение…' : (isEditMode ? 'Сохранить изменения' : 'Добавить в холодильник') }}
            </button>
          </div>
        </form>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.form-error {
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background: var(--danger-bg);
  border: 1px solid var(--danger-border);
  color: var(--danger-strong);
  font-size: 13px;
  font-weight: 500;
}

.autocomplete-field {
  position: relative;
}

.suggestions-dropdown {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 4px);
  z-index: 20;
  background: var(--surface);
  border: 1px solid var(--border-strong);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  padding: 6px;
  max-height: 250px;
  overflow-y: auto;
}

.suggestions-title {
  padding: 4px 8px 6px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-muted);
}

.suggestion-item {
  width: 100%;
  border: none;
  background: transparent;
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  text-align: left;
}

.suggestion-item:hover {
  background: var(--accent-soft);
}

.suggestion-main {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.suggestion-main strong {
  font-size: 13px;
  font-weight: 650;
}

.suggestion-brand {
  font-size: 11px;
  color: var(--text-muted);
}

.suggestion-meta {
  display: flex;
  gap: 4px;
  font-size: 11.5px;
  color: var(--text-secondary);
  white-space: nowrap;
}

.section-box {
  padding: 14px;
  border-radius: var(--radius-md);
  background: var(--surface-muted);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-box-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
}

.section-box-title {
  font-size: 13px;
  font-weight: 700;
  color: var(--text);
}

.quick-days {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
}

.quick-days-label {
  font-size: 12px;
  color: var(--text-muted);
}

.quick-day-chip {
  height: 26px;
  padding: 0 9px;
  border-radius: var(--radius-full);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
}

.quick-day-chip:hover {
  border-color: var(--accent);
  color: var(--accent);
  background: var(--accent-soft);
}

.basis-toggle {
  display: inline-flex;
  padding: 2px;
  border-radius: var(--radius-sm);
  background: var(--surface);
  border: 1px solid var(--border);
}

.basis-btn {
  border: none;
  background: transparent;
  padding: 4px 9px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-secondary);
}

.basis-btn.active {
  background: var(--accent);
  color: #fff;
}

.nutrition-preview {
  font-size: 12.5px;
  color: var(--text-secondary);
  padding: 8px 10px;
  border-radius: var(--radius-sm);
  background: var(--surface);
  border: 1px solid var(--border);
}

.checkbox-row {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  font-size: 12.5px;
  color: var(--text-secondary);
  cursor: pointer;
}

.checkbox-row input {
  margin-top: 2px;
  accent-color: var(--accent);
  width: 15px;
  height: 15px;
  flex-shrink: 0;
}
</style>
