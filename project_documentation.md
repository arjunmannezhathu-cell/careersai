# Career AI: Technical Documentation Report

## Overview
Career AI is a premium, AI-powered career companion designed to streamline the job search process. It uses a conversational voice-enabled interview to build a professional profile, searches for real-time job openings, and generates customized cover letters.

---

## 1. Detailed System Architecture (UML)

The following diagram illustrates the detailed relationships between the frontend components, API routes, internal libraries, and external AI models.

```mermaid
graph TD
    %% Frontend Components
    subgraph Frontend [App / Frontend]
        P_LAND["app/page.tsx (Landing)"]
        P_INT["app/interview/page.tsx (Interview)"]
        P_DASH["app/dashboard/page.tsx (Dashboard)"]
        H_AUD["hooks/useAudioRecorder.ts"]
        C_NAV["components/Navbar.tsx"]
    end

    %% API Routes
    subgraph API_Routes [App / API Layer]
        A_LOGIN["api/auth/login"]
        A_SIGNUP["api/auth/signup"]
        A_LOGOUT["api/auth/logout"]
        A_INT["api/interview"]
        A_JOBS_SEARCH["api/jobs/search"]
        A_JOBS_BOOK["api/jobs/bookmark"]
        A_JOBS_CL["api/jobs/cover-letter"]
        A_TRANS["api/transcribe"]
        A_PROF["api/profile"]
    end

    %% Backend Libraries
    subgraph Libs [Library / Core Logic]
        L_DB["lib/db.ts (SQLite)"]
        L_AUTH["lib/auth.ts (JWT/Auth)"]
        L_AI["lib/ai-service.ts (AI Wrapper)"]
    end

    %% External Systems
    subgraph External [AI Models & External APIs]
        M_LLAMA["Meta Llama 3.3 (Logic/Chat)"]
        M_WHISPER["OpenAI Whisper (Speech-to-Text)"]
        M_PERP["Perplexity AI (Web Search)"]
    end

    %% Relations - Frontend to API
    P_INT -- "POST audio/m4a" --> A_TRANS
    P_INT -- "GET/POST history" --> A_INT
    P_DASH -- "GET matches" --> A_JOBS_SEARCH
    P_DASH -- "POST bookmark" --> A_JOBS_BOOK
    P_DASH -- "POST gen-cl" --> A_JOBS_CL
    P_DASH -- "GET user info" --> A_PROF
    P_LAND -- "Server Check" --> L_AUTH
    C_NAV -- "POST" --> A_LOGOUT

    %% Relations - Hooks
    P_INT -- "Ref / State" --> H_AUD

    %% Relations - API to Libs
    A_LOGIN & A_SIGNUP & A_LOGOUT --> L_AUTH
    A_LOGIN & A_SIGNUP --> L_DB
    A_INT & A_JOBS_SEARCH & A_JOBS_CL & A_PROF & A_JOBS_BOOK --> L_DB
    A_INT & A_JOBS_SEARCH & A_JOBS_CL --> L_AI
    A_TRANS --> L_AI

    %% Relations - Libs to External
    L_AI -- "Prompt / Extraction" --> M_LLAMA
    L_AI -- "Transcription" --> M_WHISPER
    L_AI -- "Job Context" --> M_PERP
    
    %% Internal Lib Relations
    L_AUTH -- "Store Session" --> L_DB
```

---

## 2. Backend Documentation

### Technology Stack
- **Framework**: Next.js 15 (App Router)
- **Database**: SQLite (via `better-sqlite3`)
- **Authentication**: JWT-based session management using `jose`.
- **AI Integration**:
    - **Meta Llama 3.3**: Powers the professional profile extraction and conversational logic.
    - **OpenAI Whisper**: Used for high-accuracy speech-to-text transcription.
    - **Perplexity AI**: Used for grounded, real-time job searching on official career pages.
- **Security**: Password hashing with `bcryptjs`.

### Core Modules (`/lib`)
| File | Responsibility | Relations |
| :--- | :--- | :--- |
| [`db.ts`](file:///Users/arjun/Arjun%20files/dev/anti-g/career-ai/lib/db.ts) | Database initialization and schema management. | Used by all API routes that persist data. |
| [`auth.ts`](file:///Users/arjun/Arjun%20files/dev/anti-g/career-ai/lib/auth.ts) | Handles hashing, JWT tokens, and session cookies. | Primary dependency for auth routes and server-side redirects. |
| [`ai-service.ts`](file:///Users/arjun/Arjun%20files/dev/anti-g/career-ai/lib/ai-service.ts) | Unified interface for Llama 3.3, Whisper, and Perplexity. | Called by `/api/interview`, `/api/jobs/search`, and `/api/transcribe`. |

### API Endpoints (`/app/api`)
1. **Auth**: `/api/auth/login`, `/api/auth/signup`, `/api/auth/logout`.
2. **Interview (`/api/interview`)**: Controls state machine of the chat history.
3. **Jobs (`/api/jobs/*`)**: Handles grounded search, persistent bookmarks, and cover letter tailoring.
4. **Transcription (`/api/transcribe`)**: Standardized endpoint for converting multipart audio data into text via OpenAI Whisper.

---

## 3. Frontend Documentation

### Page Logic & File Relations
- **`/app/page.tsx`**: Landing page. Checks `lib/auth.ts` on server-side to redirect authenticated users to the dashboard.
- **`/app/interview/page.tsx`**: Manages the voice-chat UI. It integrates with `hooks/useAudioRecorder.ts` to capture audio blobs, which are then passed to `/api/transcribe`.
- **`/app/dashboard/page.tsx`**: The main user hub. Interacts with multiple job-related API routes to display, search, and manage opportunities.
- **`components/Navbar.tsx`**: Shared navigation. Displays user state and provides logout functionality via `/api/auth/logout`.

---

## 4. Operational Flow: The Career Pipeline

1. **Discovery (Interview)**: The system uses **Meta Llama 3.3** to ask adaptive questions. The user responds via voice, processed by **OpenAI Whisper**.
2. **Profiling**: Once the interview status is 'completing', Llama 3.3 extracts a structured JSON profile from the raw dialogue and stores it in the `profiles` table.
3. **Search**: The dashboard triggers a grounded search using **Perplexity AI**, passing the structured profile as context to find verifiable matches.
4. **Application**: **Meta Llama 3.3** generates tailored cover letters by cross-referencing the job description from the search results with the user's stored profile.

---

## 5. Design Philosophy
- **Model Agnostic Core**: Logic is encapsulated in `ai-service.ts`, allowing for easy switching between top-tier models like Llama and Whisper.
- **Privacy First**: Local SQLite storage ensures user data and interview history are handled securely within the environment.
- **High Fidelity**: Premium vanilla CSS design (glassmorphism) ensures a state-of-the-art user experience.
