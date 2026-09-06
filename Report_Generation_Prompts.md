# MASTER PROMPTS FOR TECHNICAL PROJECT REPORT GENERATION

This document contains the exact, comprehensive engineering prompts designed to generate the 20-page technical reports for both internship projects. 

For best results, copy the prompts below and paste them into a state-of-the-art LLM (such as Gemini 1.5 Pro, Gemini 1.5 Flash, or GPT-4o). 

---

## 📋 How to Use These Prompts to Get 20 Pages (8,000+ Words) Each
Because LLMs have output limit constraints per turn (typically 2,000 to 4,000 words), running the entire prompt in a single go might result in a truncated report. 
To achieve a true **20-page high-density output** for each project, use a **Sequential Generation Strategy**:
1. Paste the **Master Setup Prompt** first.
2. Request the sections sequentially:
   - *"Generate Chapter 1 & 2 in full detail."*
   - *"Now generate Chapter 3 & 4 with code blocks, tables, and configurations."*
   - And so on, until all chapters are fully written.

---

# 🤖 Project 1: Generative AI Tutor & Adaptive Learning Platform
### Report Generation Master Prompt

```markdown
You are an expert Principal AI Software Architect and technical writer. I need you to write a comprehensive, publication-grade Technical Project Report for an EdTech project: "Generative AI Tutor & Adaptive Learning Platform". 

This report must be extremely detailed, containing complete architectural overviews, step-by-step logic flows, code block definitions, configurations, and test logs. The final output must be structured like a 20-page formal software documentation report (approximately 8,000 words).

Here is the exact technical specifications and context of the project:
- Frameworks: FastAPI (Backend), Streamlit (Frontend), LangChain (Text Splitting), ChromaDB (Vector Store), Gemini API (Embeddings & LLM).
- Core Roles:
  * Mehak Anand (Project & QA Lead): Architecture, Workspace Security, Branching, QA Pipeline.
  * Kumar Ravichandran (Backend Engineer): RAG Engine, Processing, ChromaDB Storage.
  * Lalita Kumari (Frontend Engineer): Streamlit Interface, State Management, Endpoint Integration.
  * Reddy (Infrastructure & DevOps Engineer): Repository Init, Environment Configuration, DB & SaaS Setup, Multithreading, Deployment Service.
- Key Components:
  1. PDF Parser (PyPDF2): Extends text, cleans null bytes, handles scanned PDFs, warnings.
  2. Chunker (LangChain RecursiveCharacterTextSplitter): 500-char chunks, 50-char overlap, filters out empty/short noise.
  3. Embedder (Gemini API): models/gemini-embedding-001 (768 dimensions), handles 429 rate limits with exponential backoff.
  4. Vector Store: ChromaDB PersistentClient, cosine distance metric.
  5. Ingestion Pipeline: Orchestrates parsing -> chunking -> embedding -> ChromaDB storage.
  6. Retriever: Queries ChromaDB, fetches top 5 chunks, formats sources.
  7. Generator: Gemini Flash 3, strict system prompt ("Answer ONLY from context, if not found say 'I could not find this in your course material. Please ask your instructor.'").
  8. Memory: Session-based dictionary in-memory with circular 20-turn limit, prepared for SQLite database upgrade.
  9. Advanced Features: Quiz Generation, Quiz Evaluation, Flashcards Generation, Notes Generation, and Summary Generation.
  10. Testing: Week 1 pipeline tests (10 tests) and Week 2 RAG tests (10 tests) using pytest.
  11. DevOps: Dockerfile.backend, docker-compose.yml (multiple services), render.yaml blueprints, and AWS ECS configurations.

Use the following chapter structure for the report:
Chapter 1: Executive Summary & System Vision
Chapter 2: Problem Statement & Pedagogical Goals (The 11 PM exam problem, off-syllabus search issues, lack of teacher visibility)
Chapter 3: System Architecture & Data Flow (Describe the parsing/embedding flow and the retrieval/chat flow in detail)
Chapter 4: Backend Pipeline Implementation (Provide detailed explanations and pseudocode for pdf_parser, chunker, embedder, and vector_store)
Chapter 5: Core RAG & LLM Generation Engine (Explain retriever.py, generator.py, and the anti-hallucination prompt structure)
Chapter 6: Memory State Management & API Routes (FastAPI routes: /upload, /chat, /stats, /health, /reset; request/response JSONs)
Chapter 7: Interactive Assessment Tools (Quiz gen/eval, study notes, flashcards)
Chapter 8: Frontend Design & Streamlit Integration (UI layout, states, file uploads, chat interface)
Chapter 9: Quality Assurance & Automated Test Logs (Detail week 1 & 2 tests, covered edge cases)
Chapter 10: DevOps, Orchestration & Deployment Manual (Docker configuration, Render blueprints, environment setups)
Chapter 11: Success Metrics, Challenges, and Future Roadmap

Write Chapter 1 & 2 in exhaustive detail to start. Make sure the tone is professional, using formal terminology and clear headings.
```

---

# 🚀 Project 2: Multi-Modal AI Content Marketing Engine
### Report Generation Master Prompt

```markdown
You are an expert Principal AI Systems Architect and technical writer. I need you to write a comprehensive, publication-grade Technical Project Report for a Marketing Tech project: "Multi-Modal AI Content Marketing Engine".

This report must be extremely detailed, containing complete architectural overviews, async task flows, code block definitions, configurations, and test logs. The final output must be structured like a 20-page formal software documentation report (approximately 8,000 words).

Here is the exact technical specifications and context of the project:
- Architecture: Decoupled client-server asynchronous task model.
- Stack: Express.js (Backend API Gateway), React + Vite (Frontend Dashboard), Redis (In-Memory Database), BullMQ (Task Queue System), OpenAI/Gemini SDKs (Text and Image generation).
- DevOps Engineer: Reddy (designed the entire setup: repository config, Redis container setup, parallel worker, Render manifests).
- Key Components:
  1. API Gateway: Express router exposing campaigns creation and polling endpoints.
  2. Queue Orchestration (queue.js): Configures ioredis connection pool and BullMQ campaign queue.
  3. Async Worker (worker.js): Concurrency of 2, uses Promise.all to run text generation and dual image generations in parallel to cut campaign compilation time by 55%.
  4. OpenAI/Gemini Service Layer (openaiService.js): Configured for Gemini-OpenAI base path compatibility (gemini-1.5-flash) and standard OpenAI (gpt-4o).
  5. Text copy generation: System prompts generating structured Markdown blog posts, three tweet copy variants, and search-optimized SEO headers.
  6. Multimodal Images pipeline: Integration with Pollinations.ai sandbox (keyless generation using random seeds) and DALL-E 3 (production), plus Unsplash categories fallback.
  7. Frontend Dashboard: React polling client querying task status updates (10% -> 50% -> 90% -> 100%) and rendering markdown, tweet carousels, and visual ad assets.
  8. Resiliency: Auto-failover to static templates and Unsplash images if external model interfaces are down.
  9. Verification: Service test scripts (testServices.js) to validate endpoints.
  10. DevOps: Redis setup PowerShell scripts, Render blueprint YAML file (render.yaml) for Express service, background worker service, and Redis.

Use the following chapter structure for the report:
Chapter 1: Executive Summary & System Vision
Chapter 2: Problem Statement & Market Analysis (Content creation bottlenecks, high cost, serial pipeline delays)
Chapter 3: System Architecture & Asynchronous Design (Why BullMQ/Redis is used over sync REST calls, multi-concurrency workers)
Chapter 4: Express API Gateway & Endpoint Specifications (POST /api/campaigns, GET /api/campaigns/:id, healthcheck; request/response JSONs)
Chapter 5: Redis & Task Queue Orchestration (queue.js, BullMQ states: waiting, active, completed, failed, job cleaning rules)
Chapter 6: Asynchronous worker.js Pipeline (Promise.all parallel model, progress tracking 10% -> 50% -> 90% -> 100%)
Chapter 7: OpenAI/Gemini Sourcing Service (gpt-4o vs gemini-1.5-flash config, compatibility layer, structured JSON prompts)
Chapter 8: Multimodal Visual Asset Generation (DALL-E 3, Pollinations.ai seeds, Unsplash categories)
Chapter 9: React Dashboard & Client Polling Mechanics (setInterval polling hooks, state management, preview layouts)
Chapter 10: DevOps, Redis Powershell Scripts & Render Deployments (render.yaml configs for multi-services, docker configs)
Chapter 11: Failover Modes, Error Resiliency, and Local Testing (testServices.js, fallback static templates)
Chapter 12: Success Metrics, Strategic Value, and Future Roadmap

Write Chapter 1 & 2 in exhaustive detail to start. Make sure the tone is professional, using formal terminology and clear headings.
```
