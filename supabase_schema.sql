-- =========================================================================
-- BDকৃষিবিদ (BD Krishibid) - Supabase Database Schema Script
-- =========================================================================
-- Paste this entire script into your Supabase project's SQL Editor and click RUN.
-- This will create all required tables, setup references, disable RLS for ease of demo,
-- and seed initial dummy users/market pricing.

-- 1. DROP Existing Tables if any (Uncomment if resetting your database)
-- DROP TABLE IF EXISTS agri_prescriptions CASCADE;
-- DROP TABLE IF EXISTS agri_consultations CASCADE;
-- DROP TABLE IF EXISTS agri_diagnoses CASCADE;
-- DROP TABLE IF EXISTS agri_officer_profiles CASCADE;
-- DROP TABLE IF EXISTS agri_chat_sessions CASCADE;
-- DROP TABLE IF EXISTS agri_market_prices CASCADE;
-- DROP TABLE IF EXISTS agri_users CASCADE;

-- 2. CREATE tables

-- Users Table
CREATE TABLE IF NOT EXISTS agri_users (
  id TEXT PRIMARY KEY,
  phone TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  role TEXT CHECK (role IN ('farmer', 'officer', 'admin')) NOT NULL,
  district TEXT NOT NULL,
  crop_types TEXT[] DEFAULT '{}',
  avatar_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Officer Profiles Table
CREATE TABLE IF NOT EXISTS agri_officer_profiles (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES agri_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  bio TEXT DEFAULT '',
  specialties TEXT[] DEFAULT '{}',
  district TEXT NOT NULL,
  fee_per_session NUMERIC DEFAULT 100,
  rating NUMERIC DEFAULT 5.0,
  total_sessions INTEGER DEFAULT 0,
  verified BOOLEAN DEFAULT FALSE,
  available_slots TEXT[] DEFAULT '{}'
);

-- AI Diagnoses Table
CREATE TABLE IF NOT EXISTS agri_diagnoses (
  id TEXT PRIMARY KEY,
  farmer_id TEXT REFERENCES agri_users(id) ON DELETE CASCADE,
  image_url TEXT NOT NULL,
  disease_name TEXT NOT NULL,
  severity TEXT CHECK (severity IN ('mild', 'moderate', 'severe')) NOT NULL,
  treatment_text TEXT NOT NULL,
  medicine_name TEXT NOT NULL,
  medicine_url TEXT DEFAULT '',
  confidence_score NUMERIC DEFAULT 0.0,
  crop_name TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Officer Consultations / Booking Table
CREATE TABLE IF NOT EXISTS agri_consultations (
  id TEXT PRIMARY KEY,
  farmer_id TEXT REFERENCES agri_users(id) ON DELETE CASCADE,
  farmer_name TEXT,
  officer_id TEXT REFERENCES agri_users(id) ON DELETE CASCADE,
  officer_name TEXT,
  slot_time TEXT NOT NULL,
  status TEXT CHECK (status IN ('pending', 'paid', 'completed', 'cancelled')) DEFAULT 'pending',
  fee NUMERIC DEFAULT 0.0,
  payment_ref TEXT,
  prescription_url TEXT,
  notes TEXT,
  crop_image TEXT,
  disease_name TEXT,
  symptoms TEXT,
  severity TEXT,
  treatment TEXT,
  ai_medicine_name TEXT,
  ai_medicine_dosage TEXT,
  fertilizer_needed TEXT,
  confidence_score NUMERIC,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Prescriptions Table
CREATE TABLE IF NOT EXISTS agri_prescriptions (
  id TEXT PRIMARY KEY,
  consultation_id TEXT REFERENCES agri_consultations(id) ON DELETE CASCADE,
  medicine_name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  product_url TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Market Prices Table
CREATE TABLE IF NOT EXISTS agri_market_prices (
  id TEXT PRIMARY KEY,
  crop_name TEXT NOT NULL,
  market_name TEXT NOT NULL,
  district TEXT NOT NULL,
  price_per_kg NUMERIC NOT NULL,
  date TIMESTAMPTZ DEFAULT NOW(),
  source TEXT NOT NULL
);

-- Chat Sessions Table
CREATE TABLE IF NOT EXISTS agri_chat_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES agri_users(id) ON DELETE CASCADE,
  messages JSONB DEFAULT '[]'::jsonb,
  crop_context TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. DISABLE Row-Level Security (RLS)
-- Disabling RLS allows the anonymous frontend API client to read and write records 
-- for the demonstration without requiring complex authentication logic.
ALTER TABLE agri_users DISABLE ROW LEVEL SECURITY;
ALTER TABLE agri_officer_profiles DISABLE ROW LEVEL SECURITY;
ALTER TABLE agri_diagnoses DISABLE ROW LEVEL SECURITY;
ALTER TABLE agri_consultations DISABLE ROW LEVEL SECURITY;
ALTER TABLE agri_prescriptions DISABLE ROW LEVEL SECURITY;
ALTER TABLE agri_market_prices DISABLE ROW LEVEL SECURITY;
ALTER TABLE agri_chat_sessions DISABLE ROW LEVEL SECURITY;

-- 4. SEED initial demo data

-- Seed Users (Farmer, Officers, and Admin)
INSERT INTO agri_users (id, phone, name, role, district, crop_types, avatar_url, created_at)
VALUES 
  ('farmer-123', '01711111111', 'আব্দুর রহমান', 'farmer', 'বগুড়া', ARRAY['ধান', 'আলু'], 'https://images.unsplash.com/photo-1542838132-92c53300491e?w=150', NOW()),
  ('officer-456', '01722222222', 'কৃষিবিদ রফিকুল ইসলাম', 'officer', 'ঢাকা', ARRAY['ধান', 'গম'], 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150', NOW()),
  ('officer-789', '01722222223', 'কৃষিবিদ সালমা আক্তার', 'officer', 'বগুড়া', ARRAY['সবজি', 'আলু'], 'https://images.unsplash.com/photo-1580894732444-8fecef2271ff?w=150', NOW()),
  ('admin-999', '01733333333', 'সোহেল রানা', 'admin', 'ঢাকা', ARRAY[]::TEXT[], '', NOW())
ON CONFLICT (id) DO UPDATE 
SET phone = EXCLUDED.phone, name = EXCLUDED.name, role = EXCLUDED.role, district = EXCLUDED.district, crop_types = EXCLUDED.crop_types, avatar_url = EXCLUDED.avatar_url;

-- Seed Officer Profiles
INSERT INTO agri_officer_profiles (id, user_id, name, bio, specialties, district, fee_per_session, rating, total_sessions, verified, available_slots)
VALUES 
  ('profile-456', 'officer-456', 'কৃষিবিদ রফিকুল ইসলাম', '১৫ বছরের অভিজ্ঞ ধান ও গম চাষ বিষয়ক গবেষক। শেরেবাংলা কৃষি বিশ্ববিদ্যালয়।', ARRAY['ধান', 'গম'], 'ঢাকা', 100, 4.8, 24, TRUE, ARRAY['০৯:০০ AM', '১১:০০ AM', '০৩:০০ PM', '০৫:০০ PM']),
  ('profile-789', 'officer-789', 'কৃষিবিদ সালমা আক্তার', 'সবজি চাষ ও জৈব সার প্রয়োগ বিশেষজ্ঞ। বাংলাদেশ কৃষি গবেষণা ইনস্টিটিউট।', ARRAY['সবজি', 'আলু', 'টমেটো'], 'বগুড়া', 150, 4.9, 42, TRUE, ARRAY['১০:০০ AM', '১২:০০ PM', '০২:০০ PM', '০৪:০০ PM'])
ON CONFLICT (id) DO UPDATE 
SET bio = EXCLUDED.bio, specialties = EXCLUDED.specialties, fee_per_session = EXCLUDED.fee_per_session, rating = EXCLUDED.rating, total_sessions = EXCLUDED.total_sessions, verified = EXCLUDED.verified, available_slots = EXCLUDED.available_slots;

-- Seed Market Prices
INSERT INTO agri_market_prices (id, crop_name, market_name, district, price_per_kg, date, source)
VALUES 
  ('p1', 'ধান', 'ঢাকা (কারওয়ান বাজার)', 'ঢাকা', 32.50, NOW(), 'কৃষি বিপণন অধিদপ্তর'),
  ('p2', 'ধান', 'বগুড়া হাট', 'বগুড়া', 29.50, NOW(), 'স্থানীয় বাজার'),
  ('p3', 'আলু', 'মুন্সিগঞ্জ বাজার', 'মুন্সিগঞ্জ', 28.00, NOW(), 'কৃষি বিপণন অধিদপ্তর'),
  ('p4', 'আলু', 'ঢাকা বাজার', 'ঢাকা', 35.00, NOW(), 'স্থানীয় বাজার'),
  ('p5', 'পেঁয়াজ', 'পাবনা বাজার', 'পাবনা', 55.00, NOW(), 'কৃষি বিপণন অধিদপ্তর'),
  ('p6', 'টমেটো', 'ঢাকা বাজার', 'ঢাকা', 45.00, NOW(), 'স্থানীয় বাজার')
ON CONFLICT (id) DO UPDATE 
SET price_per_kg = EXCLUDED.price_per_kg, date = EXCLUDED.date;
