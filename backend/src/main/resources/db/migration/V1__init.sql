CREATE TABLE food_templates (
    id                      UUID           PRIMARY KEY,
    name                    VARCHAR(200)   NOT NULL,
    brand                   VARCHAR(120),
    category                VARCHAR(32)    NOT NULL,
    default_zone            VARCHAR(32)    NOT NULL,
    default_unit            VARCHAR(32)    NOT NULL,
    default_quantity        NUMERIC(12, 3) NOT NULL,
    default_shelf_life_days INT            NOT NULL DEFAULT 7,
    default_price           NUMERIC(12, 2) NOT NULL DEFAULT 0,
    currency                VARCHAR(8)     NOT NULL DEFAULT 'KZT',
    nutrition_basis         VARCHAR(16)    NOT NULL DEFAULT 'PER_100',
    calories_kcal           NUMERIC(10, 2) NOT NULL DEFAULT 0,
    protein_g               NUMERIC(10, 2) NOT NULL DEFAULT 0,
    fat_g                   NUMERIC(10, 2) NOT NULL DEFAULT 0,
    carbs_g                 NUMERIC(10, 2) NOT NULL DEFAULT 0,
    notes                   TEXT,
    usage_count             INT            NOT NULL DEFAULT 0,
    last_used_at            TIMESTAMPTZ,
    created_at              TIMESTAMPTZ    NOT NULL,
    updated_at              TIMESTAMPTZ    NOT NULL
);

CREATE TABLE fridge_items (
    id               UUID           PRIMARY KEY,
    template_id      UUID           REFERENCES food_templates(id) ON DELETE SET NULL,
    name             VARCHAR(200)   NOT NULL,
    brand            VARCHAR(120),
    category         VARCHAR(32)    NOT NULL,
    zone             VARCHAR(32)    NOT NULL,
    quantity         NUMERIC(12, 3) NOT NULL,
    initial_quantity NUMERIC(12, 3) NOT NULL,
    unit             VARCHAR(32)    NOT NULL,
    price            NUMERIC(12, 2) NOT NULL DEFAULT 0,
    currency         VARCHAR(8)     NOT NULL DEFAULT 'KZT',
    nutrition_basis  VARCHAR(16)    NOT NULL DEFAULT 'PER_100',
    calories_kcal    NUMERIC(10, 2) NOT NULL DEFAULT 0,
    protein_g        NUMERIC(10, 2) NOT NULL DEFAULT 0,
    fat_g            NUMERIC(10, 2) NOT NULL DEFAULT 0,
    carbs_g          NUMERIC(10, 2) NOT NULL DEFAULT 0,
    purchased_at     DATE           NOT NULL,
    expires_at       DATE           NOT NULL,
    opened_at        DATE,
    notes            TEXT,
    created_at       TIMESTAMPTZ    NOT NULL,
    updated_at       TIMESTAMPTZ    NOT NULL
);

CREATE INDEX idx_fridge_items_expires_at ON fridge_items(expires_at);
CREATE INDEX idx_food_templates_name ON food_templates(LOWER(name));

CREATE TABLE fridge_settings (
    id                     INT          PRIMARY KEY CHECK (id = 1),
    danger_threshold_days  INT          NOT NULL DEFAULT 0,
    warning_threshold_days INT          NOT NULL DEFAULT 3,
    currency               VARCHAR(8)   NOT NULL DEFAULT 'KZT',
    daily_calorie_goal     INT          NOT NULL DEFAULT 2200,
    gender                 VARCHAR(16),
    age_years              INT,
    height_cm              INT,
    weight_kg              NUMERIC(6, 2),
    activity_level         VARCHAR(24),
    goal                   VARCHAR(16),
    people_count           INT          NOT NULL DEFAULT 1
);

CREATE TABLE diary_days (
    id                    UUID           PRIMARY KEY,
    date                  DATE           NOT NULL UNIQUE,
    status                VARCHAR(16)    NOT NULL DEFAULT 'OPEN',
    calorie_goal_snapshot INT            NOT NULL,
    protein_goal_g        NUMERIC(10, 2) NOT NULL DEFAULT 0,
    fat_goal_g            NUMERIC(10, 2) NOT NULL DEFAULT 0,
    carbs_goal_g          NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_calories_kcal   NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_protein_g       NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_fat_g           NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_carbs_g         NUMERIC(10, 2) NOT NULL DEFAULT 0,
    total_cost            NUMERIC(12, 2) NOT NULL DEFAULT 0,
    currency              VARCHAR(8)     NOT NULL DEFAULT 'KZT',
    notes                 TEXT,
    archived_at           TIMESTAMPTZ,
    created_at            TIMESTAMPTZ    NOT NULL,
    updated_at            TIMESTAMPTZ    NOT NULL
);

CREATE TABLE diary_entries (
    id             UUID           PRIMARY KEY,
    day_id         UUID           NOT NULL REFERENCES diary_days(id) ON DELETE CASCADE,
    date           DATE           NOT NULL,
    meal_type      VARCHAR(16)    NOT NULL,
    fridge_item_id UUID           REFERENCES fridge_items(id) ON DELETE SET NULL,
    template_id    UUID           REFERENCES food_templates(id) ON DELETE SET NULL,
    name           VARCHAR(200)   NOT NULL,
    category       VARCHAR(32)    NOT NULL,
    quantity       NUMERIC(12, 3) NOT NULL,
    unit           VARCHAR(32)    NOT NULL,
    calories_kcal  NUMERIC(10, 2) NOT NULL DEFAULT 0,
    protein_g      NUMERIC(10, 2) NOT NULL DEFAULT 0,
    fat_g          NUMERIC(10, 2) NOT NULL DEFAULT 0,
    carbs_g        NUMERIC(10, 2) NOT NULL DEFAULT 0,
    cost           NUMERIC(12, 2) NOT NULL DEFAULT 0,
    currency       VARCHAR(8)     NOT NULL DEFAULT 'KZT',
    notes          TEXT,
    eaten_at       TIMESTAMPTZ    NOT NULL
);

CREATE INDEX idx_diary_days_status_date ON diary_days(status, date DESC);
CREATE INDEX idx_diary_entries_day_id ON diary_entries(day_id);
