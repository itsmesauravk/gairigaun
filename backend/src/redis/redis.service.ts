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

export interface LoginChallengeRecord {
  userId: string;
  codeHash: string;
  attempts: number;
}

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
    challenge: LoginChallengeRecord,
    ttlSeconds: number,
  ): Promise<void> {
    await this.client.set(
      `${LOGIN_CHALLENGE_PREFIX}${jti}`,
      JSON.stringify(challenge),
      'EX',
      ttlSeconds,
    );
  }

  async getLoginChallenge(jti: string): Promise<LoginChallengeRecord | null> {
    const raw = await this.client.get(`${LOGIN_CHALLENGE_PREFIX}${jti}`);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<LoginChallengeRecord>;
      if (
        typeof parsed.userId !== 'string' ||
        typeof parsed.codeHash !== 'string' ||
        typeof parsed.attempts !== 'number'
      ) {
        return null;
      }
      return {
        userId: parsed.userId,
        codeHash: parsed.codeHash,
        attempts: parsed.attempts,
      };
    } catch {
      return null;
    }
  }

  async incrementLoginChallengeAttempts(
    jti: string,
  ): Promise<LoginChallengeRecord | null> {
    const key = `${LOGIN_CHALLENGE_PREFIX}${jti}`;
    const raw = await this.client.get(key);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Partial<LoginChallengeRecord>;
      if (
        typeof parsed.userId !== 'string' ||
        typeof parsed.codeHash !== 'string' ||
        typeof parsed.attempts !== 'number'
      ) {
        await this.client.del(key);
        return null;
      }
      const next: LoginChallengeRecord = {
        userId: parsed.userId,
        codeHash: parsed.codeHash,
        attempts: parsed.attempts + 1,
      };
      await this.client.set(key, JSON.stringify(next), 'KEEPTTL');
      return next;
    } catch {
      await this.client.del(key);
      return null;
    }
  }

  async deleteLoginChallenge(jti: string): Promise<void> {
    await this.client.del(`${LOGIN_CHALLENGE_PREFIX}${jti}`);
  }
}
