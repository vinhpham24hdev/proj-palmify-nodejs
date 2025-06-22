-- Supabase Storage Setup SQL
-- Run these commands in your Supabase SQL Editor to configure storage properly

-- 1. Create storage buckets (if they don't exist)
INSERT INTO storage.buckets (id, name, public)
VALUES 
  ('product-images', 'product-images', true),
  ('category-images', 'category-images', true),
  ('brand-logos', 'brand-logos', true),
  ('banner-images', 'banner-images', true),
  ('user-avatars', 'user-avatars', true)
ON CONFLICT (id) DO NOTHING;

-- 2. Set up Row Level Security policies for storage
-- Allow public read access to all storage objects
CREATE POLICY "Public read access" ON storage.objects 
FOR SELECT USING (true);

-- Allow public upload to specific buckets
CREATE POLICY "Public upload access" ON storage.objects 
FOR INSERT WITH CHECK (bucket_id IN (
  'product-images', 
  'category-images', 
  'brand-logos', 
  'banner-images', 
  'user-avatars'
));

-- Allow public update/delete for uploaded files
CREATE POLICY "Public update access" ON storage.objects 
FOR UPDATE WITH CHECK (bucket_id IN (
  'product-images', 
  'category-images', 
  'brand-logos', 
  'banner-images', 
  'user-avatars'
));

CREATE POLICY "Public delete access" ON storage.objects 
FOR DELETE USING (bucket_id IN (
  'product-images', 
  'category-images', 
  'brand-logos', 
  'banner-images', 
  'user-avatars'
));

-- 3. Enable RLS on storage.objects (if not already enabled)
ALTER TABLE storage.objects ENABLE ROW LEVEL SECURITY;