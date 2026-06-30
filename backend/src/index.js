import express from 'express';
import cors from 'cors';
import { PORT } from './config.js';
import campaignRouter from './routes/campaign.js';
import { startWorker } from './worker.js';

const app = express();

// Enable CORS for frontend dashboard queries
app.use(cors());
app.use(express.json());

// Root API Welcome Page
app.get('/', (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>MULTI-STRIXai API</title>
        <style>
          body {
            font-family: system-ui, -apple-system, sans-serif;
            background: radial-gradient(circle at top left, #0d1527, #070a13);
            color: #f8fafc;
            display: flex;
            align-items: center;
            justify-content: center;
            height: 100vh;
            margin: 0;
          }
          .container {
            text-align: center;
            border: 1px solid rgba(255,255,255,0.08);
            padding: 3rem;
            border-radius: 1.5rem;
            background: rgba(17, 24, 39, 0.6);
            backdrop-filter: blur(16px);
            box-shadow: 0 20px 50px rgba(0,0,0,0.6);
            max-width: 450px;
          }
          h1 {
            background: linear-gradient(135deg, #a5b4fc, #ec4899, #8b5cf6);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            margin-bottom: 0.5rem;
            font-size: 2.25rem;
            font-weight: 800;
          }
          p {
            color: #94a3b8;
            margin-bottom: 2rem;
            font-size: 1.05rem;
            line-height: 1.5;
          }
          a {
            color: #fff;
            text-decoration: none;
            font-weight: 600;
            background: linear-gradient(135deg, #6366f1, #8b5cf6);
            padding: 0.75rem 1.5rem;
            border-radius: 0.75rem;
            transition: all 0.2s;
            box-shadow: 0 4px 15px rgba(99, 102, 241, 0.3);
            display: inline-block;
          }
          a:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(99, 102, 241, 0.45);
          }
        </style>
      </head>
      <body>
        <div class="container">
          <h1>🚀 MULTI-STRIXai</h1>
          <p>The campaign content marketing engine backend services are active and running successfully.</p>
          <a href="/health">Verify Service Status</a>
        </div>
      </body>
    </html>
  `);
});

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
