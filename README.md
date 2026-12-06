# MediConnect — Healthcare Professional Network, Healthcare AI & Emergency Hub

MediConnect is a responsive full-stack healthcare web application connecting **doctors, nurses, medical students, hospitals, and emergency users** through verified clinical networking, **Healthcare — AI Medical Assistant** (with full text & voice interaction), medical education resources, and 24×7 emergency hospital discovery.

## Tech Stack

- **Frontend:** React.js (Vite) + Tailwind CSS v4
- **Routing:** React Router v7
- **Icons:** Lucide React
- **Maps:** Leaflet + OpenStreetMap
- **AI Backend:** Configurable serverless endpoint (`/api/healthcare-chat`) supporting **Google Gemini**, **OpenAI**, and **Anthropic**, grounded in MediConnect's approved `education-data/` knowledge base
- **Voice Features:** Browser Web Speech API (Speech-to-Text), MediaRecorder + Web Audio API (Voice Notes + real-time waveform), and Web Speech Synthesis API (Text-to-Speech with Pause/Resume/Stop, speed, voice picker, and live word highlighting) in **English, Hindi, and Kannada**
- **Database & Storage:** Supabase (Authentication, PostgreSQL with Row Level Security, Storage bucket)

## Pages Included

1. **Landing Page (`/`)** — MediConnect branding, navigation, hero showcase, Healthcare AI highlight, stakeholder overview, features, how it works, and footer.
2. **Healthcare AI (`/healthcare-ai`)** — Full-featured AI medical learning assistant accessible to all users, with welcome screen, 8 suggested medical questions, conversation history, copy/clear/new chat controls, approved `education-data/` source citations, strict medical safety guardrails, and full voice chat + voice notes in English, Hindi, and Kannada.
3. **Authentication (`/login`, `/register`)** — Registration with role selection (`Doctor`, `Nurse`, `Medical Student`, `Hospital`), login, validation, and transparent verification status (`Pending` by default).
4. **Dashboard (`/dashboard`)** — Responsive sidebar, top navigation with search & notifications, prominent Healthcare AI card, user profile overview, medical social feed, trending topics, and Emergency 112 card.
5. **Community (`/community`)** — Create posts with text, images, or PDF attachments; like/hype posts; comment; follow peers; filter by medical specialty; **Hype Spotlight** pinning the most liked post at the top with full author details.
6. **Medical Resources (`/resources`)** — Educational documents, research papers, and medical presentations with search, category/specialty filters, preview modal, and bookmarks.
7. **Emergency Assistance (`/emergency`)** — Always open without login. Prominent India **112** hotline banner, hospital search, contact numbers, interactive Leaflet + OpenStreetMap map, directions, and a consent-based blood donor directory.
8. **Profile (`/profile`)** — Manage professional info, qualifications, specialization, institution, and submit credentials for clinical review.

## Approved Knowledge Base (`education-data/`)

Healthcare AI retrieves educational reference content exclusively from editorially approved modules inside `education-data/subjects/` (Endocrinology, Infectious Diseases & Pharmacology, Anatomy & Physiology, Pulmonology, Laboratory Diagnostics, First Aid & Preventive Care, and Medical Terminology). Unverified user uploads are never treated as authoritative medical guidance. Source titles are displayed whenever knowledge-base content is used.

## Configuring the AI API Key & Running Locally

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables (Server-Side AI Key)
Copy `.env.example` to `.env`:
```env
# Optional Supabase public keys (frontend)
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=

# Server-side AI API key (NEVER prefix with VITE_)
AI_PROVIDER=gemini
GEMINI_API_KEY=your-secret-gemini-api-key

# Or switch providers anytime:
# AI_PROVIDER=openai
# OPENAI_API_KEY=your-secret-openai-api-key
#
# AI_PROVIDER=anthropic
# ANTHROPIC_API_KEY=your-secret-anthropic-api-key
```
- **Local Development:** `vite.config.js` loads server-side `.env` variables inside the local `/api/healthcare-chat` dev middleware without exposing them to the browser.
- **Vercel Production:** Add `AI_PROVIDER` and `GEMINI_API_KEY` (or `OPENAI_API_KEY` / `ANTHROPIC_API_KEY`) under **Vercel Project Settings → Environment Variables**.
- **Demo Mode:** If no AI API key is configured, Healthcare AI clearly shows **Demo Mode (Knowledge Base)** and serves verified educational reference content directly from `education-data/` rather than faking AI responses.

### 3. Start Locally
```bash
npm run dev
```

### 4. Production Build
```bash
npm run build
```
