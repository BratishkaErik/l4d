import type { ActivityLevel, FitnessGoal, NutritionProfileDto } from '~/types/api'

export interface ActivityOption {
  value: ActivityLevel
  label: string
  shortLabel: string
  factor: number
}

export interface GoalOption {
  value: FitnessGoal
  label: string
  multiplier: number
  proteinPerKg: number
  fatPerKg: number
}

export const ACTIVITY_OPTIONS: ActivityOption[] = [
  { value: 'SEDENTARY', label: 'Минимальная (сидячая работа)', shortLabel: 'Мин.', factor: 1.2 },
  { value: 'LIGHT', label: 'Лёгкая (1–3 тренировки/нед.)', shortLabel: 'Лёгкая', factor: 1.375 },
  { value: 'MODERATE', label: 'Средняя (3–5 тренировок/нед.)', shortLabel: 'Средняя', factor: 1.55 },
  { value: 'ACTIVE', label: 'Высокая (6–7 тренировок/нед.)', shortLabel: 'Высокая', factor: 1.725 },
  { value: 'VERY_ACTIVE', label: 'Очень высокая (физ. труд / спорт)', shortLabel: 'Макс.', factor: 1.9 },
]

export const GOAL_OPTIONS: GoalOption[] = [
  { value: 'LOSE', label: 'Похудение (−15%)', multiplier: 0.85, proteinPerKg: 2.0, fatPerKg: 0.85 },
  { value: 'MAINTAIN', label: 'Поддержание веса', multiplier: 1.0, proteinPerKg: 1.6, fatPerKg: 0.95 },
  { value: 'GAIN', label: 'Набор массы (+12%)', multiplier: 1.12, proteinPerKg: 1.8, fatPerKg: 1.0 },
]

export const DEFAULT_NUTRITION_PROFILE: NutritionProfileDto = {
  gender: 'MALE',
  ageYears: 25,
  heightCm: 178,
  weightKg: 75,
  activityLevel: 'MODERATE',
  goal: 'MAINTAIN',
  peopleCount: 1,
}

export interface NutritionCalculationResult {
  bmr: number
  tdee: number
  targetCalories: number
  proteinG: number
  fatG: number
  carbsG: number
  bmi: number
  bmiLabel: string
  bmiTone: 'warn' | 'fresh' | 'danger'
  waterLiters: number
  totalHouseholdCalories: number
}

/**
 * Расчёт суточной нормы калорий и БЖУ по формуле Миффлина–Сан-Жеора.
 */
export function calculateDailyNutrition(profile: NutritionProfileDto): NutritionCalculationResult {
  const weight = Math.max(25, Math.min(300, Number(profile.weightKg) || 70))
  const height = Math.max(100, Math.min(250, Number(profile.heightCm) || 175))
  const age = Math.max(10, Math.min(110, Number(profile.ageYears) || 25))
  const people = Math.max(1, Math.min(20, Math.round(Number(profile.peopleCount) || 1)))

  const activity = ACTIVITY_OPTIONS.find(a => a.value === profile.activityLevel) ?? ACTIVITY_OPTIONS[2]!
  const goal = GOAL_OPTIONS.find(g => g.value === profile.goal) ?? GOAL_OPTIONS[1]!

  const genderOffset = profile.gender === 'MALE' ? 5 : -161
  const bmrRaw = 10 * weight + 6.25 * height - 5 * age + genderOffset
  const bmr = Math.max(900, Math.round(bmrRaw))

  const tdee = Math.round(bmr * activity.factor)
  const targetCalories = Math.max(1100, Math.round((tdee * goal.multiplier) / 10) * 10)

  const proteinG = Math.round(weight * goal.proteinPerKg)
  const fatG = Math.round(weight * goal.fatPerKg)
  const remainingKcal = Math.max(0, targetCalories - proteinG * 4 - fatG * 9)
  const carbsG = Math.round(remainingKcal / 4)

  const heightM = height / 100
  const bmi = Math.round((weight / (heightM * heightM)) * 10) / 10
  let bmiLabel = 'Норма'
  let bmiTone: 'warn' | 'fresh' | 'danger' = 'fresh'
  if (bmi < 18.5) {
    bmiLabel = 'Ниже нормы'
    bmiTone = 'warn'
  }
  else if (bmi >= 25 && bmi < 30) {
    bmiLabel = 'Повышенный'
    bmiTone = 'warn'
  }
  else if (bmi >= 30) {
    bmiLabel = 'Высокий'
    bmiTone = 'danger'
  }

  const waterLiters = Math.round((weight * 30) / 100) / 10

  return {
    bmr,
    tdee,
    targetCalories,
    proteinG,
    fatG,
    carbsG,
    bmi,
    bmiLabel,
    bmiTone,
    waterLiters,
    totalHouseholdCalories: targetCalories * people,
  }
}

export function calcCoverageDays(available: number, dailyNeed: number): number {
  if (!dailyNeed || dailyNeed <= 0 || !available || available <= 0) return 0
  return Math.round((available / dailyNeed) * 10) / 10
}
