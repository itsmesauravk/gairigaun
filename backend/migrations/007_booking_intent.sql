-- Separate general enquiries from real booking requests.
-- intent = 'booking'  -> holds dates, blocks overlapping bookings
-- intent = 'enquiry'  -> does not hold dates, never blocks availability
ALTER TABLE bookings
  ADD COLUMN IF NOT EXISTS intent TEXT NOT NULL DEFAULT 'booking';

ALTER TABLE bookings
  DROP CONSTRAINT IF EXISTS bookings_intent_check;

ALTER TABLE bookings
  ADD CONSTRAINT bookings_intent_check
  CHECK (intent IN ('booking', 'enquiry'));

CREATE INDEX IF NOT EXISTS idx_bookings_intent_status_dates
  ON bookings (intent, status, villa_id, check_in, check_out);
