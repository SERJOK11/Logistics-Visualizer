-- ============================================================
-- Схема базы данных Logistics Visualizer
-- ============================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── Users ────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS users (
  id                       UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  email                    VARCHAR(255) NOT NULL UNIQUE,
  password                 VARCHAR(255) NOT NULL,
  role                     VARCHAR(20)  NOT NULL DEFAULT 'expeditor'
                             CHECK (role IN ('driver', 'expeditor')),
  -- Profile fields
  full_name                VARCHAR(255),
  phone                    VARCHAR(30),
  organization             VARCHAR(255),
  inn                      VARCHAR(20),
  -- Driver-specific profile
  driver_license_number    VARCHAR(50),
  driver_license_expiry    DATE,
  vehicle_brand            VARCHAR(100),
  vehicle_model            VARCHAR(100),
  vehicle_plate            VARCHAR(30),
  -- Moderation
  profile_status           VARCHAR(30) NOT NULL DEFAULT 'pending_review'
                             CHECK (profile_status IN ('pending_review', 'approved', 'rejected')),
  profile_rejection_reason TEXT,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe migration for existing DBs: add missing columns
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'role') THEN
    ALTER TABLE users ADD COLUMN role VARCHAR(20) NOT NULL DEFAULT 'expeditor' CHECK (role IN ('driver', 'expeditor'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'full_name') THEN
    ALTER TABLE users ADD COLUMN full_name VARCHAR(255);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'phone') THEN
    ALTER TABLE users ADD COLUMN phone VARCHAR(30);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'organization') THEN
    ALTER TABLE users ADD COLUMN organization VARCHAR(255);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'inn') THEN
    ALTER TABLE users ADD COLUMN inn VARCHAR(20);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'driver_license_number') THEN
    ALTER TABLE users ADD COLUMN driver_license_number VARCHAR(50);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'driver_license_expiry') THEN
    ALTER TABLE users ADD COLUMN driver_license_expiry DATE;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'vehicle_brand') THEN
    ALTER TABLE users ADD COLUMN vehicle_brand VARCHAR(100);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'vehicle_model') THEN
    ALTER TABLE users ADD COLUMN vehicle_model VARCHAR(100);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'vehicle_plate') THEN
    ALTER TABLE users ADD COLUMN vehicle_plate VARCHAR(30);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'profile_status') THEN
    ALTER TABLE users ADD COLUMN profile_status VARCHAR(30) NOT NULL DEFAULT 'pending_review'
      CHECK (profile_status IN ('pending_review', 'approved', 'rejected'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'users' AND column_name = 'profile_rejection_reason') THEN
    ALTER TABLE users ADD COLUMN profile_rejection_reason TEXT;
  END IF;
END;
$$;

-- ─── Shipments ────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS shipments (
  id                      UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id                 UUID        REFERENCES users(id) ON DELETE CASCADE,
  route_from              VARCHAR(500) NOT NULL,
  route_to                VARCHAR(500) NOT NULL,
  distance                NUMERIC(10, 2),
  price                   NUMERIC(12, 2),
  status                  VARCHAR(50)  NOT NULL DEFAULT 'pending'
                            CHECK (status IN ('pending','published','assigned','in_transit','delivered','cancelled')),
  cargo_type              VARCHAR(255),
  client                  VARCHAR(255),
  driver                  VARCHAR(255),
  vehicle                 VARCHAR(255),
  start_date              TIMESTAMPTZ,
  end_date                TIMESTAMPTZ,
  estimated_duration_hours NUMERIC(5, 2) DEFAULT 1.0,
  is_published            BOOLEAN NOT NULL DEFAULT false,
  assigned_driver_id      UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe migration for existing DBs: update shipments table (снимаем старые CHECK по status, добавляем новый)
DO $$
DECLARE
  r RECORD;
BEGIN
  FOR r IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class rel ON c.conrelid = rel.oid
    WHERE rel.relname = 'shipments'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) LIKE '%status%'
  LOOP
    EXECUTE format('ALTER TABLE shipments DROP CONSTRAINT IF EXISTS %I', r.conname);
  END LOOP;

  ALTER TABLE shipments ADD CONSTRAINT shipments_status_check
    CHECK (status IN ('pending','published','assigned','in_transit','delivered','cancelled'));

  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'shipments' AND column_name = 'estimated_duration_hours') THEN
    ALTER TABLE shipments ADD COLUMN estimated_duration_hours NUMERIC(5, 2) DEFAULT 1.0;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'shipments' AND column_name = 'is_published') THEN
    ALTER TABLE shipments ADD COLUMN is_published BOOLEAN NOT NULL DEFAULT false;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'shipments' AND column_name = 'assigned_driver_id') THEN
    ALTER TABLE shipments ADD COLUMN assigned_driver_id UUID REFERENCES users(id) ON DELETE SET NULL;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_shipments_user_id        ON shipments (user_id);
CREATE INDEX IF NOT EXISTS idx_shipments_status         ON shipments (status);
CREATE INDEX IF NOT EXISTS idx_shipments_start_date     ON shipments (start_date);
CREATE INDEX IF NOT EXISTS idx_shipments_is_published   ON shipments (is_published);
CREATE INDEX IF NOT EXISTS idx_shipments_assigned_driver ON shipments (assigned_driver_id);

-- ─── Take Requests (водитель запрашивает заказ) ───────────────────────────────

CREATE TABLE IF NOT EXISTS take_requests (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  shipment_id UUID        NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  driver_id   UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  status      VARCHAR(20) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (shipment_id, driver_id)
);

CREATE INDEX IF NOT EXISTS idx_take_requests_shipment ON take_requests (shipment_id);
CREATE INDEX IF NOT EXISTS idx_take_requests_driver   ON take_requests (driver_id);
CREATE INDEX IF NOT EXISTS idx_take_requests_status   ON take_requests (status);

-- ─── Cancellation Requests (водитель просит отменить заказ) ──────────────────

CREATE TABLE IF NOT EXISTS cancellation_requests (
  id          UUID        PRIMARY KEY DEFAULT uuid_generate_v4(),
  shipment_id UUID        NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  driver_id   UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  comment     TEXT        NOT NULL,
  status      VARCHAR(20) NOT NULL DEFAULT 'pending'
                CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_cancel_requests_shipment ON cancellation_requests (shipment_id);
CREATE INDEX IF NOT EXISTS idx_cancel_requests_driver   ON cancellation_requests (driver_id);
CREATE INDEX IF NOT EXISTS idx_cancel_requests_status   ON cancellation_requests (status);

-- ============================================================
-- Тестовые данные — пользователи и маршруты по Санкт-Петербургу
-- ============================================================

-- Тестовые пользователи (пароль для обоих: password123)
-- Экспедитор авто-одобрен; водитель тоже одобрен для демонстрации пула
INSERT INTO users (
  id, email, password, role,
  full_name, phone, organization, profile_status,
  created_at
) VALUES
  ('b15ff024-4867-4588-ac91-039e275cfedc',
   'demo@logistics.ru',
   '$2a$10$ZLaYBpWneYFUOH786d.g9O9UHJBXIGL8k6X4K47Fwtp4AOdbH/7cS',
   'expeditor',
   'Дмитрий Владимирович Смирнов', '+7 (921) 555-11-00', 'ООО Логистика СПб', 'approved',
   '2026-01-01T00:00:00Z'),
  ('c24aa135-5978-5699-bd02-14af386def12',
   'driver@logistics.ru',
   '$2a$10$ZLaYBpWneYFUOH786d.g9O9UHJBXIGL8k6X4K47Fwtp4AOdbH/7cS',
   'driver',
   'Иванов Александр Сергеевич', '+7 (921) 555-22-01', NULL, 'approved',
   '2026-01-01T00:00:00Z')
ON CONFLICT (id) DO NOTHING;

-- Обновляем профиль водителя (если уже существовал без профиля)
UPDATE users SET
  full_name = 'Иванов Александр Сергеевич',
  phone = '+7 (921) 555-22-01',
  driver_license_number = '78АА000001',
  driver_license_expiry = '2030-01-01',
  vehicle_brand = 'Газель',
  vehicle_model = 'Next',
  vehicle_plate = 'А001ВС78',
  profile_status = 'approved'
WHERE id = 'c24aa135-5978-5699-bd02-14af386def12';

-- 15 грузоперевозок (несколько published для демонстрации пула)
INSERT INTO shipments
  (user_id, route_from, route_to, distance, price, status, is_published,
   estimated_duration_hours, cargo_type, client, driver, vehicle, start_date, end_date)
VALUES

-- 1. Доставлено
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, Невский пр., 1',
  'Санкт-Петербург, Московский пр., 190',
  12.4, 3500, 'delivered', false, 1.5,
  'Продукты питания', 'ООО Меркурий', 'Иванов А.С.',
  'Газель А001ВС78', '2026-03-01T08:00:00Z', '2026-03-01T10:30:00Z' ),

-- 2. В пути (assigned + in_transit)
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, Каменноостровский пр., 10',
  'Санкт-Петербург, Комендантский пр., 3',
  18.7, 4800, 'in_transit', false, 2.0,
  'Стройматериалы', 'ИП Романов', 'Иванов А.С.',
  'ГАЗ Б002КМ78', '2026-04-02T09:00:00Z', NULL ),

-- 3. Опубликовано в пуле — для демонстрации (водитель может взять)
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, Выборгская наб., 61',
  'Санкт-Петербург, пр. Стачек, 57',
  22.1, 5200, 'published', true, 2.5,
  'Электроника', 'АО ТехноСити', NULL,
  NULL, '2026-04-05T11:00:00Z', NULL ),

-- 4. Отменено
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, ул. Садовая, 28',
  'Санкт-Петербург, пр. Просвещения, 40',
  25.3, 6100, 'cancelled', false, 3.0,
  'Медикаменты', 'Аптека Горздрав', 'Кузнецов Д.И.',
  'Газель Г004РС78', '2026-03-20T14:00:00Z', NULL ),

-- 5. Доставлено
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, В.О. 1-я линия, 52',
  'Санкт-Петербург, Бухарестская ул., 72',
  17.8, 4400, 'delivered', false, 2.0,
  'Мебель', 'ИКЕА СПб', 'Морозов П.Е.',
  'Камаз Д005СТ78', '2026-03-10T07:30:00Z', '2026-03-10T10:00:00Z' ),

-- 6. В пути
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, Лиговский пр., 50',
  'Санкт-Петербург, Индустриальный пр., 42',
  14.6, 3900, 'in_transit', false, 1.5,
  'Запчасти', 'ООО АвтоДеталь', 'Волков С.Ю.',
  'Газель Е006УФ78', '2026-04-02T10:15:00Z', NULL ),

-- 7. Опубликовано в пуле
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, пл. Ленина, 6',
  'Санкт-Петербург, Пулковское ш., 41',
  32.5, 8000, 'published', true, 3.5,
  'Хрупкий груз', 'ООО ХрустальМир', NULL,
  NULL, '2026-04-08T06:00:00Z', NULL ),

-- 8. Доставлено
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, ул. Савушкина, 15',
  'Санкт-Петербург, Бухарестская ул., 30',
  28.1, 7200, 'delivered', false, 2.5,
  'Одежда и текстиль', 'ТЦ Галерея', 'Зайцев Р.О.',
  'Газель З008ЧШ78', '2026-03-15T09:00:00Z', '2026-03-15T12:00:00Z' ),

-- 9. В пути
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, пр. Нарвский, 18',
  'Санкт-Петербург, Мурино, ул. Шувалова, 5',
  38.7, 9500, 'in_transit', false, 4.0,
  'Продукты оптом', 'Лента СПб', 'Лебедев Т.А.',
  'Камаз И009ЪЫ78', '2026-04-01T05:00:00Z', NULL ),

-- 10. Доставлено
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, Большеохтинский пр., 1',
  'Санкт-Петербург, Садовая ул., 62',
  9.8, 2800, 'delivered', false, 1.0,
  'Цветы', 'ИП Цветкова', 'Орлов Н.М.',
  'Газель К010ЭЮ78', '2026-03-08T07:00:00Z', '2026-03-08T08:30:00Z' ),

-- 11. Опубликовано в пуле
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Кронштадт, пр. Ленина, 36',
  'Пушкин, Оранжерейная ул., 10',
  60.2, 14000, 'published', true, 4.5,
  'Антиквариат', 'Музейный фонд', NULL,
  NULL, '2026-04-10T08:00:00Z', NULL ),

-- 12. Отменено
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, Пискарёвский пр., 25',
  'Красное Село, ул. Первого Мая, 5',
  42.0, 10500, 'cancelled', false, 3.5,
  'Стекло', 'ООО СтеклоПак', 'Фёдоров Д.А.',
  'Камаз М012БВ78', '2026-03-25T11:00:00Z', NULL ),

-- 13. Доставлено
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, наб. Обводного канала, 74',
  'Шушары, Колпинское ш., 38',
  24.3, 6300, 'delivered', false, 2.0,
  'Промышленное оборудование', 'Завод Климов', 'Герасимов Е.В.',
  'Камаз Н013ГД78', '2026-03-22T06:30:00Z', '2026-03-22T09:00:00Z' ),

-- 14. Запланировано (черновик, не в пуле)
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, пл. Ленина, 6',
  'Петергоф, ул. Аврова, 19',
  43.5, 11200, 'pending', false, 4.0,
  'Продукты питания', 'Ресторан Петергоф', NULL,
  NULL, '2026-04-12T07:00:00Z', NULL ),

-- 15. Опубликовано в пуле
( 'b15ff024-4867-4588-ac91-039e275cfedc',
  'Санкт-Петербург, пл. Сенная, 3',
  'Санкт-Петербург, пл. Мужества, 4',
  10.1, 3200, 'published', true, 1.0,
  'Книги и канцтовары', 'ООО Буквоед', NULL,
  NULL, '2026-04-06T09:30:00Z', NULL );
