# TECHNICAL PROJECT REPORT: GENERATIVE AI TUTOR & ADAPTIVE LEARNING PLATFORM

**Course/Context:** EdTech AI Engineering Internship  
**Project Reference:** Project-1-Education-EdTech  
**Team Members & Roles:**  
* **Mehak Anand:** Project & QA Lead (Architecture, Workspace Security, Branching, QA Pipeline)  
* **Kumar Ravichandran:** Backend Engineer (Core RAG Engine, Processing, ChromaDB Storage)  
* **Lalita Kumari:** Frontend Engineer (Streamlit Interface, State Management, Endpoint Integration)  
* **Reddy:** Infrastructure & DevOps Engineer (Repository Init, Environment Configuration, DB & SaaS Setup, Multithreading, Deployment Service)  

---

## 1. Executive Summary & Product Vision

In modern educational settings, students frequently encounter roadblocks outside of classroom hours. When studying late at night (e.g., at 11:00 PM before a major examination), students face a lack of immediate, high-quality, and syllabus-compliant tutoring support. Generic search engines and unconstrained consumer LLMs often provide incorrect, off-syllabus, or overly complex explanations, leading to confusion, memorization of incorrect facts, or complete discouragement.

Simultaneously, instructors lack real-time visibility into the collective doubts and areas of confusion within their student cohorts. Instructors typically discover learning gaps only after reviewing exam results, when it is too late to adjust teaching strategies.

The **Generative AI Tutor & Adaptive Learning Platform** addresses this double-sided challenge by offering:
1. **A 24/7 AI Tutor:** Powered by a Retrieval-Augmented Generation (RAG) pipeline that constrains the AI's knowledge base strictly to the uploaded course materials.
2. **Strict Zero-Hallucination Guardrails:** Enforcing the "Golden Rule" where the AI is prohibited from drawing upon external training data to answer syllabus-specific queries.
3. **Instructor Analytics:** Providing actionable, aggregated insights into student queries and common conceptual struggles.

---

## 2. Technical Architecture & System Overview

The system uses a decoupled client-server architecture. The frontend is built using **Streamlit** for rapid, responsive interface rendering. The backend is powered by **FastAPI** to handle heavy API loads, running asynchronous processing pipelines.

### System Architecture Diagram
```mermaid
graph TD
    %% Ingestion Pipeline
    subgraph Ingestion Layer
        A[Teacher PDF Upload] --> B[FastAPI /upload]
        B --> C[PDF Parser - PyPDF2]
        C --> D[LangChain Recursive Chunker]
        D --> E[Gemini API Embeddings]
        E --> F[(ChromaDB Vector Store)]
    end

    %% RAG Retrieval & Chat Pipeline
    subgraph RAG Retrieval & Generation
        G[Student Question] --> H[FastAPI /chat]
        H --> I[Gemini Query Embedding]
        I --> J[ChromaDB Similarity Search]
        J -->|Top 5 Chunks| K[RAG Context Builder]
        K --> L[Gemini Flash 3 LLM]
        M[Conversation History SQLite/Dict] --> L
        L --> N[Faithfulness Guardrail]
        N -->|Validated Response| O[Frontend Chat UI]
    end
    
    style F fill:#f9f,stroke:#333,stroke-width:2px
    style L fill:#bbf,stroke:#333,stroke-width:2px
```

---

## 3. Data Processing & Ingestion Pipeline (Deep Dive)

The ingestion pipeline is designed to securely process uploaded course documents (PDFs), parse their contents, slice them into semantically coherent chunks, compute high-dimensional vectors, and persist them for similarity searches.

### 3.1 PDF Parser (`pdf_parser.py`)
Extracts raw text from uploaded files using the `PyPDF2.PdfReader` library. The implementation contains robust defensive programming blocks to handle common document failures.
* **Format Validation:** Restricts uploads to files with `.pdf` extensions and enforces a 50MB file size limit.
* **Corrupted Files:** Catches `PdfReadError` exceptions and registers appropriate log warnings.
* **Scanned/Image-Only PDFs:** Identifies documents with zero extracted text and returns a warning flag triggering an OCR notice.
* **Clean-up Routines:** Strips null bytes, duplicate whitespaces, and standardizes line breaks to prevent downstream tokenizer failures.

### 3.2 Chunker (`chunker.py`)
To preserve semantic integrity and prevent loss of critical content at chunk boundaries, the system implements LangChain's `RecursiveCharacterTextSplitter`.
* **Chunk Configuration:** Target chunk size is set to **500 characters** with an overlap of **50 characters**.
* **Deduplication:** A cleaning pass filters out duplicate chunks, chunks containing only numerical tables/headers, and chunks under 50 characters in size.

### 3.3 Embedder (`embedder.py`)
Text chunks are mapped to a 768-dimensional space using the Google Gemini API.
* **Model:** `models/gemini-embedding-001` (producing 768-dim float arrays).
* **API Rate Limiting:** Built-in exponential backoff retries (2s -> 4s -> 8s) handle `ResourceExhausted` (429) errors.
* **Task Optimization:** Configured with `task_type="retrieval_document"` for document ingestion, and `task_type="retrieval_query"` for chat queries.

### 3.4 Vector Store (`vector_store.py`)
Manages persistence and semantic lookup.
* **Client:** ChromaDB `PersistentClient` saving to `./chroma_data`.
* **Metric:** Cosine distance is used to calculate similarity scores.
* **Startup Validation:** Verifies dimension matching (768). If a conflict is detected, it triggers a safe rebuild to prevent database crashes.

---

## 4. Retrieval-Augmented Generation & The RAG Chain

The core conversational flow maps student queries directly to contextual segments within the course corpus.

### 4.1 Retriever (`retriever.py`)
Executes vector queries against ChromaDB.
1. Accepts student question, embedding it with `task_type="retrieval_query"`.
2. Searches ChromaDB for the top 5 most similar chunks.
3. Formats these chunks into a single string, attaching source filenames and chunk indexes as metadata citations.

### 4.2 Generator (`generator.py`)
Interacts with the Gemini LLM.
* **Model:** `gemini-3-flash-preview`.
* **Strict Prompt Constraints:**
```
You are an AI tutor assistant.
Answer ONLY from the context provided.
If the answer is not in the context, say exactly:
"I could not find this in your course material. Please ask your instructor."
NEVER invent facts. Citations are mandatory.
```

### 4.3 Conversation Memory (`memory.py`)
Tracks session logs to resolve follow-up questions (e.g., "explain that concept in more detail").
* **Implementation:** In-memory dictionary mapped to `session_id`.
* **Sizing:** Stores the last 6 conversational turns to keep the LLM context window optimized.
* **Upgrade Path:** Prepared with SQLite hook interfaces for scalable user session persistence.

---

## 5. API Endpoint Specifications

FastAPI exposes REST endpoints documented dynamically via Swagger UI.

### 5.1 Endpoint Directory
* **`GET /health`** - System diagnostics, listing loaded documents and database health.
* **`POST /upload`** - Uploads a PDF file. Initiates the parsing, embedding, and storage pipeline.
* **`GET /stats`** - Returns document statistics, collections, and total stored chunks.
* **`POST /chat`** - Accepts user queries and returns the grounded tutor response.
* **`DELETE /reset`** - Clears all vectors from ChromaDB to re-initialize the corpus.

### 5.2 Sample Request/Response Payloads
#### `POST /chat` Request:
```json
{
  "question": "What is the primary role of photosynthesis?",
  "session_id": "student_session_101"
}
```
#### `POST /chat` Response:
```json
{
  "answer": "Based on the course syllabus (Section 3.1), photosynthesis is the process used by plants to convert solar energy into chemical energy (glucose).",
  "sources": ["biology_101_syllabus.pdf"],
  "chunks_used": 3,
  "timing": {
    "retrieval_seconds": 0.35,
    "generation_seconds": 1.12,
    "total_seconds": 1.47
  },
  "turn_number": 1
}
```

---

## 6. Advanced Educational Features

To support adaptive learning, the platform goes beyond simple Q&A:
1. **Quiz Generation & Evaluation:** Auto-generates MCQ tests from course documents. When a student submits answers, it calculates scores, provides grading scales, and references specific PDF sections for incorrect answers.
2. **Flashcards Maker:** Extracts core terms and processes to construct digital flashcards (Question/Answer format) for quick memorization.
3. **Automated Summary/Study Notes:** Generates structured bullet-point summaries of long PDF chapters, highlighting key takeaways.

---

## 7. Quality Assurance & Test Coverage

To ensure stability across updates, Mehak Anand set up a modular test suite.

### 7.1 Unit Tests (`tests/test_week1_improved.py`)
* Covers configuration loading and directory auto-creation.
* Tests edge cases in PDF parsing (missing files, incorrect extensions, empty pages).
* Verifies semantic chunking quality filters (rejects short inputs/numerical tables).

### 7.2 Integration Tests (`tests/test_week2_gemini.py`)
* Verifies vector dimension matching (768).
* Asserts retriever context formatting and citation generation.
* Audits the generator response validation to enforce the zero-hallucination constraint.

---

## 8. Deployment & Infrastructure Guidelines

Reddy set up the repository templates and deployment configurations.

### 8.1 Dockerization
#### `Dockerfile.backend`
```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN pip install uv && uv sync
COPY . .
CMD ["uv", "run", "uvicorn", "backend.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

### 8.2 Production Orchestration (`docker-compose.yml`)
```yaml
version: '3.8'
services:
  backend:
    build:
      context: .
      dockerfile: Dockerfile.backend
    ports:
      - "8000:8000"
    environment:
      - GOOGLE_API_KEY=${GOOGLE_API_KEY}
      - ENVIRONMENT=production
    volumes:
      - ./chroma_data:/app/chroma_data
  frontend:
    build:
      context: .
      dockerfile: Dockerfile.frontend
    ports:
      - "8501:8501"
    environment:
      - BACKEND_URL=http://backend:8000
```

---

## 9. Metrics & Business Outcomes

The application measures performance against key target thresholds:
* **Answer Faithfulness:** Goal of **100%**. Audited through automated LLM-as-a-judge assessments.
* **Latency:** Enforced to be **under 2.0 seconds** per request.
* **Onboarding Time:** Target of **under 15 minutes** using the `uv` package manager setup.

---

## 10. Future Roadmap

1. **SQL Session Persistence:** Migrate session logs to a central database.
2. **Multi-Class Tenant Isolation:** Support isolated workspaces for different teachers and classes.
3. **Advanced Analytics Dashboard:** Visual maps showing instructors exactly which course topics have the highest student query densities.
