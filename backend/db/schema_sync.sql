CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS users (
  id                       UUID         PRIMARY KEY DEFAULT uuid_generate_v4(),
  email                    VARCHAR(255) NOT NULL UNIQUE,
  password                 VARCHAR(255) NOT NULL,
  role                     VARCHAR(20)  NOT NULL DEFAULT 'expeditor'
                             CHECK (role IN ('driver', 'expeditor')),
  full_name                VARCHAR(255),
  phone                    VARCHAR(30),
  organization             VARCHAR(255),
  inn                      VARCHAR(20),
  driver_license_number    VARCHAR(50),
  driver_license_expiry    DATE,
  vehicle_brand            VARCHAR(100),
  vehicle_model            VARCHAR(100),
  vehicle_plate            VARCHAR(30),
  profile_status           VARCHAR(30) NOT NULL DEFAULT 'pending_review'
                             CHECK (profile_status IN ('pending_review', 'approved', 'rejected')),
  profile_rejection_reason TEXT,
  created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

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
