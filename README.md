# EduPulse AI — Student Performance Intelligence

A responsive education analytics dashboard built with **React**, **Vite**, **Recharts**, **PapaParse**, **Lucide React**, and a server-side **Google GenAI (`@google/genai`)** endpoint for cohort insights.

## Features

- **Performance Overview & Cohort KPIs**: Total Students, Average Marks, Average Attendance, and Pass Percentage with configurable evaluation thresholds.
- **Interactive Visualizations**: Subject-wise performance bar chart, monthly/semester trend line chart, and risk distribution donut chart.
- **CSV Student Data Upload**: Client-side `.csv` parsing and validation with PapaParse, sample CSV template download, and automatic recalculation across all KPIs, charts, and exports.
- **Transparent Rule-Based Risk Scoring**:
  - Formula: `riskScore = 0.6 * (100 - averageMarks) + 0.4 * (100 - attendance)`
  - Categories: `0–34` **Low**, `35–59` **Medium**, `60–100` **High**
  - Deterministic heuristic used as the single source of truth across tables, KPIs, and charts.
- **Server-Side Gemini AI Insights (`/api/insights`)**:
  - Uses the official `@google/genai` SDK (`gemini-3.5-flash-lite` by default).
  - Sends **only anonymized aggregate statistics** (cohort averages, risk counts, department/subject/trend summaries)—never student names, IDs, or individual records.
  - Gemini does not calculate or overwrite rule-based risk scores.

---

## Local Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Server-Side Environment Variables

Copy `.env.example` to `.env` (or `.env.local`) in the project root and add your Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey):

```env
GEMINI_API_KEY=your_actual_gemini_api_key
# Optional: override model (defaults to gemini-3.5-flash-lite)
# GEMINI_MODEL=gemini-3.5-flash-lite
```

**Security Notes:**
- Keep the variable named `GEMINI_API_KEY` (never prefix it with `VITE_`).
- `.env` and `.env*.local` are ignored by `.gitignore` so secrets are never committed to Git.
- In local development (`npm run dev`), Vite mounts `/api/insights` as a Node middleware in `vite.config.js`, keeping `GEMINI_API_KEY` strictly on the server side.

### 3. Run Locally

```bash
npm run dev
```

### 4. Run Tests, Lint, and Production Build

```bash
npm test
npm run lint
npm run build
```

---

## Deployment Configuration

The `/api/insights` endpoint is implemented as a standard serverless function in `api/insights.js` compatible with **Vercel Serverless Functions** (and Node HTTP handlers).

### Deploying to Vercel

1. Push the repository to GitHub/GitLab/Bitbucket (ensure `.env` is not committed).
2. Import the project in Vercel:
   - **Framework Preset**: Vite
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Serverless Function**: Vercel automatically deploys `api/insights.js` at `/api/insights`.
3. In **Project Settings → Environment Variables**, add:
   - `GEMINI_API_KEY` = your Gemini API key (Production, Preview, Development).
   - `UPSTASH_REDIS_REST_URL` = your Upstash Redis REST URL (required in production for 5 req/IP/min rate limiting; fails closed with HTTP 503 if omitted).
   - `UPSTASH_REDIS_REST_TOKEN` = your Upstash Redis REST token.
   - *(Optional)* `GEMINI_MODEL` = `gemini-3.5-flash-lite`.
4. Redeploy so the serverless function picks up `process.env.GEMINI_API_KEY` and Upstash Redis credentials.
