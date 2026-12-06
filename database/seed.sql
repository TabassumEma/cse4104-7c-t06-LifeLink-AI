-- LifeLink AI – seed data (hospitals)                    CSE4104-7C-T06
-- Run after schema.sql. Coordinates are approximate.
-- Sample users (admin, donors, requester) are created by backend/scripts/seed.js
-- because their passwords must be hashed with bcrypt.

INSERT INTO hospitals (name, address, district, latitude, longitude, phone, status) VALUES
  ('Khulna Medical College Hospital',         'Boyra Main Road, Khulna',          'Khulna',  22.829000, 89.539000, '01711000001', 'approved'),
  ('Khulna Sadar Hospital',                   'Hospital Road, Khulna',            'Khulna',  22.812500, 89.566000, '01711000002', 'approved'),
  ('Gazi Medical College Hospital',           'Sonadanga, Khulna',                'Khulna',  22.820000, 89.550000, '01711000003', 'approved'),
  ('Khulna City Medical College Hospital',    'KDA Avenue, Khulna',               'Khulna',  22.816000, 89.556000, '01711000004', 'approved'),
  ('Ad-din Akij Medical College Hospital',    'Boyra, Khulna',                    'Khulna',  22.832000, 89.533000, '01711000005', 'approved'),
  ('Islami Bank Hospital Khulna',             'Moylapota, Khulna',                'Khulna',  22.814000, 89.559000, '01711000006', 'approved'),
  ('Khulna Shishu Hospital',                  'Sonadanga, Khulna',                'Khulna',  22.830000, 89.555000, '01711000007', 'approved'),
  ('Jashore 250 Bed General Hospital',        'Hospital Road, Jashore',           'Jashore', 23.166000, 89.209000, '01711000008', 'approved'),
  ('Satkhira Sadar Hospital',                 'Satkhira Sadar, Satkhira',         'Satkhira',22.718000, 89.071000, '01711000009', 'approved'),
  ('Bagerhat 250 Bed District Hospital',      'Bagerhat Sadar, Bagerhat',         'Bagerhat',22.652000, 89.785000, '01711000010', 'approved')
ON CONFLICT (name, district) DO NOTHING;
