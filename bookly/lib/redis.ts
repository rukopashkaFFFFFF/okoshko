/**
 * MODULE: Redis client for link tokens and BullMQ
 * ЭТАП: 5
 * ЗАВИСИТ ОТ: REDIS_URL env
 */

import "server-only";
import Redis from "ioredis";

const globalForRedis = globalThis as unknown as {
  redis: Redis | undefined;
};

export const redis = globalForRedis.redis ?? new Redis(process.env.REDIS_URL ?? "redis://localhost:6379", {
  maxRetriesPerRequest: null,
  enableOfflineQueue: false,
});

if (process.env.NODE_ENV !== "production") globalForRedis.redis = redis;
