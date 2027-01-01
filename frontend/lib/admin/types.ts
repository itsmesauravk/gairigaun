import type { AdminIconName } from "@/config/admin";

export type BookingStatus =
  | "pending"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "rejected";
export type BookingType = "stay" | "package" | "event" | "general";

export type Booking = {
  id: string;
  reference: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  item: string;
  type: BookingType;
  intent?: "booking" | "enquiry";
  villaId?: string;
  packageId?: string;
  eventId?: string;
  checkIn: string;
  checkOut: string;
  guests: number;
  amount: number;
  deposit?: number;
  amountPaid?: number;
  status: BookingStatus;
  createdAt: string;
  updatedAt?: string;
  notes?: string;
  adminNotes?: string;
  interest?: string;
  source?: string;
};

export type VillaRecord = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  details: string[];
  rate: number;
  sleeps: number;
  image: string;
  badge?: string;
  status: "published" | "draft";
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type PackageRecord = {
  id: string;
  name: string;
  price: number;
  unit: string;
  perPerson: boolean;
  description: string;
  inclusions: string[];
  image: string;
  badge?: string;
  active: boolean;
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type SiteEventRecord = {
  id: string;
  date: string;
  title: string;
  time: string;
  category: string;
  description: string;
  price?: string;
  image: string;
  enquiryType: string;
  status: "published" | "draft";
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type GalleryRecord = {
  id: string;
  src: string;
  alt: string;
  caption: string;
  category: string;
  span?: "wide" | "tall";
  videoSrc?: string;
  poster?: string;
  status: "published" | "draft";
  pinned?: boolean;
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type GalleryCategoryRecord = {
  id: string;
  name: string;
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type JournalRecord = {
  id: string;
  title: string;
  excerpt: string;
  category: string;
  date: string;
  readTime: string;
  image: string;
  body: string[];
  status: "published" | "draft";
  sortOrder?: number;
  createdAt?: string;
  updatedAt?: string;
};

export type ReviewRecord = {
  id: string;
  name: string;
  location?: string;
  stay?: string;
  rating: number;
  quote: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  updatedAt?: string;
};

export type EventEnquiryRecord = {
  id: string;
  reference: string;
  eventType: string;
  date: string;
  guests: number;
  organisation?: string;
  name: string;
  phone: string;
  email: string;
  notes?: string;
  status: "pending" | "contacted" | "closed";
  createdAt: string;
  updatedAt?: string;
};

export type SubscriberRecord = {
  id: string;
  email: string;
  status: "active" | "unsubscribed";
  createdAt: string;
  updatedAt?: string;
};

export type PaymentRecord = {
  id: string;
  reference: string;
  bookingId?: string;
  villaId?: string;
  villa: string;
  name: string;
  email: string;
  phone: string;
  arrival: string;
  departure: string;
  guests: number;
  nights: number;
  total: number;
  deposit: number;
  method: "card" | "esewa" | "khalti";
  paymentDetail: string;
  notes?: string;
  status: string;
  paidAt: string;
  createdAt: string;
};

export type AdminRole = "super_admin" | "admin" | "user" | (string & {});

export type AdminMember = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  roles?: string[];
  status: "active" | "invited" | "suspended";
  lastActive: string;
  joinedAt: string;
};

export type AdminUserRecord = {
  id: string;
  email: string;
  displayName: string;
  isActive: boolean;
  createdAt: string;
  roles: string[];
  permissions: string[];
};

export type RoleRecord = {
  id: string;
  name: string;
  description: string | null;
  isSystem?: boolean;
  createdAt?: string;
  permissions: { id: string; key: string; description: string | null }[];
};

export type PermissionRecord = {
  id: string;
  key: string;
  description: string | null;
};

export type PermissionCatalogEntry = {
  key: string;
  label: string;
  description: string;
  group: string;
};

export type SettingsResponse = {
  clientProfile: Record<string, unknown>;
  notifications: Record<string, boolean>;
  updatedAt?: Record<string, string | null>;
};

export type ActivityItem = {
  id: string;
  title: string;
  description: string;
  time: string;
  actor: string;
  icon: AdminIconName;
};

export type RoleDefinition = {
  id: string;
  name: string;
  description: string;
  permissionCount: number;
  memberCount: number;
  permissions?: string[];
};

export type PermissionGroup = {
  resource: string;
  permissions: {
    key: string;
    label: string;
    roles: string[];
  }[];
};

export type JournalEntry = {
  id: string;
  title: string;
  category: string;
  status: "published" | "draft";
  date: string;
  readTime: string;
};
