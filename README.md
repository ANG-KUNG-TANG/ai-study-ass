<div align="center">

<img
    src="./docs/screenshots/ai_study_assistant_logo_v2.svg"
    alt="AI Study Assistant Logo"
    width="180"
  />

  <h1>AI Study Assistant</h1>

  <p>
    An AI-powered learning platform that transforms
    study documents into structured, interactive learning experiences.
  </p>

  <p>
    <a href="https://ai-study-ass.vercel.app">Live Application</a>
    ·
    <a href="https://t.me/aistudyassbot">Telegram Bot</a>
    ·
    <a href="https://github.com/ANG-KUNG-TANG/ai-study-ass">GitHub Repository</a>
  </p>

</div>

---

[Quick start](#quick-start) · [Application preview](#application-preview) · [Architecture](#how-the-system-works) · [Configuration](#environment-variables) · [Tests](#testing-and-quality-checks) · [Deployment](#production-deployment)

## Why I built this

Students often receive learning materials as PDFs, lecture notes, technical documents, and presentations. Although these materials contain valuable information, converting them into effective study resources requires considerable manual effort.

Students must read lengthy documents, identify important concepts, write summaries, create flashcards, prepare practice questions, and determine which topics they still need to understand.

I built AI Study Assistant to reduce this manual work and make learning materials more useful for active study.

The platform does more than send an uploaded document to an AI model for a summary. It uses a multi-stage processing pipeline to extract, structure, analyse, and reason about learning content before generating study resources.

## What it does

Students can follow this workflow from a browser or through the connected bot.

1. **Upload** course documents and study materials.
2. **Process** PDFs in a background worker and extract DOCX text during upload.
3. **Structure** the extracted learning content.
4. **Generate** summaries, concepts, flashcards, quizzes, and explanations.
5. **Explore** concepts and their relationships through knowledge visualisations.
6. **Interact** with study content through the web application and Telegram.

```mermaid
flowchart TD
    A[Study Material] --> B[Document Upload]
    B --> C[Document Processing]
    C --> D[Text Extraction]
    D --> E[Content Structuring]
    E --> F[Study Generation]
    E --> G[Intelligence Engine]
    F --> H[Summaries / Flashcards / Quizzes]
    G --> I[Concepts / Knowledge Graph / Reasoning]
    H --> J[Learning Experience]
    I --> J
    J --> K[Web Application]
    J --> L[Telegram]
```

## Core features

### Learning workspace

- **Document upload** — use course documents and study materials as the foundation for learning.
- **AI-generated summaries** — review condensed, structured learning content.
- **Key concepts** — identify important ideas from processed material.
- **Flashcards** — practise recall using question-and-answer cards.
- **Quizzes** — practise with evidence-checked questions and track your latest scores on the dashboard.
- **Explanations and AI chat** — ask questions and explore learning content.
- **Learning visualisations** — inspect concept maps, knowledge trees, and learning paths.
- **Feedback** — provide feedback about the learning experience.

### Knowledge-based learning

The intelligence layer represents concepts and their relationships instead of treating all learning content as unstructured text.

For example, a Computer Networks document can be organised into a structure such as:

```text
Computer Networks
│
├── IP Address
│   └── Subnet
│
├── Router
│   └── Routing
│
├── Switch
│
└── Transport Layer
    ├── TCP
    └── UDP
```

The project combines concept extraction, ontology, knowledge graphs, and Prolog-based symbolic reasoning. The intelligence engine is an active area of development.

### Asynchronous processing

- Redis and BullMQ provide the job-processing layer.
- Dedicated workers handle PDF ingestion and study generation.
- Background jobs separate long-running workloads from normal web requests.
- Queue-based processing supports job lifecycle management, retries, and failure isolation.

### Administration and observability

The project includes administrative visibility into AI usage and application operations, including:

- Per-student and provider/model usage.
- Request latency and token usage.
- Failed requests and quota events.
- Worker, Redis, MongoDB, and Telegram health.
- Application uptime and memory usage.
- Audit activity and security events.
- Document-processing jobs.

### Security

Security is considered across the application, HTTP, and container layers.

- Authentication and authorization.
- Input validation and rate limiting.
- Audit logging and secure session handling.
- Environment-based secret management.
- HTTP security headers.
- Container hardening, including non-root execution and resource restrictions where configured.

---

## Application preview

### Student dashboard

<p align="center">
  <img src="./docs/screenshots/dashboard.png" alt="AI Study Assistant student dashboard" width="900" />
</p>

The main learning workspace for accessing study materials and generated resources.

### Document upload

<p align="center">
  <img src="./docs/screenshots/upload.png" alt="Document upload screen" width="900" />
</p>

Upload learning materials to begin the document-processing workflow.

### Generated study resources

<img src="./docs/screenshots/summary-note.png" alt="Generated study notes" width="900" />

| Key concepts                                                                        | Flashcards                                                                    |
| ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| <img src="./docs/screenshots/concepts.png" alt="Extracted concepts" width="100%" /> | <img src="./docs/screenshots/flashcards.png" alt="Flashcards" width="100%" /> |

### Quiz

<p align="center">
  <img src="./docs/screenshots/quiz.png" alt="Generated quiz" width="900" />
</p>

### Knowledge and intelligence views

| Concept map                                                                     | Knowledge tree                                                                        |
| ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| <img src="./docs/screenshots/concept-map.png" alt="Concept map" width="100%" /> | <img src="./docs/screenshots/knowledge-tree.png" alt="Knowledge tree" width="100%" /> |

<p align="center">
  <img src="./docs/screenshots/learning-path.png" alt="Learning path" width="900" />
</p>

<p align="center">
  <img src="./docs/screenshots/evidence.png" alt="Evidence view" width="900" />
</p>

### Learning interaction

| AI chat                                                              | Feedback                                                                          |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| <img src="./docs/screenshots/chat.png" alt="AI chat" width="100%" /> | <img src="./docs/screenshots/feedback.png" alt="Student feedback" width="100%" /> |

### Administration

<p align="center">
  <img src="./docs/screenshots/ai-usage.png" alt="AI usage dashboard" width="900" />
</p>

---

## How the system works

The application separates document ingestion, AI study generation, and the student-facing learning experience.

### Document processing pipeline

```mermaid
flowchart TD
    A[Student Uploads PDF] --> B[Next.js API]
    B --> C[PDF Queue]
    C --> D[PDF Worker]
    D --> E[Text Extraction]
    E --> F{Extraction Quality}
    F -->|Acceptable| G[Store Extracted Content]
    F -->|Needs improvement| H[OCR Processing]
    H --> G
    G --> I[Study Generation Queue]
    I --> J[AI Worker]
    J --> K[Generate Study Materials]
    K --> L[(MongoDB)]
    L --> M[Student Dashboard]
    L --> N[Telegram Response / Notification]
```

### AI study generation

After upload, the worker prepares the document and attempts a summary. Students request quizzes and flashcards when they need them.

```mermaid
flowchart TD
    A[Study Generation Job] --> B[Load Processed Content]
    B --> C[Prepare AI Context]
    C --> D[Generate Learning Resources]
    D --> E[Summary]
    D --> F[Quiz]
    D --> G[Flashcards]
    D --> H[Concepts]
    E --> I[Store Results]
    F --> I
    G --> I
    H --> I
    I --> J[Notify / Display]
```

### Intelligence engine

```mermaid
flowchart LR
    A[Learning Material] --> B[Parsing]
    B --> C[NLP Processing]
    C --> D[Concept Extraction]
    D --> E[Ontology]
    E --> F[Knowledge Graph]
    F --> G[Prolog Reasoning]
    G --> H[Knowledge Gap Detection]
    H --> I[Evidence-Grounded Learning Support]
```

The goal is to combine natural-language generation with structured knowledge and explicit reasoning.

### System architecture

```mermaid
flowchart TD
    Student[Student] --> Web[Next.js Application]
    Student --> Telegram[Telegram Bot]
    Web --> Storage[(Shared disk or private bucket)]
    Storage --> PDF
    Web --> Mongo[(MongoDB)]
    Web --> Redis[(Redis)]
    Telegram --> Webhook[Telegram Webhook]
    Webhook --> Services[Application Services]
    Services --> Mongo
    Services --> Redis
    Redis --> PDF[PDF Worker]
    Redis --> AI[AI Generation Worker]
    PDF --> Mongo
    AI --> Mongo
    AI --> Provider[AI Provider]
```

### Background workers and queues

Long-running workloads are separated from the web process.

```mermaid
flowchart TB
    App[Next.js Application] --> PDFQueue[(Redis / PDF Queue)]
    App --> StudyQueue[(Redis / Study Queue)]
    PDFQueue --> PDFWorker[PDF Worker]
    StudyQueue --> AIWorker[AI Generation Worker]
    PDFWorker --> Mongo[(MongoDB)]
    AIWorker --> Mongo
    AIWorker --> AIProvider[AI Provider]
```

This architecture supports non-blocking web requests, background processing, retryable jobs, failure isolation, worker monitoring, and independent workload management.

### Telegram integration

```mermaid
flowchart TD
    A[Telegram User] --> B[Telegram Bot]
    B --> C[Webhook]
    C --> D[Next.js API]
    D --> E[Application Services]
    E --> F[Study System]
    F --> G[Telegram Response / Notification]
```

---

## Technology stack

| Category            | Technologies                               |
| ------------------- | ------------------------------------------ |
| Frontend            | Next.js, React, TypeScript, Tailwind CSS   |
| Backend             | Next.js API Routes, Node.js                |
| Database            | MongoDB, Mongoose                          |
| Queues              | Redis, BullMQ, IORedis                     |
| AI                  | Gemini and OpenAI                          |
| Document processing | PDF Parse, Mammoth, Tesseract OCR          |
| Symbolic reasoning  | Tau-Prolog                                 |
| Visualisation       | XYFlow (`@xyflow/react`)                   |
| Authentication      | JWT (`jsonwebtoken`, `jose`), Google OAuth |
| Validation          | Zod                                        |
| Email               | Resend                                     |
| Infrastructure      | Docker, Docker Compose                     |
| Deployment          | Vercel                                     |
| Messaging           | Telegram Bot API                           |

## Project structure

| Path                                           | Responsibility                                               |
| ---------------------------------------------- | ------------------------------------------------------------ |
| `src/app`                                      | Next.js pages and HTTP routes                                |
| `src/components`, `src/hooks`, `src/services`  | UI, state, browser API clients                               |
| `src/server/controller`, `src/server/services` | Request handling and business logic                          |
| `src/server/models`, `src/server/repositories` | MongoDB schemas and queries                                  |
| `src/server/intelligence`                      | Evidence extraction, knowledge graphs and symbolic reasoning |
| `src/server/queues`, `src/server/workers`      | BullMQ jobs, PDF ingestion and study generation              |
| `e2e`                                          | Isolated browser and integration tests                       |

## Quick start

Use Docker Compose v2 and Node.js 22.16+ or 24. Clone the project and choose **one** workflow. The setup script creates two independent JWT secrets and preserves any existing settings.

```bash
git clone https://github.com/ANG-KUNG-TANG/ai-study-ass.git
cd ai-study-ass
```

### Full stack in Docker

```bash
node scripts/setup-env.mjs docker
docker compose up -d --build --wait
docker compose ps
curl -fsS http://localhost:3000/api/health/ready
```

Open [localhost:3000](http://localhost:3000). Compose starts the web app, both workers, MongoDB and Redis. Edit `.env.docker` and run `docker compose up -d --wait` to apply runtime settings. Inspect failures with `docker compose logs --tail=100 app worker pdf-worker`. Stop with `docker compose down` to retain data.

### Hot reload on the host

This workflow runs only MongoDB and Redis in Docker. It has separate development volumes. Install Tesseract with English language data on the host for scanned PDFs.

```bash
npm ci
node scripts/setup-env.mjs
docker compose -f compose.dev.yaml up -d --wait
npm run dev
```

Run `npm run worker` and `npm run worker:pdf` in two additional terminals from the repository root. Both read `.env.local`. After changing configuration, restart all three processes. Stop host processes with Ctrl+C and then run `docker compose -f compose.dev.yaml down`.

### First sign-in

New email accounts need verification. To receive links, enable Resend and set an approved sender before registering. For offline verification of the student experience, the browser tests create their own verified test user in a separate test database.

For a new administrator, set `ADMIN_EMAIL`, `ADMIN_PASSWORD` and optionally `ADMIN_NAME` in the shell using a secret manager. Run `node --env-file=.env.local --import tsx scripts/seedAdmin.ts` against the intended host-accessible database. The script never changes an existing account or prints the password. Rotate the password of any account created with the old example credentials.

## Environment variables

Use [the host template](./.env.example) for `.env.local` and [the container template](./docker.env.example) for `.env.docker`. Keep real values out of source control.

| Setting                                                                  | How to configure it                                                                                                                                                                                         |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `MONGODB_URI`, `REDIS_URL`                                               | URLs reachable from the web and both workers. Bundled services use Docker names inside containers and loopback for the host workflow. BullMQ needs a Redis connection over TCP.                             |
| `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`                                | Two distinct random strings of at least 32 characters each. Keep them stable across replicas and restarts.                                                                                                  |
| `APP_URL`, `APP_PUBLIC_URL`                                              | Use the public HTTPS origin in production.                                                                                                                                                                  |
| `AI_PROVIDER`                                                            | Choose `gemini` with `GEMINI_API_KEY` or `openai` with `OPENAI_API_KEY`. Without a provider, symbolic generation can still produce materials from supported evidence. AI-only features require a valid key. |
| `EMAIL_ENABLED`, `RESEND_API_KEY`, `EMAIL_FROM`                          | Set the flag to `true` and configure both credentials and sender for verification and password recovery.                                                                                                    |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REDIRECT_URI`        | Set all three for Google login or leave all three blank.                                                                                                                                                    |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET` | Configure these only when using the Telegram webhook.                                                                                                                                                       |
| `UPLOAD_STORAGE`                                                         | Use `local` with a shared filesystem or `s3` for separate hosts. See [production deployment](#production-deployment).                                                                                       |

## Available scripts

| Command                 | Description                                   |
| ----------------------- | --------------------------------------------- |
| `npm run dev`           | Start the Next.js development server          |
| `npm run build`         | Create a production build                     |
| `npm start`             | Run the production build                      |
| `npm run lint`          | Run ESLint                                    |
| `npm run typecheck`     | Run TypeScript type checking                  |
| `npm test`              | Run the Jest test suite                       |
| `npm run test:watch`    | Run Jest in watch mode                        |
| `npm run test:coverage` | Generate a coverage report                    |
| `npm run format`        | Format the codebase with Prettier             |
| `npm run format:check`  | Check formatting                              |
| `npm run check`         | Run all local checks and the production build |
| `npm run test:e2e`      | Run the browser and worker suite              |
| `npm run test:smoke`    | Check ontology and evidence extraction        |
| `npm run worker`        | Start the AI study-generation worker          |
| `npm run worker:pdf`    | Start the PDF ingestion worker                |
| `npm run docker:build`  | Build the Docker image                        |
| `npm run docker:up`     | Start the Docker Compose stack                |
| `npm run docker:down`   | Stop the Docker Compose stack                 |
| `npm run docker:logs`   | Follow application container logs             |
| `npm run docker:prod`   | Start the production Compose stack            |

## Testing and quality checks

Run from a clean checkout with the host environment configured. Jest uses `.env.test`. The production build reads `.env.local`.

```bash
npm ci
node scripts/setup-env.mjs
npm audit
npm run check
```

The check includes TypeScript, ESLint, Prettier, Jest, both intelligence smoke tests and a production build. The development dependency overrides address advisories in the Jest dependency tree. Recheck them when upgrading Jest.

### Browser and worker integration

Use a non-Vercel standalone build from `npm run check`. These tests use disposable MongoDB and Redis instances on loopback ports 27037 and 6391 and start their own app on port 3198. Keep these ports free for the test stack.

```bash
npx playwright install chromium --only-shell
docker compose -f compose.e2e.yaml up -d --wait
npm run test:e2e
docker compose -f compose.e2e.yaml down -v
```

The suite signs in through Chromium, submits answers, checks the dashboard after navigation, verifies ownership and repeat submissions, and uploads a generated PDF through both workers. It uses no live provider credentials.

### Learning statistics

`POST /api/quiz/{id}/submit` accepts an `answers` object keyed by question ID. The server scores every answer against the owned quiz using trimmed case-insensitive text. Each submission replaces the previous score on that quiz. Practice quizzes expose answers for review and are unsuitable for graded exams.

`GET /api/user/learning-stats` returns current notes, completed quizzes, the rounded mean of each completed quiz’s latest percentage, and distinct flashcards reviewed at least once. Deleting or regenerating resources removes their contribution. Previously unsaved attempts cannot be reconstructed. The dashboard shows a dash when no score exists.

## Production deployment

### Shared-host Docker

Use `docker compose -f compose.prod.yaml up -d --build --wait` with `.env.docker` configured for external MongoDB and Redis. The production file starts only the app and the two workers. Put an HTTPS reverse proxy in front of port 3000. The web and PDF worker share the named upload volume.

### Separate hosts or Vercel

Deploy the web build and run both workers as long-lived Node processes on a worker host. Use the Dockerfile’s `worker` target for Tesseract and native PDF bindings. Point all processes to the same MongoDB and Redis, and configure private object storage on both the web app and PDF worker.

| Variable         | Amazon S3           | S3-compatible service such as R2                      |
| ---------------- | ------------------- | ----------------------------------------------------- |
| `UPLOAD_STORAGE` | `s3`                | `s3`                                                  |
| `S3_BUCKET`      | Private bucket name | Private bucket name                                   |
| `S3_REGION`      | Bucket region       | Provider region, e.g. `auto` for R2                   |
| `S3_ENDPOINT`    | Leave blank         | Provider’s HTTPS API endpoint without the bucket path |

Use an AWS workload role or server-only `AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`. Include `AWS_SESSION_TOKEN` for temporary credentials. Scope read, write and delete permissions to the `uploads/` prefix. Set a lifecycle policy for abandoned temporary objects that allows enough time for queued jobs to finish.

The app passes only the file key to Redis. The PDF worker reads the private object, saves extracted content in MongoDB and removes the temporary file after success or terminal failure. Drain pending uploads before switching storage backends. A local path works only if both processes share it. Check the web host’s request size limit before allowing larger uploads.

### Release verification

1. Confirm `GET /api/health` returns 200 for web process liveness.
2. Monitor `GET /api/health/ready`. It returns 200 when MongoDB, Redis, both queues and both worker heartbeats are healthy. A missing dependency or timeout returns 503. Check worker logs and the admin health dashboard if it stays unhealthy.
3. Upload a non-sensitive PDF and verify extraction, summary quality, temporary-file deletion, quiz submission and dashboard totals. Readiness alone cannot verify bucket permissions or provider keys.
4. Test email delivery, Google login and Telegram only when configured. Keep the previous build and its configuration for rollback. Avoid removing persistent volumes during rollback.

## Architecture decisions

### Why background workers?

Document processing and AI generation can take significantly longer than normal API operations. Moving these tasks into queues and workers allows the API to respond quickly while processing continues asynchronously.

### Why Redis and BullMQ?

Redis provides the queue infrastructure, while BullMQ provides job management features such as retries, worker processing, and job states.

### Why MongoDB?

The application works with flexible learning content, generated resources, usage telemetry, and other document-oriented data. MongoDB provides a practical fit for these evolving structures.

### Why combine AI and symbolic reasoning?

AI models are useful for natural-language generation, summarisation, and explanations. Structured knowledge and symbolic reasoning provide explicit relationships and deterministic rule-based inference.

The project therefore explores the combination of:

```text
AI Generation
     +
Structured Knowledge
     +
Knowledge Graph
     +
Ontology
     +
Symbolic Reasoning
```

## Engineering challenges

### Long-running operations

AI generation and document processing cannot always be treated as ordinary request-response operations.

**Approach:** asynchronous queues and dedicated workers.

### PDF processing

Documents can contain different layouts, encodings, and scanned pages.

**Approach:** extraction quality checks and OCR support.

### Worker failures

Background jobs can fail independently of the web application.

**Approach:** queue-based job states, retries, and worker health monitoring.

### AI observability

AI applications require operational metrics beyond traditional CRUD monitoring.

**Approach:** track provider, model, feature, latency, token usage, failures, and usage limits.

### Secure processing

Uploaded documents should not automatically receive unrestricted access to the host environment.

**Approach:** container isolation and hardening controls, including non-root execution, dropped capabilities, resource limits, and restricted filesystems where configured.

---

## Roadmap

Potential future improvements include:

### Personalised learning

- Adaptive quiz difficulty.
- Personalised recommendations.
- Concept review priorities.
- Learning progress analysis.

### Spaced repetition

Introduce scheduling for flashcard and concept review.

### Multi-document knowledge bases

Allow multiple documents to contribute to a single course-level knowledge base.

### Advanced knowledge graphs

Improve concept extraction, relationship detection, prerequisite detection, and knowledge graph visualisation.

### Learning analytics

Expand concept mastery, quiz performance, review frequency, weak-concept detection, learning progress, and study-time trends.

---

## Project status

AI Study Assistant is an active academic and portfolio project focused on combining:

**Full-stack development + AI engineering + asynchronous systems + document processing + knowledge representation + DevOps + security.**

The project currently includes the Next.js application, TypeScript, MongoDB, Redis, BullMQ, background workers, PDF ingestion, AI study generation, Telegram integration, AI usage observability, worker health monitoring, administrative controls, audit logging, Docker-based development, and a knowledge-representation foundation.

Further intelligence-engine improvements and advanced learning personalisation remain under development.

## Author

**Ang Kung Tang**  
Computer Science / Digital Technology Innovation Student

- GitHub: [ANG-KUNG-TANG](https://github.com/ANG-KUNG-TANG)
- Project: [ai-study-ass](https://github.com/ANG-KUNG-TANG/ai-study-ass)
- Live application: [ai-study-ass.vercel.app](https://ai-study-ass.vercel.app)
- Telegram: [@aistudyassbot](https://t.me/aistudyassbot)

## License

This personal academic project has no license file. Contact the author for permission to reuse it.
