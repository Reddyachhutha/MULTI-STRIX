import express from 'express';
import { campaignQueue } from '../queue.js';

const router = express.Router();

/**
 * POST /api/campaigns
 * Starts a new asynchronous campaign generation task.
 * Returns a task_id immediately.
 */
router.post('/campaigns', async (req, res) => {
  const { prompt, tone = 'Professional' } = req.body;

  if (!prompt || typeof prompt !== 'string' || prompt.trim() === '') {
    return res.status(400).json({
      success: false,
      error: 'Prompt is required and must be a non-empty string.'
    });
  }

  try {
    // Add job to the BullMQ queue
    const job = await campaignQueue.add(
      'generate-campaign',
      { prompt: prompt.trim(), tone },
      {
        removeOnComplete: { count: 100, age: 3600 }, // Keep completed jobs in Redis for 1hr (up to 100 jobs) to allow client polling
        removeOnFail: { count: 100 },               // Keep failed jobs for debugging/inspection
        attempts: 1                                  // Single attempt, handle failures in app
      }
    );

    console.log(`[API] Enqueued campaign task: ${job.id} for prompt: "${prompt}"`);

    return res.status(202).json({
      success: true,
      taskId: job.id,
      message: 'Campaign generation started in background.'
    });
  } catch (error) {
    console.error('[API] Failed to queue campaign task:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to queue the campaign task.'
    });
  }
});

/**
 * GET /api/campaigns/:id
 * Polls the status of an active campaign task.
 */
router.get('/campaigns/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const job = await campaignQueue.getJob(id);

    if (!job) {
      return res.status(404).json({
        success: false,
        error: `Campaign task with ID "${id}" was not found or has expired.`
      });
    }

    const state = await job.getState();
    const progress = job.progress;
    
    let result = null;
    let error = null;

    if (state === 'completed') {
      result = job.returnvalue;
    } else if (state === 'failed') {
      error = job.failedReason || 'Unknown error occurred during generation.';
    }

    return res.json({
      id: job.id,
      state, // 'waiting', 'active', 'completed', 'failed', etc.
      progress: typeof progress === 'number' ? progress : 0,
      result,
      error
    });
  } catch (error) {
    console.error(`[API] Failed to fetch task status for ID ${id}:`, error);
    return res.status(500).json({
      success: false,
      error: 'Failed to retrieve task status.'
    });
  }
});

export default router;
