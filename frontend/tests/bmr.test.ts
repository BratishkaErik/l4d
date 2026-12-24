import assert from 'node:assert/strict'
import test from 'node:test'
import { calcCoverageDays, calculateDailyNutrition, DEFAULT_NUTRITION_PROFILE } from '../app/utils/bmr.ts'

test('calculateDailyNutrition computes baseline male maintenance targets', () => {
  const result = calculateDailyNutrition(DEFAULT_NUTRITION_PROFILE)
  assert.equal(result.bmr, 1743)
  assert.equal(result.tdee, 2702)
  assert.equal(result.targetCalories, 2700)
  assert.equal(result.bmiLabel, 'Норма')
  assert.equal(result.bmiTone, 'fresh')
  assert.equal(result.totalHouseholdCalories, 2700)
})

test('calculateDailyNutrition scales household calories and goal multiplier', () => {
  const lose = calculateDailyNutrition({ ...DEFAULT_NUTRITION_PROFILE, goal: 'LOSE', peopleCount: 2 })
  const gain = calculateDailyNutrition({ ...DEFAULT_NUTRITION_PROFILE, goal: 'GAIN', peopleCount: 2 })
  assert.ok(lose.targetCalories < gain.targetCalories)
  assert.equal(lose.totalHouseholdCalories, lose.targetCalories * 2)
  assert.equal(gain.totalHouseholdCalories, gain.targetCalories * 2)
})

test('calculateDailyNutrition classifies BMI thresholds', () => {
  const low = calculateDailyNutrition({ ...DEFAULT_NUTRITION_PROFILE, heightCm: 180, weightKg: 55 })
  const high = calculateDailyNutrition({ ...DEFAULT_NUTRITION_PROFILE, heightCm: 170, weightKg: 100 })
  assert.equal(low.bmiTone, 'warn')
  assert.equal(high.bmiTone, 'danger')
})

test('calcCoverageDays handles zero and positive inputs', () => {
  assert.equal(calcCoverageDays(0, 2000), 0)
  assert.equal(calcCoverageDays(2000, 0), 0)
  assert.equal(calcCoverageDays(5400, 2700), 2)
})
