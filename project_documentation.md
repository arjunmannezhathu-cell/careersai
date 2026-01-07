# Career AI: Technical Documentation Report

## Overview
Career AI is a premium, AI-powered career companion designed to streamline the job search process. Unlike traditional platforms, Career AI learns about the user through a conversational voice-enabled interview, builds a structured professional profile, searches for real-time job openings matching that profile, and generates customized, high-converting cover letters.

---

## 1. System Architecture & UML Diagram

The project follows a modern full-stack architecture using **Next.js 15** with the **App Router**, where the frontend and backend are tightly integrated.

### UML Sequence & Component Flow
```mermaid
graph TD
    subgraph Frontend [Client Side - React/Next.js]
        LP[Landing Page] --> SI[Signup]
        LP --> LI[Login]
        SI --> INT[Voice Interview Page]
        LI --> DASH[Dashboard]
        INT --> DASH
        DASH --> PROF[Profile Management]
        INT -- "useAudioRecorder Hook" --> AUD[Audio/Voice Handling]
    end

    subgraph API_Routes [Server Side - Next.js API]
        R_AUTH["/api/auth/* (Login/Signup/Logout)"]
        R_INT["/api/interview (Flow Control)"]
        R_JOBS["/api/jobs/* (Search/Bookmark/CoverLetter)"]
        R_TRANS["/api/transcribe (Whisper Integration)"]
        R_PROF["/api/profile (User Data)"]
    end

    subgraph Backend_Lib [Core Logic & Utilities]
        DB["db.ts (SQLite/better-sqlite3)"]
        AUTH_L["auth.ts (JWT/JOSE/Bcrypt)"]
        AI_L["ai-service.ts (Groq/Perplexity)"]
    end

    subgraph External_Services [AI & Data]
        GROQ[Groq: Llama 3.3 / Whisper V3]
        PERP[Perplexity: Sonar Job Search]
    end

    Frontend --> API_Routes
    API_Routes --> Backend_Lib
    AI_L --> External_Services
    Backend_Lib --> DB
```

---

## 2. Backend Documentation

### Technology Stack
- **Framework**: Next.js 15 (App Router - Node.js Runtime)
- **Database**: SQLite (via `better-sqlite3`)
- **Authentication**: JWT-based session management using `jose` and `cookies`.
- **AI Integration**:
    - **Groq SDK**: Powers the Career Assistant (Llama 3.3-70b) and Audio Transcription (Whisper-large-v3-turbo).
    - **Perplexity API**: Powers grounded job searches across real-time career pages.
- **Security**: Password hashing with `bcryptjs`.

### Core Modules (`/lib`)
| File | Responsibility |
| :--- | :--- |
| [`db.ts`](file:///Users/arjun/Arjun%20files/dev/anti-g/career-ai/lib/db.ts) | Initializes SQLite database and defines schemas (`users`, `profiles`, `jobs`). |
| [`auth.ts`](file:///Users/arjun/Arjun%20files/dev/anti-g/career-ai/lib/auth.ts) | Handles JWT creation, verification, password hashing, and session management via cookies. |
| [`ai-service.ts`](file:///Users/arjun/Arjun%20files/dev/anti-g/career-ai/lib/ai-service.ts) | Encapsulates calls to Groq (chat/transcription) and Perplexity (job search). |

### API Endpoints (`/app/api`)
1. **Authentication**: `/api/auth/login`, `/api/auth/signup`, `/api/auth/logout`.
2. **Interview Flow**:
    - `GET /api/interview`: Determines the next question to ask based on history stored in `profiles.raw_interview_data`.
    - `POST /api/interview`: Saves answers and handles the transition to `INTERVIEW_COMPLETE` when the AI provides a final JSON summary.
3. **Job Management**:
    - `GET /api/jobs/search`: Prompts Perplexity with the user's full profile to find matching jobs. Results are cached in the SQLite `jobs` table.
    - `POST /api/jobs/bookmark`: Toggles "saved" status for specific job entries.
    - `POST /api/jobs/cover-letter`: Generates a professional cover letter for a specific job using the user's profile and the job description.
4. **Transcription**: `/api/transcribe` - Accepts audio blobs and returns text using Whisper.

---

## 3. Frontend Documentation

### Technology Stack
- **Framework**: React 19 (Client & Server Components).
- **Styling**: Vanilla CSS with a focus on Glassmorphism and premium aesthetics.
- **Interactions**: CSS Animations (Fade-in, Smooth Transitions).
- **Features**: Web Media Devices API for audio recording.

### Page Hierarchy (`/app`)
- **`/`**: Landing page with an overview of the value proposition.
- **`/login` / `/signup`**: Minimalist auth forms.
- **`/interview`**: The core experience. Features a progress bar, feedback display, and a dual-input (type/mic) interface.
- **`/dashboard`**: Display central for job matches. Includes filtering (All/Saved), detailed modals, and cover letter generation.
- **`/profile`**: Visual overview of the AI-generated career profile.

### Key Hooks & Components
- [`useAudioRecorder.ts`](file:///Users/arjun/Arjun%20files/dev/anti-g/career-ai/hooks/useAudioRecorder.ts): Custom hook managing `MediaRecorder` state, blob generation, and permissions.
- **`Navbar.tsx`**: Dynamic navigation handling session states (login/logout).

---

## 4. How It Works: The "Career Path"

1. **Onboarding**: User creates an account, initializing an empty profile.
2. **Discovery (The Interview)**: 
    - The AI asks ~10-15 personalized questions.
    - User can speak their answers; the frontend transcribes them via the `/api/transcribe` endpoint.
    - Every answer is stored in a JSON-blob in the DB.
3. **Profiling**: Once sufficient info is gathered, the AI extracts structured data (skills, experience level, etc.) to update the `profiles` table.
4. **Matching**: 
    - The user triggers a "Refresh Matches" on the dashboard.
    - The backend constructs a complex prompt for Perplexity, emphasizing "Official Company Career Pages" to ensure high-quality, real-world leads.
5. **Application**: For any job, the user can generate a "Premium Cover Letter". The AI bridges the gap between the specific job description and the user's unique profile data.

---

## 5. Development Philosophy
Career AI was built with a "User-First" and "AI-Native" philosophy:
- **No Placeholders**: AI generates real content, never lorem ipsum.
- **Voice-Enabled**: Recognizing that professional stories are easier to tell than type.
- **Grounded Search**: Avoiding "hallucinated" jobs by using search-enabled LLMs.
- **Premium UI**: Using high-contrast dark modes and subtle animations to feel state-of-the-art.
