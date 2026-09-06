import { Queue } from 'bullmq';
import IORedis from 'ioredis';
import { REDIS_HOST, REDIS_PORT, REDIS_URL } from './config.js';

// Setup connection options with maxRetriesPerRequest: null (required by BullMQ)
export const redisConnection = REDIS_URL
  ? new IORedis(REDIS_URL, { maxRetriesPerRequest: null })
  : new IORedis({
      host: REDIS_HOST,
      port: REDIS_PORT,
      maxRetriesPerRequest: null
    });

redisConnection.on('error', (err) => {
  console.error('[Redis] Connection Error:', err.message);
});

export const campaignQueue = new Queue('campaign-queue', {
  connection: redisConnection,
});

console.log(`[Queue] Initialized campaign-queue on Redis at ${REDIS_HOST}:${REDIS_PORT}`);
