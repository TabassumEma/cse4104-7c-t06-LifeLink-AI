INSERT INTO blood_requests (
  requester_id,
  hospital_id,
  patient_name,
  blood_group,
  units_needed,
  urgency,
  needed_by,
  contact_phone,
  notes,
  status
)
SELECT
  (SELECT user_id FROM users WHERE role = 'requester' LIMIT 1),
  (SELECT hospital_id FROM hospitals LIMIT 1),
  'Demo Patient 1',
  'O+',
  2,
  'urgent',
  NOW() + INTERVAL '1 day',
  '01700000001',
  'Emergency surgery requirement',
  'open'
WHERE EXISTS (SELECT 1 FROM users WHERE role = 'requester')
  AND EXISTS (SELECT 1 FROM hospitals)
  AND NOT EXISTS (
    SELECT 1
    FROM blood_requests
    WHERE patient_name = 'Demo Patient 1'
      AND contact_phone = '01700000001'
  );