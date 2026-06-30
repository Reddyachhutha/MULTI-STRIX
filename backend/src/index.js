import express from 'express';
import cors from 'cors';
import { PORT } from './config.js';
import campaignRouter from './routes/campaign.js';
import { startWorker } from './worker.js';

const app = express();

// Enable CORS for frontend dashboard queries
app.use(cors());
app.use(express.json());

// Healthcheck endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// API Routes
app.use('/api', campaignRouter);

// Start the background task worker
startWorker();

// Start Express Server
app.listen(PORT, () => {
  console.log(`===================================================`);
  console.log(`🚀 Campaign Content Engine Backend Online`);
  console.log(`🔗 Address: http://localhost:${PORT}`);
  console.log(`⚙️  Worker Thread active & listening to BullMQ`);
  console.log(`===================================================`);
});
