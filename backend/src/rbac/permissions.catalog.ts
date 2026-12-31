export interface PermissionCatalogEntry {
  key: string;
  label: string;
  description: string;
  group: string;
}

/**
 * The permissions that are actually enforced by backend guards and the admin
 * UI. Only keys from this catalog can be created and assigned meaningful
 * access. Umbrella permissions (content.view / content.publish) continue to
 * cover their granular content permissions for backwards compatibility.
 */
export const PERMISSION_CATALOG: PermissionCatalogEntry[] = [
  {
    key: 'bookings.view',
    label: 'View bookings & calendar',
    description:
      'Open Bookings, Enquiries, Calendar, payments and booking/enquiry details.',
    group: 'Bookings',
  },
  {
    key: 'bookings.create',
    label: 'Create bookings',
    description: 'Create new manual bookings from the admin workspace.',
    group: 'Bookings',
  },
  {
    key: 'bookings.update',
    label: 'Update bookings & enquiries',
    description:
      'Edit booking details, update booking/enquiry statuses and save admin notes.',
    group: 'Bookings',
  },
  {
    key: 'bookings.cancel',
    label: 'Cancel bookings',
    description: 'Cancel an existing booking.',
    group: 'Bookings',
  },
  {
    key: 'villas.view',
    label: 'View villas',
    description: 'Open the Villas page and read villa records.',
    group: 'Villas',
  },
  {
    key: 'villas.manage',
    label: 'Manage villas',
    description: 'Create, edit, publish and delete villas.',
    group: 'Villas',
  },
  {
    key: 'packages.view',
    label: 'View packages',
    description: 'Open the Packages page and read package records.',
    group: 'Packages',
  },
  {
    key: 'packages.manage',
    label: 'Manage packages',
    description: 'Create, edit, show/hide and delete packages.',
    group: 'Packages',
  },
  {
    key: 'content.view',
    label: 'View all site content',
    description:
      'Umbrella permission: grants read access to every content tab (events, gallery, journal, reviews and newsletter).',
    group: 'Content',
  },
  {
    key: 'content.publish',
    label: 'Manage all site content',
    description:
      'Umbrella permission: grants create, edit and delete access to every content tab.',
    group: 'Content',
  },
  {
    key: 'content.events.view',
    label: 'View events',
    description: 'Open the Events tab and read events.',
    group: 'Content — Events',
  },
  {
    key: 'content.events.create',
    label: 'Create events',
    description: 'Create new events.',
    group: 'Content — Events',
  },
  {
    key: 'content.events.update',
    label: 'Update events',
    description: 'Edit events and change their published status.',
    group: 'Content — Events',
  },
  {
    key: 'content.events.delete',
    label: 'Delete events',
    description: 'Delete events.',
    group: 'Content — Events',
  },
  {
    key: 'content.gallery.view',
    label: 'View gallery',
    description: 'Open the Gallery tab and read gallery items and categories.',
    group: 'Content — Gallery',
  },
  {
    key: 'content.gallery.create',
    label: 'Upload gallery media',
    description: 'Add new gallery items.',
    group: 'Content — Gallery',
  },
  {
    key: 'content.gallery.update',
    label: 'Update gallery & categories',
    description:
      'Edit gallery items, pin/unpin, publish/unpublish and manage gallery categories.',
    group: 'Content — Gallery',
  },
  {
    key: 'content.gallery.delete',
    label: 'Delete gallery media',
    description: 'Remove gallery items.',
    group: 'Content — Gallery',
  },
  {
    key: 'content.journal.view',
    label: 'View journal',
    description: 'Open the Journal tab and read journal posts.',
    group: 'Content — Journal',
  },
  {
    key: 'content.journal.create',
    label: 'Create journal posts',
    description: 'Create new journal posts from the Journal tab.',
    group: 'Content — Journal',
  },
  {
    key: 'content.journal.update',
    label: 'Update journal posts',
    description: 'Edit journal posts and change their published status.',
    group: 'Content — Journal',
  },
  {
    key: 'content.journal.delete',
    label: 'Delete journal posts',
    description: 'Delete journal posts.',
    group: 'Content — Journal',
  },
  {
    key: 'content.reviews.view',
    label: 'View reviews',
    description: 'Open the Reviews tab and read guest reviews.',
    group: 'Content — Reviews',
  },
  {
    key: 'content.reviews.create',
    label: 'Create reviews',
    description: 'Add reviews from the admin workspace.',
    group: 'Content — Reviews',
  },
  {
    key: 'content.reviews.update',
    label: 'Moderate reviews',
    description: 'Approve, reject or reset review statuses.',
    group: 'Content — Reviews',
  },
  {
    key: 'content.reviews.delete',
    label: 'Delete reviews',
    description: 'Delete guest reviews.',
    group: 'Content — Reviews',
  },
  {
    key: 'content.newsletter.view',
    label: 'View newsletter subscribers',
    description: 'Open the Newsletter tab and read subscribers.',
    group: 'Content — Newsletter',
  },
  {
    key: 'content.newsletter.manage',
    label: 'Manage newsletter subscribers',
    description: 'Unsubscribe or delete newsletter subscribers.',
    group: 'Content — Newsletter',
  },
  {
    key: 'team.view',
    label: 'View team & roles',
    description: 'Open Team & roles and view users, roles and permissions.',
    group: 'Team & roles',
  },
  {
    key: 'team.manage',
    label: 'Manage team & roles',
    description:
      'Create admins, assign roles, create/edit/delete roles and permissions.',
    group: 'Team & roles',
  },
  {
    key: 'settings.view',
    label: 'View settings',
    description:
      'Open Settings and read workspace settings, branding and page sections.',
    group: 'Settings',
  },
  {
    key: 'settings.manage',
    label: 'Manage settings',
    description:
      'Update workspace settings, branding, notification preferences and page sections.',
    group: 'Settings',
  },
  {
    key: 'storage.manage',
    label: 'Upload & delete media',
    description: 'Upload images to storage and delete stored media.',
    group: 'Storage',
  },
];

const CATALOG_BY_KEY = new Map(
  PERMISSION_CATALOG.map((entry) => [entry.key, entry]),
);

export function getCatalogPermission(key: string) {
  return CATALOG_BY_KEY.get(key.trim());
}

export function isCatalogPermission(key: string): boolean {
  return CATALOG_BY_KEY.has(key.trim());
}
