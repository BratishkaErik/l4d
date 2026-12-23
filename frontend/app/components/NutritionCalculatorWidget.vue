<script setup lang="ts">
import type { ActivityLevel, FitnessGoal, Gender, NutritionProfileDto } from '~/types/api'
import {
  ACTIVITY_OPTIONS,
  DEFAULT_NUTRITION_PROFILE,
  GOAL_OPTIONS,
  calcCoverageDays,
  calculateDailyNutrition,
} from '~/utils/bmr'
import { formatNumber } from '~/utils/format'

const props = withDefaults(defineProps<{
  /** Развёрнуто ли содержимое по умолчанию */
  defaultExpanded?: boolean
  /** Можно ли сворачивать виджет */
  collapsible?: boolean
}>(), {
  defaultExpanded: false,
  collapsible: true,
})

const fridge = useFridge()
const expanded = ref(props.defaultExpanded)

const profile = reactive<NutritionProfileDto>({ ...DEFAULT_NUTRITION_PROFILE })

function syncFromSettings() {
  const saved = fridge.settings.value.nutritionProfile
  if (saved) {
    profile.gender = saved.gender
    profile.ageYears = saved.ageYears
    profile.heightCm = saved.heightCm
    profile.weightKg = saved.weightKg
    profile.activityLevel = saved.activityLevel
    profile.goal = saved.goal
    profile.peopleCount = saved.peopleCount || 1
  }
}

watch(() => fridge.settings.value.nutritionProfile, syncFromSettings, { immediate: true })

const calc = computed(() => calculateDailyNutrition(profile))

const summary = computed(() => fridge.summary.value)

const householdDaily = computed(() => {
  const people = Math.max(1, Math.round(Number(profile.peopleCount) || 1))
  return {
    people,
    calories: calc.value.targetCalories * people,
    proteinG: calc.value.proteinG * people,
    fatG: calc.value.fatG * people,
    carbsG: calc.value.carbsG * people,
  }
})

const coverage = computed(() => ({
  caloriesDays: calcCoverageDays(summary.value.totalCaloriesKcal, householdDaily.value.calories),
  proteinDays: calcCoverageDays(summary.value.totalProteinG, householdDaily.value.proteinG),
  fatDays: calcCoverageDays(summary.value.totalFatG, householdDaily.value.fatG),
  carbsDays: calcCoverageDays(summary.value.totalCarbsG, householdDaily.value.carbsG),
}))

const isApplied = computed(() =>
  fridge.settings.value.dailyCalorieGoal === calc.value.targetCalories
  && JSON.stringify(fridge.settings.value.nutritionProfile ?? null) === JSON.stringify({
    gender: profile.gender,
    ageYears: Number(profile.ageYears),
    heightCm: Number(profile.heightCm),
    weightKg: Number(profile.weightKg),
    activityLevel: profile.activityLevel,
    goal: profile.goal,
    peopleCount: Math.max(1, Math.round(Number(profile.peopleCount) || 1)),
  }),
)

function setGender(value: Gender) {
  profile.gender = value
}

function setActivity(value: ActivityLevel) {
  profile.activityLevel = value
}

function setGoal(value: FitnessGoal) {
  profile.goal = value
}

function coverageBarWidth(days: number): number {
  if (days <= 0) return 0
  return Math.min(100, Math.round((days / 7) * 100))
}

async function applyToSettings() {
  const cleanProfile: NutritionProfileDto = {
    gender: profile.gender,
    ageYears: Math.max(10, Math.min(110, Math.round(Number(profile.ageYears) || 25))),
    heightCm: Math.max(100, Math.min(250, Math.round(Number(profile.heightCm) || 175))),
    weightKg: Math.max(25, Math.min(300, Math.round((Number(profile.weightKg) || 70) * 10) / 10)),
    activityLevel: profile.activityLevel,
    goal: profile.goal,
    peopleCount: Math.max(1, Math.min(20, Math.round(Number(profile.peopleCount) || 1))),
  }

  await fridge.updateSettings({
    ...fridge.settings.value,
    dailyCalorieGoal: calc.value.targetCalories,
    nutritionProfile: cleanProfile,
  })
}
</script>

<template>
  <section class="calc-widget card" aria-label="Калькулятор нормы КБЖУ по параметрам человека">
    <div
      class="calc-head"
      :class="{ 'is-clickable': collapsible }"
      :role="collapsible ? 'button' : undefined"
      :tabindex="collapsible ? 0 : undefined"
      :aria-expanded="collapsible ? expanded : undefined"
      @click="collapsible && (expanded = !expanded)"
      @keydown.enter.prevent="collapsible && (expanded = !expanded)"
      @keydown.space.prevent="collapsible && (expanded = !expanded)"
    >
      <div class="calc-head-left">
        <span class="calc-icon" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="5" r="3" />
            <path d="M5 20a7 7 0 0 1 14 0" />
          </svg>
        </span>
        <div>
          <h2 class="calc-title">Калькулятор нормы на человека</h2>
          <p class="calc-subtitle tabular">
            {{ profile.weightKg }} кг · {{ profile.heightCm }} см · {{ profile.ageYears }} лет
            <span v-if="householdDaily.people > 1"> · на {{ householdDaily.people }} чел.</span>
            — формула Миффлина–Сан-Жеора
          </p>
        </div>
      </div>

      <div class="calc-head-right tabular">
        <span class="head-chip chip-kcal">
          {{ formatNumber(calc.targetCalories, 0) }} ккал/д
        </span>
        <span class="head-chip chip-days">
          Холодильника хватит на {{ formatNumber(coverage.caloriesDays, 1) }} дн.
        </span>
        <span
          v-if="collapsible"
          class="chevron"
          :class="{ rotated: expanded }"
          aria-hidden="true"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </span>
      </div>
    </div>

    <div v-show="!collapsible || expanded" class="calc-body">
      <div class="calc-grid">
        <!-- Параметры человека -->
        <div class="params-col">
          <div class="param-row-top">
            <div class="field">
              <span class="field-label">Пол</span>
              <div class="seg-group">
                <button
                  type="button"
                  class="seg-btn"
                  :class="{ active: profile.gender === 'MALE' }"
                  @click="setGender('MALE')"
                >
                  Мужской
                </button>
                <button
                  type="button"
                  class="seg-btn"
                  :class="{ active: profile.gender === 'FEMALE' }"
                  @click="setGender('FEMALE')"
                >
                  Женский
                </button>
              </div>
            </div>

            <div class="field">
              <label class="field-label" for="calc-people">Человек</label>
              <input
                id="calc-people"
                v-model.number="profile.peopleCount"
                type="number"
                min="1"
                max="20"
                class="input tabular"
              >
            </div>
          </div>

          <div class="form-grid-3">
            <div class="field">
              <label class="field-label" for="calc-weight">Вес, кг</label>
              <input
                id="calc-weight"
                v-model.number="profile.weightKg"
                type="number"
                step="0.5"
                min="25"
                max="300"
                class="input tabular"
              >
            </div>
            <div class="field">
              <label class="field-label" for="calc-height">Рост, см</label>
              <input
                id="calc-height"
                v-model.number="profile.heightCm"
                type="number"
                min="100"
                max="250"
                class="input tabular"
              >
            </div>
            <div class="field">
              <label class="field-label" for="calc-age">Возраст</label>
              <input
                id="calc-age"
                v-model.number="profile.ageYears"
                type="number"
                min="10"
                max="110"
                class="input tabular"
              >
            </div>
          </div>

          <div class="field">
            <span class="field-label">Активность</span>
            <select
              :value="profile.activityLevel"
              class="select"
              aria-label="Уровень физической активности"
              @change="setActivity(($event.target as HTMLSelectElement).value as ActivityLevel)"
            >
              <option v-for="opt in ACTIVITY_OPTIONS" :key="opt.value" :value="opt.value">
                {{ opt.label }}
              </option>
            </select>
          </div>

          <div class="field">
            <span class="field-label">Цель</span>
            <div class="goal-pills">
              <button
                v-for="opt in GOAL_OPTIONS"
                :key="opt.value"
                type="button"
                class="goal-pill"
                :class="{ active: profile.goal === opt.value }"
                @click="setGoal(opt.value)"
              >
                {{ opt.label }}
              </button>
            </div>
          </div>
        </div>

        <!-- Результаты + сравнение с холодильником -->
        <div class="results-col">
          <div class="result-hero tabular">
            <div>
              <span class="result-caption">
                Дневная норма на 1 человека
              </span>
              <div class="result-kcal">
                <strong>{{ formatNumber(calc.targetCalories, 0) }}</strong>
                <span>ккал / день</span>
              </div>
              <small class="result-sub">
                Базовый обмен (BMR): {{ formatNumber(calc.bmr, 0) }} ·
                Поддержание (TDEE): {{ formatNumber(calc.tdee, 0) }}
              </small>
            </div>

            <div class="result-badges">
              <span
                class="badge"
                :class="{
                  'badge-fresh': calc.bmiTone === 'fresh',
                  'badge-soon': calc.bmiTone === 'warn',
                  'badge-expired': calc.bmiTone === 'danger',
                }"
              >
                ИМТ {{ formatNumber(calc.bmi, 1) }} · {{ calc.bmiLabel }}
              </span>
              <span class="badge badge-neutral">
                Вода ≈ {{ formatNumber(calc.waterLiters, 1) }} л/д
              </span>
            </div>
          </div>

          <div class="daily-macros tabular">
            <div class="dm-card dm-p">
              <small>Белки</small>
              <strong>{{ formatNumber(calc.proteinG, 0) }} г/д</strong>
            </div>
            <div class="dm-card dm-f">
              <small>Жиры</small>
              <strong>{{ formatNumber(calc.fatG, 0) }} г/д</strong>
            </div>
            <div class="dm-card dm-c">
              <small>Углеводы</small>
              <strong>{{ formatNumber(calc.carbsG, 0) }} г/д</strong>
            </div>
          </div>

          <div class="coverage-box tabular">
            <div class="coverage-head">
              <span>На сколько хватит текущего холодильника</span>
              <strong>
                {{ householdDaily.people > 1 ? `на ${householdDaily.people} чел.` : 'на 1 чел.' }}
                ({{ formatNumber(householdDaily.calories, 0) }} ккал/д)
              </strong>
            </div>

            <div class="cov-list">
              <div class="cov-row">
                <span class="cov-name">Калории</span>
                <div class="progress-track">
                  <div class="progress-fill" :style="{ width: `${coverageBarWidth(coverage.caloriesDays)}%`, background: 'var(--kcal-color)' }" />
                </div>
                <strong class="cov-days">{{ formatNumber(coverage.caloriesDays, 1) }} дн.</strong>
              </div>
              <div class="cov-row">
                <span class="cov-name">Белки</span>
                <div class="progress-track">
                  <div class="progress-fill" :style="{ width: `${coverageBarWidth(coverage.proteinDays)}%`, background: 'var(--protein-color)' }" />
                </div>
                <strong class="cov-days">{{ formatNumber(coverage.proteinDays, 1) }} дн.</strong>
              </div>
              <div class="cov-row">
                <span class="cov-name">Жиры</span>
                <div class="progress-track">
                  <div class="progress-fill" :style="{ width: `${coverageBarWidth(coverage.fatDays)}%`, background: 'var(--warn)' }" />
                </div>
                <strong class="cov-days">{{ formatNumber(coverage.fatDays, 1) }} дн.</strong>
              </div>
              <div class="cov-row">
                <span class="cov-name">Углеводы</span>
                <div class="progress-track">
                  <div class="progress-fill" :style="{ width: `${coverageBarWidth(coverage.carbsDays)}%`, background: 'var(--fresh)' }" />
                </div>
                <strong class="cov-days">{{ formatNumber(coverage.carbsDays, 1) }} дн.</strong>
              </div>
            </div>
          </div>

          <div class="calc-actions">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              :disabled="fridge.saving.value || isApplied"
              @click="applyToSettings"
            >
              {{ isApplied ? '✓ Сохранено как норма' : 'Сохранить как дневную норму' }}
            </button>
            <span class="calc-disclaimer">Ориентировочный расчёт (не мед. рекомендация)</span>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.calc-widget {
  overflow: hidden;
}

.calc-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 14px 18px;
  flex-wrap: wrap;
}

.calc-head.is-clickable {
  cursor: pointer;
  user-select: none;
  transition: background-color 0.15s ease;
}

.calc-head.is-clickable:hover {
  background: var(--surface-muted);
}

.calc-head-left {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.calc-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--accent-soft);
  color: var(--accent);
  display: grid;
  place-items: center;
  flex-shrink: 0;
}

.calc-title {
  margin: 0;
  font-size: 14.5px;
  font-weight: 700;
  line-height: 1.25;
}

.calc-subtitle {
  margin: 2px 0 0;
  font-size: 12px;
  color: var(--text-muted);
}

.calc-head-right {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.head-chip {
  padding: 4px 10px;
  border-radius: var(--radius-full);
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.chip-kcal {
  background: #fff7ed;
  color: var(--kcal-color);
  border: 1px solid #fed7aa;
}

.chip-days {
  background: var(--accent-soft);
  color: var(--accent);
  border: 1px solid var(--accent-border);
}

.chevron {
  display: grid;
  place-items: center;
  color: var(--text-muted);
  transition: transform 0.2s ease;
}

.chevron.rotated {
  transform: rotate(180deg);
}

.calc-body {
  padding: 16px 18px 18px;
  border-top: 1px solid var(--border);
  background: linear-gradient(180deg, var(--surface-muted) 0%, #ffffff 30%);
}

.calc-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
  gap: 18px;
}

.params-col,
.results-col {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.param-row-top {
  display: grid;
  grid-template-columns: minmax(0, 1.6fr) minmax(0, 1fr);
  gap: 10px;
}

.seg-group {
  display: grid;
  grid-template-columns: 1fr 1fr;
  padding: 2px;
  height: 38px;
  border-radius: var(--radius-md);
  background: var(--surface);
  border: 1px solid var(--border);
}

.seg-btn {
  border: none;
  background: transparent;
  border-radius: 9px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--text-secondary);
}

.seg-btn.active {
  background: var(--accent);
  color: #ffffff;
}

.goal-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.goal-pill {
  flex: 1 1 auto;
  height: 34px;
  padding: 0 10px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 600;
  transition: all 0.15s ease;
}

.goal-pill:hover {
  border-color: var(--border-strong);
  color: var(--text);
}

.goal-pill.active {
  border-color: var(--accent);
  background: var(--accent-soft);
  color: var(--accent);
}

.result-hero {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px;
  border-radius: var(--radius-md);
  background: var(--surface);
  border: 1px solid var(--border);
}

.result-caption {
  display: block;
  font-size: 11.5px;
  font-weight: 600;
  color: var(--text-muted);
}

.result-kcal {
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-top: 2px;
}

.result-kcal strong {
  font-size: 28px;
  font-weight: 750;
  letter-spacing: -0.025em;
  color: var(--kcal-color);
  line-height: 1.1;
}

.result-kcal span {
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: 600;
}

.result-sub {
  display: block;
  margin-top: 4px;
  font-size: 11.5px;
  color: var(--text-muted);
}

.result-badges {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 5px;
}

.daily-macros {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.dm-card {
  padding: 9px 10px;
  border-radius: var(--radius-md);
  display: flex;
  flex-direction: column;
  gap: 1px;
}

.dm-card small {
  font-size: 11px;
  font-weight: 600;
}

.dm-card strong {
  font-size: 15px;
}

.dm-p { background: #eff6ff; color: #1d4ed8; }
.dm-f { background: #fffbeb; color: #b45309; }
.dm-c { background: #f0fdf4; color: #15803d; }

.coverage-box {
  padding: 12px 14px;
  border-radius: var(--radius-md);
  background: var(--surface);
  border: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.coverage-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font-size: 12px;
  color: var(--text-secondary);
}

.cov-list {
  display: flex;
  flex-direction: column;
  gap: 7px;
}

.cov-row {
  display: grid;
  grid-template-columns: 74px minmax(0, 1fr) 54px;
  align-items: center;
  gap: 10px;
  font-size: 12px;
}

.cov-name {
  color: var(--text-secondary);
  font-weight: 500;
}

.cov-days {
  text-align: right;
  font-weight: 700;
}

.calc-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
}

.calc-disclaimer {
  font-size: 11px;
  color: var(--text-muted);
}

@media (max-width: 900px) {
  .calc-grid {
    grid-template-columns: 1fr;
  }
  .result-badges {
    align-items: flex-start;
  }
}

@media (max-width: 520px) {
  .param-row-top {
    grid-template-columns: 1fr;
  }
  .calc-head {
    padding: 12px 14px;
  }
  .calc-head-right {
    width: 100%;
    justify-content: flex-start;
  }
  .chevron {
    margin-left: auto;
  }
  .goal-pills {
    flex-direction: column;
  }
  .cov-row {
    grid-template-columns: 66px minmax(0, 1fr) 48px;
    gap: 8px;
  }
  .calc-actions .btn {
    width: 100%;
  }
}
</style>
