# MULTI-STRIXai: Multi-Modal AI Content Marketing Engine

MULTI-STRIXai is an integrated, multi-modal content generation engine built for marketing and digital campaign teams. It allows users to input a single product description or campaign brief and simultaneously generates platform-optimized copywriting (blog article, social posts), complementary AI-generated images, and structured SEO metadata in the background.

🔗 **Live Production URL**: [https://multi-strix-frontend.onrender.com](https://multi-strix-frontend.onrender.com)  
🔗 **API Server URL**: [https://multi-strix.onrender.com](https://multi-strix.onrender.com)

---

## 🏗️ Architecture & Features

```
[Client App]
     │ (POST /api/campaigns)
     ▼
[Express Server] ──(Enqueue Job)──► [Redis Queue]
     │                                    │
     │ (GET /api/campaigns/:id)           ▼ (Trigger Worker)
     ▲ ◄─────────(Poll Status)────── [BullMQ Worker]
                                          │
                                 ┌────────┴────────┐ (Parallel Execution)
                                 ▼                 ▼
                         [Gemini/GPT-4o]   [Pollinations/DALL-E]
                           (Text Copy)        (Graphics)
```

- **Asynchronous Task Queue**: Uses **BullMQ** and **Redis** to offload heavy API generation queries, keeping the client interface responsive.
- **Parallel AI Execution**: Executes text generation and dual image designs concurrently using `Promise.all` to cut wait times in half.
- **Structured JSON Mode**: Enforces schemas to return clean, reliable, and parseable campaign data fields.
- **Google Gemini API Support**: Integrated Google's **Gemini 1.5 Flash** model (via OpenAI compatibility) for fast, free-tier text generation (15 RPM).
- **Free Keyless Sandbox Fallback**: Leverages **Pollinations.ai** for dynamic, real-time keyless AI text and image generation out-of-the-box.
- **Session History Logging**: Local cache dashboard using `localStorage` to recall past campaign packs instantly.

---

## 🛠️ Local Development Setup

To run MULTI-STRIXai locally on a Windows machine:

### 1. Prerequisite: Local Redis Database
Run the included PowerShell script to download, extract, and configure a portable, system-free Windows Redis instance:
```powershell
# Automatically download and set up portable Redis
.\setup-redis.ps1

# Start the Redis server
.\start-redis.ps1
```

### 2. Configure Environment Variables
Create a `.env` file in the `backend/` directory:
```ini
PORT=5000
REDIS_HOST=127.0.0.1
REDIS_PORT=6379

# Set to "mock" to use the free keyless Pollinations.ai sandbox
OPENAI_API_KEY=mock

# (Optional) Get a 100% free key from https://aistudio.google.com/
GEMINI_API_KEY=
```

### 3. Launch Backend Server & Worker
```bash
cd backend
npm install
npm run dev
```
The backend API and worker thread will start on `http://localhost:5000`.

### 4. Launch Frontend Dashboard
In a separate terminal window:
```bash
cd frontend
npm install
npm run dev
```
Open **[http://localhost:5173](http://localhost:5173)** in your browser.

---

## 🚀 Cloud Deployment on Render

This repository includes a [`render.yaml`](./render.yaml) Blueprint file configured for one-click deployment.

### Automated Setup (Blueprint)
1. Go to your **Render Dashboard**, select **New +** -> **Blueprint**.
2. Connect your GitHub repository.
3. Provide your environment variables (e.g. `GEMINI_API_KEY`).
4. Click **Apply**. Render will automatically provision:
   - A free **Redis** service.
   - A **Node.js Web Service** (Express backend + BullMQ worker).
   - A **Static Site** (React frontend).
