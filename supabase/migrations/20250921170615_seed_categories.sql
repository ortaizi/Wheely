-- Seed categories table with Hebrew/English place types
-- Based on data-model.md specifications

-- Insert default categories for Rolly MVP
INSERT INTO categories (name_he, name_en, icon, color) VALUES
  ('בית קפה', 'Cafe', 'coffee', '#8B4513'),
  ('בית חולים', 'Hospital', 'hospital', '#FF4444'),
  ('ספרייה', 'Library', 'book', '#4169E1'),
  ('תחנת רכבת', 'Train Station', 'train', '#228B22'),
  ('מרכז קניות', 'Shopping Center', 'shopping', '#FF69B4'),
  ('פארק', 'Park', 'tree', '#32CD32'),
  ('מסעדה', 'Restaurant', 'restaurant', '#FF8C00'),
  ('בנק', 'Bank', 'bank', '#2F4F4F'),
  ('בית מרקחת', 'Pharmacy', 'pharmacy', '#9370DB'),
  ('סופרמרקט', 'Supermarket', 'grocery', '#00CED1'),
  ('תחנת דלק', 'Gas Station', 'fuel', '#DC143C'),
  ('בית ספר', 'School', 'school', '#DAA520'),
  ('מוזיאון', 'Museum', 'museum', '#800080'),
  ('קולנוע', 'Cinema', 'movie', '#000080'),
  ('מלון', 'Hotel', 'hotel', '#CD853F'),
  ('מרכז ספורט', 'Sports Center', 'sports', '#FF6347'),
  ('דואר', 'Post Office', 'mail', '#4682B4'),
  ('מרכז רפואי', 'Medical Center', 'medical', '#FF1493'),
  ('אוניברסיטה', 'University', 'university', '#8B008B'),
  ('כיכר עירונית', 'City Square', 'plaza', '#20B2AA')
ON CONFLICT DO NOTHING;

-- Add comment for documentation
COMMENT ON TABLE categories IS 'Place categories with Hebrew/English names for wheelchair accessibility platform';