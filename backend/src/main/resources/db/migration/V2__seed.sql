INSERT INTO fridge_settings (
    id, danger_threshold_days, warning_threshold_days, currency, daily_calorie_goal,
    gender, age_years, height_cm, weight_kg, activity_level, goal, people_count
) VALUES (
    1, 0, 3, 'KZT', 2200,
    'MALE', 22, 178, 74.00, 'MODERATE', 'MAINTAIN', 1
) ON CONFLICT (id) DO NOTHING;

INSERT INTO food_templates (
    id, name, brand, category, default_zone, default_unit, default_quantity,
    default_shelf_life_days, default_price, currency, nutrition_basis,
    calories_kcal, protein_g, fat_g, carbs_g, notes, usage_count, last_used_at,
    created_at, updated_at
) VALUES
(
    '10000000-0000-0000-0000-000000000001',
    'Milk 3.2%', 'FoodMaster', 'DAIRY', 'DOOR', 'MILLILITER', 1000.000,
    5, 650.00, 'KZT', 'PER_100',
    60.00, 3.00, 3.20, 4.70, 'Fresh pasteurized milk', 3, NOW(),
    NOW(), NOW()
),
(
    '10000000-0000-0000-0000-000000000002',
    'Chicken Breast', 'Alel Agro', 'MEAT', 'MAIN', 'GRAM', 500.000,
    4, 1800.00, 'KZT', 'PER_100',
    113.00, 23.60, 1.90, 0.40, 'Chilled fillet', 2, NOW(),
    NOW(), NOW()
),
(
    '10000000-0000-0000-0000-000000000003',
    'Eggs C1', 'Alsad', 'DAIRY', 'DOOR', 'PIECE', 10.000,
    14, 720.00, 'KZT', 'PER_UNIT',
    78.00, 6.30, 5.30, 0.60, 'Medium eggs', 4, NOW(),
    NOW(), NOW()
),
(
    '10000000-0000-0000-0000-000000000004',
    'Greek Yogurt', 'Amiran', 'DAIRY', 'MAIN', 'GRAM', 200.000,
    3, 520.00, 'KZT', 'PER_100',
    97.00, 9.00, 5.00, 3.60, 'Plain unsweetened yogurt', 1, NOW(),
    NOW(), NOW()
) ON CONFLICT (id) DO NOTHING;

INSERT INTO fridge_items (
    id, template_id, name, brand, category, zone, quantity, initial_quantity,
    unit, price, currency, nutrition_basis,
    calories_kcal, protein_g, fat_g, carbs_g,
    purchased_at, expires_at, opened_at, notes, created_at, updated_at
) VALUES
(
    '20000000-0000-0000-0000-000000000001',
    '10000000-0000-0000-0000-000000000004',
    'Greek Yogurt', 'Amiran', 'DAIRY', 'MAIN', 200.000, 200.000,
    'GRAM', 520.00, 'KZT', 'PER_100',
    97.00, 9.00, 5.00, 3.60,
    CURRENT_DATE - 5, CURRENT_DATE - 1, NULL, 'Expired demo item', NOW(), NOW()
),
(
    '20000000-0000-0000-0000-000000000002',
    '10000000-0000-0000-0000-000000000001',
    'Milk 3.2%', 'FoodMaster', 'DAIRY', 'DOOR', 750.000, 1000.000,
    'MILLILITER', 650.00, 'KZT', 'PER_100',
    60.00, 3.00, 3.20, 4.70,
    CURRENT_DATE - 3, CURRENT_DATE + 2, CURRENT_DATE - 1, 'Expiring soon demo item', NOW(), NOW()
),
(
    '20000000-0000-0000-0000-000000000003',
    '10000000-0000-0000-0000-000000000002',
    'Chicken Breast', 'Alel Agro', 'MEAT', 'MAIN', 500.000, 500.000,
    'GRAM', 1800.00, 'KZT', 'PER_100',
    113.00, 23.60, 1.90, 0.40,
    CURRENT_DATE - 1, CURRENT_DATE + 5, NULL, 'Fresh demo item', NOW(), NOW()
),
(
    '20000000-0000-0000-0000-000000000004',
    '10000000-0000-0000-0000-000000000003',
    'Eggs C1', 'Alsad', 'DAIRY', 'DOOR', 10.000, 10.000,
    'PIECE', 720.00, 'KZT', 'PER_UNIT',
    78.00, 6.30, 5.30, 0.60,
    CURRENT_DATE, CURRENT_DATE + 14, NULL, 'Fresh demo item', NOW(), NOW()
) ON CONFLICT (id) DO NOTHING;
