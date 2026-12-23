package ya.neznau.l4d.common

enum class FoodCategory {
    DAIRY, MEAT, VEGETABLES, FRUITS, DRINKS, BAKERY,
    GRAINS, SAUCES, READY_MEAL, FROZEN, SWEETS, OTHER
}

enum class StorageZone { MAIN, DOOR, CRISPER, FREEZER }

enum class UnitType { GRAM, KILOGRAM, MILLILITER, LITER, PIECE }

enum class ExpiryStatus { EXPIRED, EXPIRING_SOON, FRESH }

enum class CurrencyCode { RUB, KZT, USD, EUR }

enum class NutritionBasis { PER_100, PER_UNIT }

enum class ConsumeReason { EATEN, WASTED }

enum class Gender { MALE, FEMALE }

enum class ActivityLevel { SEDENTARY, LIGHT, MODERATE, ACTIVE, VERY_ACTIVE }

enum class FitnessGoal { LOSE, MAINTAIN, GAIN }

enum class MealType { BREAKFAST, LUNCH, DINNER, SNACK }

enum class DiaryDayStatus { OPEN, ARCHIVED }
