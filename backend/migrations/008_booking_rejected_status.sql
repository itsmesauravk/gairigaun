-- Add a 'rejected' status for pending booking requests that lose their dates
-- when another request for the same villa and overlapping dates is confirmed.
ALTER TABLE bookings DROP CONSTRAINT IF EXISTS bookings_status_check;

ALTER TABLE bookings
  ADD CONSTRAINT bookings_status_check
  CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled', 'rejected'));
