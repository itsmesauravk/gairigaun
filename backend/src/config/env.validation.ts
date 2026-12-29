const REQUIRED_ENV = [
  'DATABASE_URL',
  'REDIS_URL',
  'JWT_SECRET',
  'REFRESH_SECRET',
] as const;
const SECRET_ENV = ['JWT_SECRET', 'REFRESH_SECRET'] as const;
const STORAGE_ENV = [
  'STORAGE_ENDPOINT',
  'STORAGE_REGION',
  'STORAGE_BUCKET',
  'STORAGE_ACCESS_KEY_ID',
  'STORAGE_SECRET_ACCESS_KEY',
  'STORAGE_PUBLIC_BASE_URL',
] as const;

function isPresent(value: unknown): boolean {
  return typeof value === 'string' && value.trim().length > 0;
}

export function validateEnv(config: Record<string, unknown>) {
  for (const key of REQUIRED_ENV) {
    const value = config[key];
    if (!isPresent(value)) {
      throw new Error(`${key} is required`);
    }
  }

  for (const key of SECRET_ENV) {
    const value = config[key] as string;
    if (value.length < 32) {
      throw new Error(`${key} must be at least 32 characters long`);
    }
  }

  const configuredStorage = STORAGE_ENV.filter((key) => isPresent(config[key]));
  if (
    configuredStorage.length > 0 &&
    configuredStorage.length < STORAGE_ENV.length
  ) {
    const missing = STORAGE_ENV.filter((key) => !isPresent(config[key]));
    throw new Error(
      `Storage configuration is incomplete: missing ${missing.join(', ')}`,
    );
  }
  if (config.NODE_ENV === 'production' && configuredStorage.length === 0) {
    throw new Error(
      'Image storage is required in production. Set STORAGE_* environment variables.',
    );
  }

  return config;
}
