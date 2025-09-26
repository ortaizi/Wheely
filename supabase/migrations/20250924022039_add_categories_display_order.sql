-- Add display_order column to categories table

-- Add the missing display_order column that the useCategories hook is trying to query
ALTER TABLE categories ADD COLUMN IF NOT EXISTS display_order INTEGER DEFAULT 0;

-- Update existing categories with display_order values
UPDATE categories SET display_order =
  CASE name_en
    WHEN 'Cafe' THEN 1
    WHEN 'Hospital' THEN 2
    WHEN 'Library' THEN 3
    WHEN 'Train Station' THEN 4
    WHEN 'Shopping Center' THEN 5
    WHEN 'Park' THEN 6
    WHEN 'Restaurant' THEN 7
    WHEN 'Bank' THEN 8
    WHEN 'Pharmacy' THEN 9
    WHEN 'Supermarket' THEN 10
    WHEN 'Gas Station' THEN 11
    WHEN 'School' THEN 12
    WHEN 'Museum' THEN 13
    WHEN 'Cinema' THEN 14
    WHEN 'Hotel' THEN 15
    WHEN 'Sports Center' THEN 16
    WHEN 'Post Office' THEN 17
    WHEN 'Medical Center' THEN 18
    WHEN 'University' THEN 19
    WHEN 'City Square' THEN 20
    ELSE 100
  END;