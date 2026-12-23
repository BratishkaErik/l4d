<script setup lang="ts">
import type { CurrencyCode, ExportBundleDto } from '~/types/api'
import type { ApiMode } from '~/types/domain'
import { CURRENCIES } from '~/config/constants'

const fridge = useFridge()
const toasts = useToasts()

const form = reactive({
  dangerThresholdDays: 0,
  warningThresholdDays: 3,
  currency: 'KZT' as CurrencyCode,
  dailyCalorieGoal: 2200,
})

const apiForm = reactive({
  mode: 'mock' as ApiMode,
  apiBase: '/api/v1',
})

const healthChecking = ref(false)
const healthResult = ref<{ ok: boolean; text: string } | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)

function syncFromState() {
  form.dangerThresholdDays = fridge.settings.value.dangerThresholdDays
  form.warningThresholdDays = fridge.settings.value.warningThresholdDays
  form.currency = fridge.settings.value.currency
  form.dailyCalorieGoal = fridge.settings.value.dailyCalorieGoal
  apiForm.mode = fridge.apiMode.value
  apiForm.apiBase = fridge.apiBase.value
}

watch(() => fridge.initialized.value, syncFromState, { immediate: true })
onMounted(syncFromState)

async function savePreferences() {
  await fridge.updateSettings({
    dangerThresholdDays: Number(form.dangerThresholdDays),
    warningThresholdDays: Math.max(Number(form.dangerThresholdDays) + 1, Number(form.warningThresholdDays)),
    currency: form.currency,
    dailyCalorieGoal: Number(form.dailyCalorieGoal) || 2200,
    nutritionProfile: fridge.settings.value.nutritionProfile ?? null,
  })
  syncFromState()
}

async function applyApiConfig() {
  healthResult.value = null
  await fridge.switchApiConfig(apiForm.mode, apiForm.apiBase)
  toasts.info(
    apiForm.mode === 'http' ? 'Переключено на Backend API' : 'Переключено на локальный режим',
    apiForm.mode === 'http' ? apiForm.apiBase : 'localStorage',
  )
}

async function testHealth() {
  healthChecking.value = true
  healthResult.value = null
  try {
    const res = await fridge.checkBackendHealth(apiForm.apiBase)
    healthResult.value = {
      ok: res.status === 'UP',
      text: `Ответ сервера: ${res.status}${res.service ? ` (${res.service})` : ''}`,
    }
  }
  catch (err) {
    healthResult.value = {
      ok: false,
      text: err instanceof Error ? err.message : 'Бэкенд не отвечает',
    }
  }
  finally {
    healthChecking.value = false
  }
}

async function handleExport() {
  if (!import.meta.client) return
  try {
    const bundle = await fridge.exportData()
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `l4d-fridge-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toasts.success('Бэкап сохранён')
  }
  catch (err) {
    toasts.error('Ошибка экспорта', err instanceof Error ? err.message : undefined)
  }
}

function triggerImport() {
  fileInput.value?.click()
}

async function handleFileSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  try {
    const text = await file.text()
    const parsed = JSON.parse(text) as ExportBundleDto
    await fridge.importData(parsed)
    syncFromState()
  }
  catch {
    toasts.error('Ошибка импорта', 'Не удалось прочитать JSON-файл')
  }
  finally {
    input.value = ''
  }
}

async function handleResetDemo() {
  if (!import.meta.client) return
  if (window.confirm('Сбросить локальные данные к стартовому демо-набору?')) {
    await fridge.resetDemoData()
    syncFromState()
  }
}
</script>

<template>
  <div class="settings-page">
    <div class="page-head">
      <div>
        <h1 class="page-title">Настройки и подключение API</h1>
        <p class="page-subtitle">
          Пороги цветовой индикации, валюта и переключение между локальным режимом и Kotlin Spring Boot бэкендом.
        </p>
      </div>
    </div>

    <div class="settings-grid">
      <!-- Правила светофора -->
      <section class="card card-pad">
        <h2 class="section-title">Цветовая индикация и цели</h2>
        <form class="settings-form" @submit.prevent="savePreferences">
          <div class="form-grid-2">
            <div class="field">
              <label class="field-label" for="s-danger">Красный порог (дней)</label>
              <input id="s-danger" v-model.number="form.dangerThresholdDays" type="number" min="-3" max="7" class="input tabular">
              <span class="field-hint">0 = просрочено и истекает сегодня</span>
            </div>
            <div class="field">
              <label class="field-label" for="s-warn">Жёлтый порог (дней)</label>
              <input id="s-warn" v-model.number="form.warningThresholdDays" type="number" min="1" max="30" class="input tabular">
              <span class="field-hint">Например, 3 = от 1 до 3 дней</span>
            </div>
          </div>

          <div class="threshold-preview">
            <StatusBadge status="EXPIRED" :label="`≤ ${form.dangerThresholdDays} дн.`" />
            <StatusBadge status="EXPIRING_SOON" :label="`${form.dangerThresholdDays + 1}–${Math.max(form.dangerThresholdDays + 1, form.warningThresholdDays)} дн.`" />
            <StatusBadge status="FRESH" :label="`> ${Math.max(form.dangerThresholdDays + 1, form.warningThresholdDays)} дн.`" />
          </div>

          <div class="form-grid-2">
            <div class="field">
              <label class="field-label" for="s-currency">Валюта по умолчанию</label>
              <select id="s-currency" v-model="form.currency" class="select">
                <option v-for="c in CURRENCIES" :key="c.value" :value="c.value">{{ c.label }}</option>
              </select>
            </div>
            <div class="field">
              <label class="field-label" for="s-goal">Норма калорий в день</label>
              <input id="s-goal" v-model.number="form.dailyCalorieGoal" type="number" min="500" max="10000" step="50" class="input tabular">
            </div>
          </div>

          <div class="form-actions">
            <button type="submit" class="btn btn-primary" :disabled="fridge.saving.value">
              Сохранить настройки
            </button>
          </div>
        </form>
      </section>

      <!-- Подключение Kotlin Backend -->
      <section class="card card-pad">
        <h2 class="section-title">Источник данных (Backend API)</h2>
        <div class="settings-form">
          <div class="mode-cards">
            <button
              type="button"
              class="mode-card"
              :class="{ active: apiForm.mode === 'mock' }"
              @click="apiForm.mode = 'mock'"
            >
              <strong>Демо (localStorage)</strong>
              <small>Работает прямо в браузере без бэкенда</small>
            </button>
            <button
              type="button"
              class="mode-card"
              :class="{ active: apiForm.mode === 'http' }"
              @click="apiForm.mode = 'http'"
            >
              <strong>Kotlin Spring Boot API</strong>
              <small>REST запросы через HttpFoodRepository</small>
            </button>
          </div>

          <div class="field">
            <label class="field-label" for="s-api-base">Base URL API</label>
            <input
              id="s-api-base"
              v-model="apiForm.apiBase"
              type="text"
              class="input mono"
              placeholder="/api/v1 или http://localhost:8080/api/v1"
            >
            <span class="field-hint">
              В проде Caddy проксирует <code>/api/*</code> на Spring Boot (порт 8080).
              Спецификация для бэкенда: <code>frontend/API_CONTRACT.md</code>.
            </span>
          </div>

          <div class="api-actions">
            <button type="button" class="btn btn-primary" @click="applyApiConfig">
              Применить режим
            </button>
            <button type="button" class="btn btn-secondary" :disabled="healthChecking" @click="testHealth">
              {{ healthChecking ? 'Проверка…' : 'Проверить /health' }}
            </button>
          </div>

          <div v-if="healthResult" class="health-box" :class="healthResult.ok ? 'health-ok' : 'health-fail'">
            {{ healthResult.text }}
          </div>
        </div>
      </section>
    </div>

    <!-- Резервное копирование -->
    <section class="card card-pad">
      <h2 class="section-title">Данные и перенос на бэкенд</h2>
      <p class="backup-desc">
        Экспортируйте текущие продукты, каталог шаблонов и настройки в JSON — этот же файл можно использовать для импорта в новый бэкенд (эндпоинт <code>POST /api/v1/fridge-items/import</code>).
      </p>
      <div class="backup-actions">
        <button type="button" class="btn btn-secondary" @click="handleExport">
          Экспортировать JSON
        </button>
        <button type="button" class="btn btn-secondary" @click="triggerImport">
          Импортировать JSON
        </button>
        <input ref="fileInput" type="file" accept="application/json" hidden @change="handleFileSelected">
        <button
          v-if="fridge.apiMode.value === 'mock'"
          type="button"
          class="btn btn-danger-soft"
          @click="handleResetDemo"
        >
          Сбросить демо-данные
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.settings-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.settings-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.settings-form {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.threshold-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding: 10px 12px;
  border-radius: var(--radius-md);
  background: var(--surface-muted);
  border: 1px solid var(--border);
}

.form-actions,
.api-actions,
.backup-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.mode-cards {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.mode-card {
  padding: 12px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
  background: var(--surface-muted);
  text-align: left;
  display: flex;
  flex-direction: column;
  gap: 3px;
}

.mode-card strong {
  font-size: 13px;
}

.mode-card small {
  font-size: 11.5px;
  color: var(--text-muted);
}

.mode-card.active {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent);
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 13px;
}

.health-box {
  padding: 10px 12px;
  border-radius: var(--radius-md);
  font-size: 13px;
  font-weight: 500;
}

.health-ok {
  background: var(--fresh-bg);
  border: 1px solid var(--fresh-border);
  color: var(--fresh-strong);
}

.health-fail {
  background: var(--danger-bg);
  border: 1px solid var(--danger-border);
  color: var(--danger-strong);
}

.backup-desc {
  margin: 0 0 12px;
  color: var(--text-secondary);
  font-size: 13px;
}

.backup-desc code,
.field-hint code {
  padding: 1px 5px;
  border-radius: 5px;
  background: var(--surface-muted);
  border: 1px solid var(--border);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 12px;
}

@media (max-width: 860px) {
  .settings-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 520px) {
  .mode-cards {
    grid-template-columns: 1fr;
  }
}
</style>
