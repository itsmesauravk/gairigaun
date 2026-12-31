import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

const REFRESH_KEY_PREFIX = 'auth:refresh:';
const LOGIN_CHALLENGE_PREFIX = 'auth:login-challenge:';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis;

  constructor(config: ConfigService) {
    this.client = new Redis(config.getOrThrow<string>('REDIS_URL'), {
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
    });
    this.client.on('error', (error) => {
      this.logger.error(`Redis connection error: ${error.message}`);
    });
  }

  async onModuleInit(): Promise<void> {
    await this.client.ping();
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.quit();
  }

  async setRefreshSession(
    jti: string,
    userId: string,
    ttlSeconds: number,
  ): Promise<void> {
    await this.client.set(
      `${REFRESH_KEY_PREFIX}${jti}`,
      userId,
      'EX',
      ttlSeconds,
    );
  }

  async getRefreshSession(jti: string): Promise<string | null> {
    return this.client.get(`${REFRESH_KEY_PREFIX}${jti}`);
  }

  async deleteRefreshSession(jti: string): Promise<void> {
    await this.client.del(`${REFRESH_KEY_PREFIX}${jti}`);
  }

  async setLoginChallenge(
    jti: string,
    userId: string,
    ttlSeconds: number,
  ): Promise<void> {
    await this.client.set(
      `${LOGIN_CHALLENGE_PREFIX}${jti}`,
      userId,
      'EX',
      ttlSeconds,
    );
  }

  async getLoginChallenge(jti: string): Promise<string | null> {
    return this.client.get(`${LOGIN_CHALLENGE_PREFIX}${jti}`);
  }

  async deleteLoginChallenge(jti: string): Promise<void> {
    await this.client.del(`${LOGIN_CHALLENGE_PREFIX}${jti}`);
  }
}
