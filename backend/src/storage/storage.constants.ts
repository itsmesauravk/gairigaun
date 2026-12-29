export const IMAGE_FOLDERS = [
  'general',
  'packages',
  'villas',
  'gallery',
  'branding',
] as const;

export type ImageFolder = (typeof IMAGE_FOLDERS)[number];

export const ALLOWED_IMAGE_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
} as const;
