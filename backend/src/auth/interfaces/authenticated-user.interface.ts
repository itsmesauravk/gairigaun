export interface AuthenticatedUser {
  id: string;
  email: string;
  displayName: string;
  isActive: boolean;
  createdAt?: Date;
  roles: string[];
  role: string;
  permissions: string[];
  scope: string[];
}
