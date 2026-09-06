import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { PORT } from './config.js';
import campaignRouter from './routes/campaign.js';
import { startWorker } from './worker.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
const FRONTEND_URL = process.env.FRONTEND_URL || 'https://multi-strix-frontend.onrender.com';

const app = express();

// Enable CORS for frontend dashboard queries
app.use(cors());
app.use(express.json());

// Serve static frontend build if present
if (fs.existsSync(frontendDistPath)) {
  app.use(express.static(frontendDistPath));
}

// Root API Welcome Page / Application Launcher
app.get('/', (req, res) => {
  // If static React build exists, serve the main index.html file directly
  const indexPath = path.join(frontendDistPath, 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }

  // If accessed from a web browser, redirect to the live frontend app URL
  const isHtmlRequest = req.headers.accept && req.headers.accept.includes('text/html');
  if (isHtmlRequest && req.query.redirect !== 'false') {
    return res.redirect(FRONTEND_URL);
  }

  // Fallback API Status Page with direct link to Frontend Dashboard UI
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>MULTI-STRIXai - API & App Dashboard</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            background: radial-gradient(circle at top left, #0d1527, #070a13);
            color: #f8fafc;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            padding: 1.5rem;
          }
          .container {
            text-align: center;
            border: 1px solid rgba(255,255,255,0.08);
            padding: 3rem 2.5rem;
            border-radius: 1.5rem;
            background: rgba(17, 24, 39, 0.7);
            backdrop-filter: blur(16px);
            box-shadow: 0 20px 50px rgba(0,0,0,0.6);
            max-width: 480px;
            width: 100%;
          }
          .icon {
            font-size: 3rem;
            margin-bottom: 1rem;
            display: inline-block;
          }
          h1 {
            background: linear-gradient(135deg, #a5b4fc, #ec4899, #8b5cf6);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            margin-bottom: 0.75rem;
            font-size: 2.25rem;
            font-weight: 800;
          }
          p {
            color: #94a3b8;
            margin-bottom: 2rem;
            font-size: 1.05rem;
            line-height: 1.6;
          }
          .btn-group {
            display: flex;
            flex-direction: column;
            gap: 1rem;
          }
          a.btn-primary {
            color: #fff;
            text-decoration: none;
            font-weight: 700;
            font-size: 1.1rem;
            background: linear-gradient(135deg, #6366f1, #8b5cf6);
            padding: 0.9rem 1.75rem;
            border-radius: 0.85rem;
            transition: all 0.2s ease;
            box-shadow: 0 4px 18px rgba(99, 102, 241, 0.4);
            display: block;
          }
          a.btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 25px rgba(99, 102, 241, 0.6);
          }
          a.btn-secondary {
            color: #cbd5e1;
            text-decoration: none;
            font-weight: 600;
            font-size: 0.95rem;
            background: rgba(255, 255, 255, 0.05);
            border: 1px solid rgba(255, 255, 255, 0.1);
            padding: 0.75rem 1.5rem;
            border-radius: 0.85rem;
            transition: all 0.2s ease;
            display: block;
          }
          a.btn-secondary:hover {
            background: rgba(255, 255, 255, 0.1);
            color: #fff;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="icon">🚀</div>
          <h1>MULTI-STRIXai</h1>
          <p>The backend services are online and active. Click below to launch the campaign marketing dashboard application.</p>
          <div class="btn-group">
            <a href="${FRONTEND_URL}" class="btn-primary">✨ Open MULTI-STRIXai App</a>
            <a href="/health" class="btn-secondary">Verify API Health Status</a>
          </div>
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

// SPA Fallback Route
app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path === '/health') {
    return next();
  }
  const indexPath = path.join(frontendDistPath, 'index.html');
  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }
  next();
});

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
