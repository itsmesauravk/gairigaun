import type { AdminIconName } from "@/config/admin";

export type BookingStatus = "pending" | "confirmed" | "completed" | "cancelled";

export type Booking = {
  id: string;
  reference: string;
  guestName: string;
  guestEmail: string;
  guestPhone: string;
  item: string;
  type: "stay" | "package" | "event";
  checkIn: string;
  checkOut: string;
  guests: number;
  amount: number;
  status: BookingStatus;
  createdAt: string;
  notes?: string;
};

export type AdminRole = "super_admin" | "admin" | "user";

export type AdminMember = {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  status: "active" | "invited" | "suspended";
  lastActive: string;
  joinedAt: string;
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
  id: AdminRole;
  name: string;
  description: string;
  permissionCount: number;
  memberCount: number;
};

export type PermissionGroup = {
  resource: string;
  permissions: {
    key: string;
    label: string;
    roles: AdminRole[];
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
