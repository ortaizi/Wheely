-- Seed data for Rolly MVP - Real places in Tel Aviv area
-- Coordinates around Tel Aviv center (32.0853, 34.7818) where the map is searching

-- Get category IDs for reference (these will be available after migration)
-- We'll use hardcoded UUIDs that should match the generated ones

-- Insert sample places near Tel Aviv city center
-- Using ST_SetSRID(ST_MakePoint(longitude, latitude), 4326) for PostGIS geography

-- Café places
INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'קפה אנביה',
  'רחוב הרצל 27, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7818, 32.0853), 4326),
  'accessible',
  0.9,
  c.id
FROM categories c WHERE c.name_en = 'Cafe' LIMIT 1;

INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'קפה נורדאו',
  'שדרות רוטשילד 45, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7825, 32.0865), 4326),
  'partial',
  0.7,
  c.id
FROM categories c WHERE c.name_en = 'Cafe' LIMIT 1;

-- Restaurant places
INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'מסעדת הכרמל',
  'שוק הכרמל 15, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7790, 32.0840), 4326),
  'not_accessible',
  0.8,
  c.id
FROM categories c WHERE c.name_en = 'Restaurant' LIMIT 1;

INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'שווארמה הזהב',
  'רחוב אלנבי 28, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7805, 32.0858), 4326),
  'accessible',
  0.9,
  c.id
FROM categories c WHERE c.name_en = 'Restaurant' LIMIT 1;

-- Hospital
INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'בית חולים איכילוב',
  'רחוב ויצמן 6, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7845, 32.0890), 4326),
  'accessible',
  1.0,
  c.id
FROM categories c WHERE c.name_en = 'Hospital' LIMIT 1;

-- Library
INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'ספרייה עירונית מרכז',
  'רחוב דיזנגוף 75, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7835, 32.0875), 4326),
  'accessible',
  0.95,
  c.id
FROM categories c WHERE c.name_en = 'Library' LIMIT 1;

-- Shopping Center
INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'דיזנגוף סנטר',
  'רחוב דיזנגוף 50, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7830, 32.0870), 4326),
  'accessible',
  0.9,
  c.id
FROM categories c WHERE c.name_en = 'Shopping Center' LIMIT 1;

-- Park
INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'פארק מאיר',
  'רחוב קינג ג׳ורג׳ 17, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7800, 32.0820), 4326),
  'partial',
  0.8,
  c.id
FROM categories c WHERE c.name_en = 'Park' LIMIT 1;

-- Bank
INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'בנק לאומי - סניף רוטשילד',
  'שדרות רוטשילד 32, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7820, 32.0860), 4326),
  'accessible',
  0.95,
  c.id
FROM categories c WHERE c.name_en = 'Bank' LIMIT 1;

-- Pharmacy
INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'בית מרקחת סופר פארם',
  'רחוב בן יהודה 45, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7810, 32.0850), 4326),
  'accessible',
  0.85,
  c.id
FROM categories c WHERE c.name_en = 'Pharmacy' LIMIT 1;

-- Supermarket
INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'רמי לוי השקמה',
  'רחוב השקמה 4, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7795, 32.0835), 4326),
  'accessible',
  0.9,
  c.id
FROM categories c WHERE c.name_en = 'Supermarket' LIMIT 1;

-- Train Station
INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'תחנת רכבת השלום',
  'רחוב השלום 109, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7780, 32.0825), 4326),
  'accessible',
  1.0,
  c.id
FROM categories c WHERE c.name_en = 'Train Station' LIMIT 1;

-- Cinema
INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'סינמה סיטי דיזנגוף',
  'רחוב דיזנגוף 99, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7840, 32.0880), 4326),
  'partial',
  0.75,
  c.id
FROM categories c WHERE c.name_en = 'Cinema' LIMIT 1;

-- Hotel
INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'מלון שרתון תל אביב',
  'רחוב חיים בר לב 115, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7860, 32.0900), 4326),
  'accessible',
  0.95,
  c.id
FROM categories c WHERE c.name_en = 'Hotel' LIMIT 1;

-- Sports Center
INSERT INTO places (name, address, location, current_accessibility_status, confidence_score, category_id)
SELECT
  'מתחם ספורט גורדון',
  'חוף גורדון, תל אביב',
  ST_SetSRID(ST_MakePoint(34.7700, 32.0850), 4326),
  'partial',
  0.6,
  c.id
FROM categories c WHERE c.name_en = 'Sports Center' LIMIT 1;

-- Skip users and reports for now to avoid RLS issues
-- Just focus on getting places data visible on the map first