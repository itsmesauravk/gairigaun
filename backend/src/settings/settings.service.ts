import { Injectable } from '@nestjs/common';
import { toIsoTimestamp } from '../common/utils/dates';
import { DatabaseService } from '../database/database.service';
import { UpdateSettingsDto } from './dto/settings.dto';

@Injectable()
export class SettingsService {
  constructor(private readonly db: DatabaseService) {}

  async getPublicProfile() {
    const row = await this.getSetting('client_profile');
    return row ?? {};
  }

  async getAdminSettings() {
    const result = await this.db.query<{
      key: string;
      value: unknown;
      updated_at: Date;
    }>('SELECT key, value, updated_at FROM site_settings');
    const settings: Record<string, unknown> = {};
    const updatedAt: Record<string, string | null> = {};
    for (const row of result.rows) {
      settings[row.key] = row.value;
      updatedAt[row.key] = toIsoTimestamp(row.updated_at);
    }
    return {
      clientProfile: (settings.client_profile as Record<string, unknown>) ?? {},
      notifications: (settings.notifications as Record<string, boolean>) ?? {},
      updatedAt,
    };
  }

  async update(dto: UpdateSettingsDto) {
    if (dto.clientProfile) {
      await this.upsertSetting('client_profile', dto.clientProfile);
    }
    if (dto.notifications) {
      await this.upsertSetting('notifications', dto.notifications);
    }
    return this.getAdminSettings();
  }

  async updateNotifications(notifications: Record<string, boolean>) {
    const existing = (await this.getSetting('notifications')) ?? {};
    await this.upsertSetting('notifications', {
      ...existing,
      ...notifications,
    });
    return this.getAdminSettings();
  }

  private async getSetting(key: string): Promise<unknown> {
    const result = await this.db.query<{ value: unknown }>(
      'SELECT value FROM site_settings WHERE key = $1',
      [key],
    );
    return result.rows[0]?.value ?? null;
  }

  private async upsertSetting(key: string, value: unknown) {
    await this.db.query(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (key) DO UPDATE SET
         value = EXCLUDED.value,
         updated_at = NOW()`,
      [key, JSON.stringify(value)],
    );
  }
}
