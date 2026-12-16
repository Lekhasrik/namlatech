-- Database: namlatech_hotels
-- Run: CREATE DATABASE namlatech_hotels;

CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'MANAGER', 'USER')),
  status VARCHAR(20) NOT NULL DEFAULT 'APPROVED' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  assigned_hotel_id INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));

CREATE TABLE IF NOT EXISTS hotels (
  id SERIAL PRIMARY KEY,
  image TEXT NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude >= -90 AND latitude <= 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude >= -180 AND longitude <= 180),
  price NUMERIC(12, 2) NOT NULL CHECK (price > 0),
  category VARCHAR(100) NOT NULL DEFAULT 'City Boutique',
  property_type VARCHAR(100) NOT NULL DEFAULT 'Boutique Hotel',
  rating NUMERIC(3, 1) NOT NULL DEFAULT 4.5,
  review_count INTEGER NOT NULL DEFAULT 0,
  location VARCHAR(255) NOT NULL DEFAULT 'Featured Destination',
  manager_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE hotels ADD COLUMN IF NOT EXISTS manager_id INTEGER REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'APPROVED';
ALTER TABLE users ADD COLUMN IF NOT EXISTS assigned_hotel_id INTEGER REFERENCES hotels(id) ON DELETE SET NULL;

-- Ensure role check allows ADMIN, MANAGER, USER on pre-existing databases
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users ADD CONSTRAINT users_role_check CHECK (role IN ('ADMIN', 'MANAGER', 'USER'));

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_status_check;
ALTER TABLE users ADD CONSTRAINT users_status_check CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED'));

CREATE INDEX IF NOT EXISTS idx_hotels_title_lower ON hotels (LOWER(title));
CREATE UNIQUE INDEX IF NOT EXISTS idx_hotels_title_unique_norm ON hotels (LOWER(BTRIM(title)));
CREATE INDEX IF NOT EXISTS idx_hotels_price ON hotels (price);
CREATE INDEX IF NOT EXISTS idx_hotels_manager_id ON hotels (manager_id);

CREATE TABLE IF NOT EXISTS manager_hotels (
  id SERIAL PRIMARY KEY,
  manager_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  hotel_name VARCHAR(255) NOT NULL,
  hotel_address TEXT NOT NULL,
  city VARCHAR(120) NOT NULL,
  state VARCHAR(120) NOT NULL,
  country VARCHAR(120) NOT NULL,
  postal_code VARCHAR(40) NOT NULL,
  contact_number VARCHAR(50) NOT NULL,
  hotel_email VARCHAR(255) NOT NULL,
  website VARCHAR(255) NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_manager_hotels_manager_id ON manager_hotels (manager_id);

CREATE TABLE IF NOT EXISTS manager_requests (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  requested_hotel_id INTEGER REFERENCES hotels(id) ON DELETE CASCADE,
  requested_hotel_name VARCHAR(255),
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  rejection_reason TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE manager_requests ALTER COLUMN requested_hotel_id DROP NOT NULL;
ALTER TABLE manager_requests ADD COLUMN IF NOT EXISTS requested_hotel_name VARCHAR(255);

UPDATE manager_requests mr
SET requested_hotel_name = h.title
FROM hotels h
WHERE mr.requested_hotel_id = h.id
  AND mr.requested_hotel_name IS NULL;

CREATE INDEX IF NOT EXISTS idx_manager_requests_status ON manager_requests (status);
CREATE INDEX IF NOT EXISTS idx_manager_requests_user_id ON manager_requests (user_id);
CREATE UNIQUE INDEX IF NOT EXISTS idx_manager_requests_pending_hotel_norm
  ON manager_requests (LOWER(BTRIM(requested_hotel_name)))
  WHERE status = 'PENDING' AND requested_hotel_name IS NOT NULL;

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  recipient_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  related_request_id INTEGER REFERENCES manager_requests(id) ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_recipient ON notifications (recipient_user_id, is_read);

CREATE TABLE IF NOT EXISTS hotel_records (
  id SERIAL PRIMARY KEY,
  hotel_id INTEGER NOT NULL REFERENCES hotels(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  record_type VARCHAR(100) NOT NULL DEFAULT 'Room & Suite',
  description TEXT NOT NULL,
  price NUMERIC(12, 2) NOT NULL CHECK (price > 0),
  created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hotel_records_hotel_id ON hotel_records (hotel_id);
