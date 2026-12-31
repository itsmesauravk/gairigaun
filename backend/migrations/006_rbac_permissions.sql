-- Make the permission catalog explicit and enforced.
-- Existing legacy umbrella permissions content.view/content.publish continue to
-- grant access, while granular content.* permissions allow closely scoped roles
-- such as a journal-only role.

-- The built-in "user" role is for public site accounts, not the admin workspace.
DELETE FROM role_permissions
WHERE role_id IN (SELECT id FROM roles WHERE name = 'user');

INSERT INTO permissions (id, key, description) VALUES
  (gen_random_uuid(), 'bookings.view', 'Open Bookings, Enquiries, Calendar, payments and booking/enquiry details.'),
  (gen_random_uuid(), 'bookings.create', 'Create new manual bookings from the admin workspace.'),
  (gen_random_uuid(), 'bookings.update', 'Edit booking details, update booking/enquiry statuses and save admin notes.'),
  (gen_random_uuid(), 'bookings.cancel', 'Cancel an existing booking.'),
  (gen_random_uuid(), 'villas.view', 'Open the Villas page and read villa records.'),
  (gen_random_uuid(), 'villas.manage', 'Create, edit, publish and delete villas.'),
  (gen_random_uuid(), 'packages.view', 'Open the Packages page and read package records.'),
  (gen_random_uuid(), 'packages.manage', 'Create, edit, show/hide and delete packages.'),
  (gen_random_uuid(), 'content.view', 'Umbrella permission: grants read access to every content tab (events, gallery, journal, reviews and newsletter).'),
  (gen_random_uuid(), 'content.publish', 'Umbrella permission: grants create, edit and delete access to every content tab.'),
  (gen_random_uuid(), 'content.events.view', 'Open the Events tab and read events.'),
  (gen_random_uuid(), 'content.events.create', 'Create new events.'),
  (gen_random_uuid(), 'content.events.update', 'Edit events and change their published status.'),
  (gen_random_uuid(), 'content.events.delete', 'Delete events.'),
  (gen_random_uuid(), 'content.gallery.view', 'Open the Gallery tab and read gallery items and categories.'),
  (gen_random_uuid(), 'content.gallery.create', 'Add new gallery items.'),
  (gen_random_uuid(), 'content.gallery.update', 'Edit gallery items, pin/unpin, publish/unpublish and manage gallery categories.'),
  (gen_random_uuid(), 'content.gallery.delete', 'Remove gallery items.'),
  (gen_random_uuid(), 'content.journal.view', 'Open the Journal tab and read journal posts.'),
  (gen_random_uuid(), 'content.journal.create', 'Create new journal posts from the Journal tab.'),
  (gen_random_uuid(), 'content.journal.update', 'Edit journal posts and change their published status.'),
  (gen_random_uuid(), 'content.journal.delete', 'Delete journal posts.'),
  (gen_random_uuid(), 'content.reviews.view', 'Open the Reviews tab and read guest reviews.'),
  (gen_random_uuid(), 'content.reviews.create', 'Add reviews from the admin workspace.'),
  (gen_random_uuid(), 'content.reviews.update', 'Approve, reject or reset review statuses.'),
  (gen_random_uuid(), 'content.reviews.delete', 'Delete guest reviews.'),
  (gen_random_uuid(), 'content.newsletter.view', 'Open the Newsletter tab and read subscribers.'),
  (gen_random_uuid(), 'content.newsletter.manage', 'Unsubscribe or delete newsletter subscribers.'),
  (gen_random_uuid(), 'team.view', 'Open Team & roles and view users, roles and permissions.'),
  (gen_random_uuid(), 'team.manage', 'Create admins, assign roles, create/edit/delete roles and permissions.'),
  (gen_random_uuid(), 'settings.view', 'Open Settings and read workspace settings, branding and page sections.'),
  (gen_random_uuid(), 'settings.manage', 'Update workspace settings, branding, notification preferences and page sections.'),
  (gen_random_uuid(), 'storage.manage', 'Upload images to storage and delete stored media.')
ON CONFLICT (key) DO UPDATE SET description = EXCLUDED.description;

-- Super admin keeps every permission in the matrix.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'super_admin'
ON CONFLICT DO NOTHING;

-- Admins get all content permissions (granular and umbrella) plus the existing
-- non-destructive workspace permissions.
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name = 'admin'
  AND (
    p.key IN (
      'bookings.view', 'bookings.create', 'bookings.update', 'bookings.cancel',
      'villas.view', 'villas.manage',
      'packages.view', 'packages.manage',
      'team.view', 'settings.view', 'storage.manage'
    )
    OR p.key LIKE 'content.%'
  )
ON CONFLICT DO NOTHING;
