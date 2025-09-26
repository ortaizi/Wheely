-- Fix categories table RLS to allow public read access
-- This allows the frontend to fetch categories without authentication

-- Drop existing restrictive policies if they exist
DROP POLICY IF EXISTS "categories_select_all" ON categories;
DROP POLICY IF EXISTS "categories_no_user_modifications" ON categories;

-- Create policy to allow public read access to categories
CREATE POLICY "Allow public read access to categories"
    ON categories FOR SELECT
    TO public
    USING (true);

-- Create policy to allow authenticated users to modify categories (admin functionality)
CREATE POLICY "Allow authenticated users to modify categories"
    ON categories FOR ALL
    TO authenticated
    USING (true);