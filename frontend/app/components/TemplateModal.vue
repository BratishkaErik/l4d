<script setup lang="ts">
import type {
  FoodCategory,
  FoodTemplateDto,
  NutritionBasis,
  StorageZone,
  UnitType,
} from '~/types/api'
import { CATEGORIES, CURRENCY_MAP, STORAGE_ZONES, UNITS } from '~/config/constants'
import { formatNutritionBasisLabel } from '~/utils/nutrition'

const props = defineProps<{
  open: boolean
  template: FoodTemplateDto | null
}>()

const emit = defineEmits<{
  close: []
  saved: []
}>()

const fridge = useFridge()
const isEdit = computed(() => props.template !== null)

const form = reactive({
  name: '',
  brand: '',
  category: 'DAIRY' as FoodCategory,
  defaultZone: 'MAIN' as StorageZone,
  defaultUnit: 'GRAM' as UnitType,
  defaultQuantity: 500,
  defaultShelfLifeDays: 7,
  defaultPrice: 0,
  nutritionBasis: 'PER_100' as NutritionBasis,
  caloriesKcal: 0,
  proteinG: 0,
  fatG: 0,
  carbsG: 0,
  notes: '',
})

const formError = ref<string | null>(null)

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    formError.value = null
    const t = props.template
    if (t) {
      form.name = t.name
      form.brand = t.brand ?? ''
      form.category = t.category
      form.defaultZone = t.defaultZone
      form.defaultUnit = t.defaultUnit
      form.defaultQuantity = t.defaultQuantity
      form.defaultShelfLifeDays = t.defaultShelfLifeDays
      form.defaultPrice = t.defaultPrice
      form.nutritionBasis = t.nutritionBasis
      form.caloriesKcal = t.nutrition.caloriesKcal
      form.proteinG = t.nutrition.proteinG
      form.fatG = t.nutrition.fatG
      form.carbsG = t.nutrition.carbsG
      form.notes = t.notes ?? ''
    }
    else {
      form.name = ''
      form.brand = ''
      form.category = 'DAIRY'
      form.defaultZone = 'MAIN'
      form.defaultUnit = 'GRAM'
      form.defaultQuantity = 500
      form.defaultShelfLifeDays = 7
      form.defaultPrice = 0
      form.nutritionBasis = 'PER_100'
      form.caloriesKcal = 0
      form.proteinG = 0
      form.fatG = 0
      form.carbsG = 0
      form.notes = ''
    }
  },
)

const currencySymbol = computed(() => CURRENCY_MAP[fridge.settings.value.currency]?.symbol ?? '₸')
const basisLabel = computed(() => formatNutritionBasisLabel(form.nutritionBasis, form.defaultUnit))

async function submit() {
  formError.value = null
  if (!form.name.trim()) {
    formError.value = 'Укажите название продукта.'
    return
  }

  const payload = {
    name: form.name.trim(),
    brand: form.brand.trim() || null,
    category: form.category,
    defaultZone: form.defaultZone,
    defaultUnit: form.defaultUnit,
    defaultQuantity: Math.max(0.01, Number(form.defaultQuantity) || 1),
    defaultShelfLifeDays: Math.max(1, Math.round(Number(form.defaultShelfLifeDays) || 7)),
    defaultPrice: Math.max(0, Number(form.defaultPrice) || 0),
    currency: fridge.settings.value.currency,
    nutritionBasis: form.nutritionBasis,
    nutrition: {
      caloriesKcal: Math.max(0, Number(form.caloriesKcal) || 0),
      proteinG: Math.max(0, Number(form.proteinG) || 0),
      fatG: Math.max(0, Number(form.fatG) || 0),
      carbsG: Math.max(0, Number(form.carbsG) || 0),
    },
    notes: form.notes.trim() || null,
  }

  const res = isEdit.value && props.template
    ? await fridge.updateTemplate(props.template.id, payload)
    : await fridge.createTemplate(payload)

  if (res) {
    emit('saved')
    emit('close')
  }
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal-backdrop" @click.self="emit('close')">
        <form class="modal-panel" @submit.prevent="submit">
          <div class="modal-header">
            <h2 class="modal-title">
              {{ isEdit ? 'Редактировать шаблон' : 'Новый продукт в каталог' }}
            </h2>
            <button type="button" class="btn btn-ghost btn-icon" aria-label="Закрыть" @click="emit('close')">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <div class="modal-body">
            <div v-if="formError" class="tpl-error">{{ formError }}</div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field-label" for="tpl-name">Название *</label>
                <input id="tpl-name" v-model="form.name" type="text" class="input" required placeholder="Например, Творог 5%">
              </div>
              <div class="field">
                <label class="field-label" for="tpl-brand">Бренд</label>
                <input id="tpl-brand" v-model="form.brand" type="text" class="input" placeholder="Amiran, Алель Агро…">
              </div>
            </div>

            <div class="form-grid-2">
              <div class="field">
                <label class="field-label" for="tpl-category">Категория</label>
                <select id="tpl-category" v-model="form.category" class="select">
                  <option v-for="c in CATEGORIES" :key="c.value" :value="c.value">
                    {{ c.label }}
                  </option>
                </select>
              </div>
              <div class="field">
                <label class="field-label" for="tpl-zone">Зона по умолчанию</label>
                <select id="tpl-zone" v-model="form.defaultZone" class="select">
                  <option v-for="z in STORAGE_ZONES" :key="z.value" :value="z.value">
                    {{ z.label }}
                  </option>
                </select>
              </div>
            </div>

            <div class="form-grid-4">
              <div class="field">
                <label class="field-label" for="tpl-qty">Кол-во</label>
                <input id="tpl-qty" v-model.number="form.defaultQuantity" type="number" step="any" min="0.01" class="input tabular">
              </div>
              <div class="field">
                <label class="field-label" for="tpl-unit">Ед.</label>
                <select id="tpl-unit" v-model="form.defaultUnit" class="select">
                  <option v-for="u in UNITS" :key="u.value" :value="u.value">{{ u.shortLabel }}</option>
                </select>
              </div>
              <div class="field">
                <label class="field-label" for="tpl-days">Срок (дн.)</label>
                <input id="tpl-days" v-model.number="form.defaultShelfLifeDays" type="number" min="1" class="input tabular">
              </div>
              <div class="field">
                <label class="field-label" for="tpl-price">Цена ({{ currencySymbol }})</label>
                <input id="tpl-price" v-model.number="form.defaultPrice" type="number" step="0.01" min="0" class="input tabular">
              </div>
            </div>

            <div class="tpl-nutrition-box">
              <div class="tpl-nut-head">
                <strong>КБЖУ ({{ basisLabel }})</strong>
                <div class="basis-toggle">
                  <button type="button" class="basis-btn" :class="{ active: form.nutritionBasis === 'PER_100' }" @click="form.nutritionBasis = 'PER_100'">На 100 г/мл</button>
                  <button type="button" class="basis-btn" :class="{ active: form.nutritionBasis === 'PER_UNIT' }" @click="form.nutritionBasis = 'PER_UNIT'">На 1 шт/ед.</button>
                </div>
              </div>
              <div class="form-grid-4">
                <div class="field">
                  <label class="field-label" for="tpl-kcal">Ккал</label>
                  <input id="tpl-kcal" v-model.number="form.caloriesKcal" type="number" step="0.1" min="0" class="input tabular">
                </div>
                <div class="field">
                  <label class="field-label" for="tpl-p">Белки</label>
                  <input id="tpl-p" v-model.number="form.proteinG" type="number" step="0.1" min="0" class="input tabular">
                </div>
                <div class="field">
                  <label class="field-label" for="tpl-f">Жиры</label>
                  <input id="tpl-f" v-model.number="form.fatG" type="number" step="0.1" min="0" class="input tabular">
                </div>
                <div class="field">
                  <label class="field-label" for="tpl-c">Углеводы</label>
                  <input id="tpl-c" v-model.number="form.carbsG" type="number" step="0.1" min="0" class="input tabular">
                </div>
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="tpl-notes">Заметка</label>
              <input id="tpl-notes" v-model="form.notes" type="text" class="input" placeholder="Необязательно">
            </div>
          </div>

          <div class="modal-footer">
            <button type="button" class="btn btn-secondary" @click="emit('close')">Отмена</button>
            <button type="submit" class="btn btn-primary" :disabled="fridge.saving.value">
              {{ fridge.saving.value ? 'Сохранение…' : 'Сохранить' }}
            </button>
          </div>
        </form>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.tpl-error {
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background: var(--danger-bg);
  border: 1px solid var(--danger-border);
  color: var(--danger-strong);
  font-size: 13px;
}

.tpl-nutrition-box {
  padding: 14px;
  border-radius: var(--radius-md);
  background: var(--surface-muted);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.tpl-nut-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  flex-wrap: wrap;
  font-size: 13px;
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
</style>
