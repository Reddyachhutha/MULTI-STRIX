import { Worker } from 'bullmq';
import { redisConnection } from './queue.js';
import { generateCampaignText, generateCampaignImage } from './services/openaiService.js';

export function startWorker() {
  const worker = new Worker(
    'campaign-queue',
    async (job) => {
      const { prompt, tone } = job.data;
      console.log(`[Worker] Started job ${job.id} for prompt: "${prompt}" [Tone: ${tone}]`);

      try {
        await job.updateProgress(10);

        // Run Text and Image generation in parallel to cut overall wait time in half
        const textPromise = (async () => {
          console.log(`[Worker] Starting text generation for job ${job.id}...`);
          const textResult = await generateCampaignText(prompt, tone);
          console.log(`[Worker] Completed text generation for job ${job.id}.`);
          await job.updateProgress(50);
          return textResult;
        })();

        const imagePromise1 = (async () => {
          console.log(`[Worker] Starting image #1 generation for job ${job.id}...`);
          const imgUrl = await generateCampaignImage(prompt, 0);
          console.log(`[Worker] Completed image #1 for job ${job.id}.`);
          return imgUrl;
        })();

        const imagePromise2 = (async () => {
          console.log(`[Worker] Starting image #2 generation for job ${job.id}...`);
          const imgUrl = await generateCampaignImage(prompt, 1);
          console.log(`[Worker] Completed image #2 for job ${job.id}.`);
          return imgUrl;
        })();

        // Await all parallel generation promises
        const [textResult, img1Url, img2Url] = await Promise.all([
          textPromise,
          imagePromise1,
          imagePromise2,
        ]);

        await job.updateProgress(90);

        console.log(`[Worker] Finished all generations for job ${job.id}.`);

        // Return unified result structure
        return {
          prompt,
          tone,
          blogPost: textResult.blogPost,
          tweets: textResult.tweets,
          seo: textResult.seo,
          images: [img1Url, img2Url],
          completedAt: new Date().toISOString()
        };
      } catch (err) {
        console.error(`[Worker] Error processing job ${job.id}:`, err);
        throw err; // BullMQ marks job as failed automatically
      }
    },
    {
      connection: redisConnection,
      concurrency: 2 // Allow processing 2 jobs in parallel on this worker thread
    }
  );

  worker.on('active', (job) => {
    console.log(`[Worker] Job ${job.id} is now active.`);
  });

  worker.on('completed', (job, result) => {
    console.log(`[Worker] Job ${job.id} completed successfully.`);
  });

  worker.on('failed', (job, err) => {
    console.error(`[Worker] Job ${job.id || 'unknown'} failed: ${err.message}`);
  });

  console.log('[Worker] BullMQ Worker started successfully and listening for jobs...');
  return worker;
}
