<script setup lang="ts">
import type { FoodCategory, FoodTemplateDto } from '~/types/api'
import { CATEGORIES, CATEGORY_MAP } from '~/config/constants'
import { formatNumber, formatPrice, formatQuantity } from '~/utils/format'
import { formatNutritionBasisLabel } from '~/utils/nutrition'

const fridge = useFridge()
const search = ref('')
const categoryFilter = ref<'ALL' | FoodCategory>('ALL')

const modalOpen = ref(false)
const editingTemplate = ref<FoodTemplateDto | null>(null)

const filteredTemplates = computed(() => {
  let list = [...fridge.templates.value]
  if (search.value.trim()) {
    const q = search.value.trim().toLowerCase()
    list = list.filter(
      t =>
        t.name.toLowerCase().includes(q)
        || (t.brand && t.brand.toLowerCase().includes(q)),
    )
  }
  if (categoryFilter.value !== 'ALL') {
    list = list.filter(t => t.category === categoryFilter.value)
  }
  return list
})

function openCreate() {
  editingTemplate.value = null
  modalOpen.value = true
}

function openEdit(tpl: FoodTemplateDto) {
  editingTemplate.value = tpl
  modalOpen.value = true
}

function addToFridge(tpl: FoodTemplateDto) {
  fridge.openAddModal({
    templateId: tpl.id,
    name: tpl.name,
    brand: tpl.brand,
    category: tpl.category,
    zone: tpl.defaultZone,
    quantity: tpl.defaultQuantity,
    unit: tpl.defaultUnit,
    price: tpl.defaultPrice,
    nutritionBasis: tpl.nutritionBasis,
    nutrition: { ...tpl.nutrition },
    shelfLifeDays: tpl.defaultShelfLifeDays,
    notes: tpl.notes,
  })
}

async function handleDelete(tpl: FoodTemplateDto) {
  if (!import.meta.client) return
  if (window.confirm(`Удалить «${tpl.name}» из каталога? Продукты в холодильнике останутся.`)) {
    await fridge.deleteTemplate(tpl.id)
  }
}
</script>

<template>
  <div class="catalog-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">Каталог продуктов</h1>
        <p class="page-subtitle">
          Запомненные КБЖУ, цены и типичный срок годности. Добавляйте в холодильник в один клик.
        </p>
      </div>
      <button type="button" class="btn btn-primary" @click="openCreate">
        + Новый шаблон
      </button>
    </div>

    <div class="toolbar card">
      <input
        v-model="search"
        type="search"
        class="input search-field"
        placeholder="Поиск в каталоге по названию или бренду…"
      >
      <select v-model="categoryFilter" class="select cat-select" aria-label="Категория">
        <option value="ALL">Все категории</option>
        <option v-for="c in CATEGORIES" :key="c.value" :value="c.value">
          {{ c.label }}
        </option>
      </select>
    </div>

    <div v-if="filteredTemplates.length === 0" class="empty-state">
      <div class="empty-state-icon">📖</div>
      <h3>Шаблоны не найдены</h3>
      <p>
        Когда вы добавляете продукт в холодильник с галочкой «Запомнить КБЖУ и цену», он автоматически появляется здесь.
      </p>
      <button type="button" class="btn btn-primary" @click="openCreate">
        Создать шаблон вручную
      </button>
    </div>

    <div v-else class="tpl-grid">
      <article v-for="tpl in filteredTemplates" :key="tpl.id" class="tpl-card card">
        <div class="tpl-head">
          <div class="tpl-id">
            <CategoryIcon :category="tpl.category" :name="tpl.name" :size="38" />
            <div class="tpl-titles">
              <h3>{{ tpl.name }}</h3>
              <p>
                <span v-if="tpl.brand">{{ tpl.brand }} · </span>
                <span>{{ (CATEGORY_MAP[tpl.category] ?? CATEGORY_MAP.OTHER).shortLabel }}</span>
              </p>
            </div>
          </div>
          <span class="badge badge-neutral tabular">×{{ tpl.usageCount }}</span>
        </div>

        <div class="tpl-stats tabular">
          <div class="stat-cell">
            <small>Цена</small>
            <strong>{{ formatPrice(tpl.defaultPrice, tpl.currency) }}</strong>
          </div>
          <div class="stat-cell">
            <small>Упаковка</small>
            <strong>{{ formatQuantity(tpl.defaultQuantity, tpl.defaultUnit) }}</strong>
          </div>
          <div class="stat-cell">
            <small>Срок</small>
            <strong>~{{ tpl.defaultShelfLifeDays }} дн.</strong>
          </div>
        </div>

        <div class="tpl-nutrition tabular">
          <span class="nut-kcal">
            {{ formatNumber(tpl.nutrition.caloriesKcal, 0) }} ккал
          </span>
          <span class="nut-basis">
            {{ formatNutritionBasisLabel(tpl.nutritionBasis, tpl.defaultUnit) }}
          </span>
          <div class="nut-macros">
            <span>Б {{ formatNumber(tpl.nutrition.proteinG, 1) }}</span>
            <span>Ж {{ formatNumber(tpl.nutrition.fatG, 1) }}</span>
            <span>У {{ formatNumber(tpl.nutrition.carbsG, 1) }}</span>
          </div>
        </div>

        <div class="tpl-actions">
          <button type="button" class="btn btn-primary btn-sm grow" @click="addToFridge(tpl)">
            + В холодильник
          </button>
          <button type="button" class="btn btn-secondary btn-sm" @click="openEdit(tpl)">
            Изм.
          </button>
          <button
            type="button"
            class="btn btn-ghost btn-sm del-btn"
            aria-label="Удалить шаблон"
            @click="handleDelete(tpl)"
          >
            ×
          </button>
        </div>
      </article>
    </div>

    <TemplateModal
      :open="modalOpen"
      :template="editingTemplate"
      @close="modalOpen = false"
    />
  </div>
</template>

<style scoped>
.catalog-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.toolbar {
  padding: 12px 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.search-field {
  flex: 1 1 260px;
}

.cat-select {
  width: auto;
  min-width: 190px;
}

.tpl-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.tpl-card {
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.tpl-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
}

.tpl-id {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.tpl-emoji {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  display: grid;
  place-items: center;
  font-size: 19px;
  flex-shrink: 0;
}

.tpl-titles h3 {
  margin: 0;
  font-size: 15px;
  font-weight: 700;
  line-height: 1.25;
}

.tpl-titles p {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--text-muted);
}

.tpl-stats {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}

.stat-cell {
  padding: 8px;
  border-radius: var(--radius-sm);
  background: var(--surface-muted);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.stat-cell small {
  font-size: 10.5px;
  color: var(--text-muted);
  font-weight: 600;
}

.stat-cell strong {
  font-size: 12.5px;
  font-weight: 700;
}

.tpl-nutrition {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
}

.nut-kcal {
  font-weight: 700;
  color: var(--kcal-color);
}

.nut-basis {
  color: var(--text-muted);
}

.nut-macros {
  margin-left: auto;
  display: flex;
  gap: 6px;
  color: var(--text-secondary);
  font-weight: 600;
}

.tpl-actions {
  margin-top: auto;
  display: flex;
  align-items: center;
  gap: 6px;
}

.grow {
  flex: 1;
}

.del-btn:hover {
  color: var(--danger-strong);
  background: var(--danger-bg);
}

@media (max-width: 1024px) {
  .tpl-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .tpl-grid {
    grid-template-columns: 1fr;
  }
}
</style>
