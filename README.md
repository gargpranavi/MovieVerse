<div align="center">

# 🎬 MovieVerse

### *Discover. Watch. Rememvber.*

An AI-powered **Movie, TV Series, and Anime Discovery & Watchlist Platform** built with **React 19**, **Vite 8**, **Redux Toolkit**, **Google OAuth 2.0**, **Google Gemini AI**, **TMDB**, **Jikan**, and **JSON Server**.

[![React](https://img.shields.io/badge/React-19.2-61DAFB?logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-8.2-646CFF?logo=vite&logoColor=white)](https://vitejs.dev/)
[![Redux Toolkit](https://img.shields.io/badge/Redux_Toolkit-2.13-764ABC?logo=redux&logoColor=white)](https://redux-toolkit.js.org/)
[![React Router](https://img.shields.io/badge/React_Router-7.18-CA4245?logo=reactrouter&logoColor=white)](https://reactrouter.com/)
[![Jest](https://img.shields.io/badge/Tested_with-Jest_%2B_RTL-C21325?logo=jest&logoColor=white)](https://jestjs.io/)
[![Deployed on Vercel](https://img.shields.io/badge/Frontend-Vercel-000000?logo=vercel&logoColor=white)](https://movieverse-xyz-76e6.vercel.app)
[![Backend on Render](https://img.shields.io/badge/Mock_API-Render-46E3B7?logo=render&logoColor=black)](https://movieverse-liob.onrender.com)

<br />

<img src="./Screenshot%20From%202026-12-15%2017-29-38.png" alt="MovieVerse Application Preview" width="100%" />

</div>

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [System Architecture & Data Flow](#-system-architecture--data-flow)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Application Routes](#-application-routes)
- [API & Persistence Layer](#-api--persistence-layer)
- [Getting Started](#-getting-started)
- [Testing (Jest + React Testing Library)](#-testing-jest--react-testing-library)
- [Deployment (Vercel + Render)](#-deployment-vercel--render)
- [Future Scope](#-future-scope)

---

## 🌟 Overview

**MovieVerse** is a full-featured, responsive **B2C entertainment discovery web application** designed to give viewers a single cinematic workspace to explore live Movies, TV Series, and Anime, curate personal **Watchlist**, **Watched**, and **Favourites** collections, publish **Reviews & Ratings**, and chat with an **AI Movie Assistant**.

> **Business & Scalability Perspective:** While built primarily as a **B2C** consumer platform, its modular architecture—specifically the AI Vibe Search, Floating Chatbot Widget, and Community Reviews Engine—can also be packaged as a **B2B** white-label discovery layer or audience-insights dashboard for indie OTT platforms, campus/hospitality portals, and content studios.

---

## ✨ Key Features

### 1. Discovery & Live Streaming Catalogs
- **TMDB Integration (`tmdbApi.js`):** Live Trending, Popular, Top Rated, Now Playing, Upcoming Movies, and TV Series with 5-minute `sessionStorage` caching and automatic offline fallback to local catalog data (`shows.js`).
- **Infinite Scroll Pagination (`useInfiniteScroll.js` / `useInfiniteMovies.js`):** Uses `IntersectionObserver`, `AbortController`, `useRef`-backed duplicate-request guards, and shimmer `MovieSkeletonCard` loaders.
- **Debounced Global Search (`useDebounce.js` + `TopNavbar.jsx`):** Queries TMDB + Anime + local data concurrently after a `300ms` typing pause, preventing unnecessary network flooding.
- **Anime Hub (`animeApi.js`):** Dedicated `/anime` and `/anime/:id` pages powered by the Jikan API with local fallback (`animeData.js`).
- **Genre Filtering & Sorting (`FilterSortBar.jsx`):** Client-side filtering and sorting by popularity, TMDB rating, and release date.

### 2. Authentication & Route Protection
- **Email/Password & Google OAuth 2.0:** Supports local sign-in/sign-up/password-reset (`localAuth.js`) alongside live **Google OAuth 2.0** via Google Identity Services (`googleAuth.js`).
- **Centralized Auth State (`AuthContext.jsx`):** Powered by `Context API + useReducer` (`AUTH_START`, `AUTH_SUCCESS`, `AUTH_FAILURE`, `LOGOUT`, `UPDATE_USER`) with cross-tab `storage` synchronization and JSON Server `/users` sync.
- **Protected Routes (`ProtectedRoute.jsx`):** Redirects unauthenticated visitors to `/login` while preserving the intended destination path.

### 3. Personal Collections (Watchlist, Watched & Favourites)
- **Watchlist & Watched (`api.js` + Redux `watchlistSlice.js`):** Full CRUD synced with JSON Server (`db.json` `/watchlist` and `/watched`) with loading, error, and retry states plus Toast notifications.
- **Favourites (`likes.js` + `FavouritesPage.jsx`):** Clicking the ❤️ button on any card saves/removes the title in `localStorage` (`filmoria_likes`) and emits a custom `likesUpdated` event so **TopNavbar** (badge count), **ProfilePage** (Favourites panel), and **`/favourites`** update instantaneously.

### 4. Community Reviews & Ratings CRUD
- **Unified Persistence (`MovieReviewsSection.jsx`):** Embedded inside both **MovieInfoModal** (Home page) and **MovieDetailsPage** (`/movie/:id`).
- **Full REST CRUD (`/reviews`):**
  - `GET /reviews?movieId=...` — Loads all reviews for the active title with loading/error/retry states.
  - `POST /reviews` — Publishes a 1–5 star rating and comment.
  - `PATCH /reviews/:id` — Inline editing for reviews owned by the signed-in user.
  - `DELETE /reviews/:id` — Removes user-owned reviews from both UI and `db.json`.

### 5. AI Suite & Floating Chatbot
- **Floating AI Assistant (`ChatbotWidget.jsx` + `chatbotApi.js`):** An animated holographic orbital bot mounted globally in `DashboardLayout.jsx`, featuring quick mood chips, `Thinking...` typing indicators, error + **Retry** recovery, and an offline catalog fallback when no API key is set.
- **AI Features Page (`AiFeaturesPage.jsx` + `geminiAi.js`):** Natural Language Vibe Search and AI Film Comparison powered by Google Gemini (`gemini-3.5-flash-lite`) with TMDB metadata enrichment.

### 6. Performance & Code Splitting
- **Route-Level Lazy Loading (`App.jsx`):** Uses `React.lazy()` and `<Suspense>` across all pages so each route bundle loads only when visited.

---

## 🏗 System Architecture & Data Flow

### High-Level Architecture

```mermaid
flowchart TD
    User["User Browser (React 19 + Vite)"] --> Router["React Router v7 (App.jsx - Lazy Routes)"]
    Router --> Guard["ProtectedRoute (useAuthContext)"]
    Guard -->|Unauthenticated| Login["LoginPage (Email/Pass + Google OAuth)"]
    Guard -->|Authenticated| Layout["DashboardLayout (TopNavbar + ChatbotWidget)"]

    Layout --> Pages["Discovery & User Pages (Home, Movies, TV, Anime, Watchlist, Watched, Favourites, Profile, AI)"]

    Pages --> State["State Layer: AuthContext + Redux Toolkit (watchlistSlice, uiSlice)"]
    Pages --> Services["Service Layer (src/services/)"]

    Services -->|"/tmdb-proxy/3/*"| TMDB["TMDB API (via Vite HTTP/2 Proxy or Vercel Rewrite)"]
    Services -->|"REST"| Jikan["Jikan Anime API"]
    Services -->|"generateContent"| Gemini["Google Gemini API (gemini-3.5-flash-lite)"]
    Services -->|"GIS OAuth 2.0"| Google["Google Identity Services"]
    Services -->|"GET/POST/PATCH/DELETE"| JSONServer["JSON Server (db.json - Local :5000 / Render)"]
```

### Authentication & Google OAuth Flow

```mermaid
sequenceDiagram
    participant U as User
    participant L as LoginPage
    participant AC as AuthContext (useReducer)
    participant GA as googleAuth.js (GIS)
    participant API as api.js (/users)

    U->>L: Clicks "Continue with Google"
    L->>AC: signInWithGoogle()
    AC->>AC: dispatch(AUTH_START)
    AC->>GA: requestGoogleProfile()
    GA-->>U: Opens Google Account Chooser Popup
    U-->>GA: Grants OAuth 2.0 Access Token
    GA->>GA: Fetch Google userinfo (sub, email, name, avatar)
    GA-->>AC: Returns Profile
    AC->>AC: localSignInWithGoogle(profile) -> saves mv_session
    AC->>API: syncUserToDb() -> POST/PATCH /users
    AC-->>L: dispatch(AUTH_SUCCESS) -> Redirect to /home
```

### Reviews CRUD & Favourites Sync Flow

```mermaid
flowchart LR
    subgraph Reviews["Reviews CRUD (JSON Server)"]
        Modal["MovieInfoModal / MovieDetailsPage"] -->|"GET /reviews?movieId=..."| MRS["MovieReviewsSection"]
        MRS -->|"POST /reviews"| DB[("db.json /reviews")]
        MRS -->|"PATCH /reviews/:id"| DB
        MRS -->|"DELETE /reviews/:id"| DB
    end

    subgraph Favourites["Favourites Real-Time Sync"]
        Card["MovieCard (❤️ Like Button)"] -->|"toggleLike(movie)"| LS[("localStorage: filmoria_likes")]
        LS -->|"window.dispatchEvent('likesUpdated')"| Nav["TopNavbar (Badge Count)"]
        LS -->|"likesUpdated"| Prof["ProfilePage (Favourites Panel)"]
        LS -->|"likesUpdated"| Fav["FavouritesPage (/favourites)"]
    end
```

### AI Chatbot Flow (`ChatbotWidget` + `chatbotApi.js`)

```mermaid
flowchart TD
    Msg["User sends prompt or clicks Quick Mood Chip"] --> Loading["Set loading = true (Thinking... animation)"]
    Loading --> KeyCheck{"Gemini API Key present?"}
    KeyCheck -->|No| Offline["Return Offline Catalog Reply (shows.js)"]
    KeyCheck -->|Yes| GeminiCall["POST generativelanguage.googleapis.com (gemini-3.5-flash-lite)"]
    GeminiCall -->|200 OK| Reply["Append AI Reply Bubble"]
    GeminiCall -->|Error / Network Fail| Err["Show Error Banner + Retry Button"]
    Err -->|User clicks Retry| Loading
```

### Infinite Scroll & Debounced Search Flow

```mermaid
flowchart LR
    subgraph Infinite["Infinite Scroll (MoviesPage / TvSeriesPage)"]
        Scroll["User scrolls to bottom sentinel"] --> Obs["IntersectionObserver triggers"]
        Obs --> Guard{"loadingRef or fetchedPages has page?"}
        Guard -->|Yes| Skip["Skip duplicate request"]
        Guard -->|No| FetchPage["Fetch TMDB page + 1 (show MovieSkeletonCard)"]
        FetchPage --> Append["Deduplicate via seenIds & append to grid"]
    end

    subgraph Search["Debounced Search (TopNavbar)"]
        Type["User types query"] --> Timer["useDebounce (300ms setTimeout / clearTimeout)"]
        Timer --> Multi["Promise.allSettled: TMDB + Jikan Anime + Local"]
        Multi --> Dropdown["Render merged Top 10 search results"]
    end
```

---

## 🛠 Tech Stack

| Layer | Technology | Purpose |
| :--- | :--- | :--- |
| **UI Framework** | React 19, JSX, CSS Modules | Component-based UI with scoped styling |
| **Build Tool** | Vite 8 | Fast HMR, bundling, and dev HTTP/2 TMDB proxy |
| **Routing** | React Router DOM v7 | Declarative SPA routing with `React.lazy` + `Suspense` |
| **State Management** | Redux Toolkit + Context API | Global Watchlist/UI slices + `AuthContext` (`useReducer`) |
| **Backend / Mock API** | JSON Server (`db.json`) | RESTful persistence for `/movies`, `/users`, `/watchlist`, `/watched`, `/reviews` |
| **External APIs** | TMDB v3, Jikan v4, Google Gemini | Live movie/TV metadata, anime catalog, and AI chat/vibe search |
| **Authentication** | Google Identity Services + `localStorage` | Email/password & Google OAuth 2.0 authentication |
| **Testing** | Jest 30, React Testing Library, `user-event` | Unit and component integration tests |
| **Linting** | Oxlint | Fast static analysis |
| **Hosting** | Vercel (Frontend) + Render (JSON Server) | Production deployment with edge proxy rewrites |

---

## 📂 Project Structure

```text
MovieVerse/
├── public/                     # Static assets, posters, actor images, and legacy static pages
├── scripts/                    # Verification utilities (verify-hero.js, tmdbApi.verify.js)
├── src/
│   ├── __tests__/              # Jest + RTL test suites (Auth, Login, Reviews, Chatbot, Watchlist, Watched)
│   ├── components/
│   │   ├── anime/              # AnimeCard, AnimeCarousel
│   │   ├── common/             # ChatbotWidget, EmptyState, ErrorBoundary, FilterSortBar, InputField, Rating, StatusBadge, SubmitButton, Toast
│   │   ├── layout/             # DashboardLayout, ProtectedRoute, TopNavbar
│   │   ├── movie/              # MovieCard, MovieCarousel, MovieDetailsTabs, MovieInfoModal, MovieSkeletonCard
│   │   ├── player/             # VideoPlayerModal
│   │   ├── profile/            # ProfileCard
│   │   ├── reviews/            # MovieReviewsSection, CommunityReviewForm, CommunityReviewsList, ReviewCard, StarRatingPicker, TextArea
│   │   └── watchlist/          # WatchlistCard
│   ├── context/                # AuthContext.jsx, LocalAuthContext.jsx, index.js
│   ├── data/                   # shows.js, cast.js, people.js, animeData.js, users.js, user-movies.js
│   ├── hooks/                  # useAuth, useAuthContext, useDebounce, useInfiniteMovies, useInfiniteScroll, useTmdb
│   ├── pages/                  # Home, Movies, MovieDetails, TvSeries, Anime, AnimeDetails, AiFeatures, Login, Profile, Watchlist, Watched, Favourites
│   ├── services/
│   │   ├── api/                # api.js (JSON Server CRUD), tmdbApi.js, animeApi.js, geminiAi.js, chatbotApi.js
│   │   └── auth/               # localAuth.js, googleAuth.js
│   ├── store/                  # Redux store, slices (authSlice, uiSlice, watchlistSlice), useWatchlist.js
│   ├── styles/                 # index.css, theme.css
│   ├── utils/                  # likes.js, reviews.js, watched.js, watchlist.js, communityReviews.js
│   ├── App.jsx                 # Route configuration with React.lazy + Suspense
│   └── main.jsx                # Application entry point (ErrorBoundary, Redux Provider, BrowserRouter, AuthProvider, ToastProvider)
├── db.json                     # JSON Server database (movies, users, watchlist, watched, reviews)
├── vercel.json                 # Vercel SPA + TMDB proxy rewrite rules
├── vite.config.js              # Vite config + local HTTP/2 TMDB proxy plugin
├── package.json                # Dependencies, scripts, Babel & Jest configuration
└── .env.example                # Environment variable template
```

---

## 🧭 Application Routes

| Route | Page Component | Access | Description |
| :--- | :--- | :--- | :--- |
| `/` | Redirect → `/home` | Public | Entry redirect (guarded by `ProtectedRoute`) |
| `/login` | `LoginPage` | Public | Sign In, Sign Up, Password Reset & Google OAuth |
| `/home` | `HomePage` | Protected | Hero spotlight, TMDB carousels, discover grid, Info Modal |
| `/movies` | `MoviesPage` | Protected | Infinite-scroll TMDB movies with category & genre/sort filters |
| `/tv-series` | `TvSeriesPage` | Protected | Infinite-scroll TMDB TV shows by category |
| `/movie/:id` | `MovieDetailsPage` | Public | Full title metadata, cast, trailers, and Reviews CRUD |
| `/anime` | `AnimePage` | Protected | Anime discovery carousels and player |
| `/anime/:id` | `AnimeDetailsPage` | Protected | Anime detail view with ratings and reviews |
| `/watchlist` | `WatchlistPage2` | Protected | JSON Server-backed Watchlist management |
| `/watched` | `WatchedPage2` | Protected | JSON Server-backed Watched history |
| `/favourites` | `FavouritesPage` | Protected | Liked movies synced via `likesUpdated` |
| `/profile` | `ProfilePage` | Protected | User stats, Watchlist/Watched/Favourites panels, Reviews, Redux prefs |
| `/ai-features` | `AiFeaturesPage` | Protected | Gemini AI Vibe Search & Movie Comparison |

---

## 🔌 API & Persistence Layer

| Service | Base / Endpoint | Purpose |
| :--- | :--- | :--- |
| **JSON Server (`api.js`)** | `VITE_API_BASE_URL` (`http://localhost:5000` / Render) | CRUD for `/users`, `/watchlist`, `/watched`, `/reviews`, and `/movies` |
| **TMDB (`tmdbApi.js`)** | `/tmdb-proxy/3` → `https://api.themoviedb.org/3` | Movies, TV shows, credits, and multi-search |
| **Jikan (`animeApi.js`)** | `https://api.jikan.moe/v4` | Anime search and details with fallback data |
| **Gemini AI (`chatbotApi.js`, `geminiAi.js`)** | `generativelanguage.googleapis.com/.../gemini-3.5-flash-lite` | Conversational chatbot + natural language vibe search |
| **Google OAuth (`googleAuth.js`)** | `accounts.google.com/gsi/client` + `oauth2/v3/userinfo` | Browser-based Google OAuth 2.0 profile authentication |

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** `v18+` and **npm**

### 1. Clone & Install
```bash
git clone https://github.com/gargpranavi/MovieVerse.git
cd MovieVerse
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env` in the project root and fill in your keys:
```env
VITE_TMDB_API_KEY=your_tmdb_v4_read_access_token_here
VITE_TMDB_BASE_URL=https://api.themoviedb.org/3
VITE_TMDB_IMAGE_BASE=https://image.tmdb.org/t/p

# Local JSON Server (matches `npm run server` on port 5000)
VITE_API_BASE_URL=http://localhost:5000

# Google OAuth 2.0 (Google Identity Services)
VITE_GOOGLE_CLIENT_ID=your_google_client_id_here

# Gemini AI & Chatbot API
VITE_GEMINI_API_KEY=your_gemini_api_key_here
```

### 3. Run Locally
`npm run dev` starts **both** JSON Server (`http://localhost:5000`) and Vite (`http://localhost:5173`) concurrently:
```bash
npm run dev
```

### Available Scripts
| Command | Description |
| :--- | :--- |
| `npm run dev` | Starts JSON Server (`:5000`) and Vite dev server (`:5173`) together |
| `npm run server` | Starts only JSON Server (`json-server --watch db.json --port 5000`) |
| `npm run client` | Starts only the Vite dev server |
| `npm run build` | Builds the production bundle into `dist/` |
| `npm run lint` | Runs `oxlint` across the codebase |
| `npm test` | Runs the Jest test suite |

---

## 🧪 Testing (Jest + React Testing Library)

Automated tests cover authentication, forms, reviews CRUD, and the AI chatbot using mocked service boundaries and `@testing-library/user-event`:

- **`src/__tests__/AuthContext.test.jsx`** — Session initialization, `signIn`, `signOut`, error states, `signUp`, and `signInWithGoogle`.
- **`src/__tests__/LoginPage.test.jsx`** — Sign In / Sign Up / Forgot Password modes, validation/error alerts, and Google OAuth trigger.
- **`src/__tests__/MovieReviewsSection.test.jsx`** — `GET /reviews`, error + Retry recovery, `POST /reviews`, and `PATCH`/`DELETE` on owned reviews.
- **`src/__tests__/ChatbotWidget.test.jsx`** — Panel toggle, `Thinking...` loading indicator, error + Retry recovery, quick mood chips, and Clear.

Run these suites directly:
```bash
npx jest src/__tests__/AuthContext.test.jsx src/__tests__/LoginPage.test.jsx src/__tests__/MovieReviewsSection.test.jsx src/__tests__/ChatbotWidget.test.jsx
```

---

## ☁️ Deployment (Vercel + Render)

1. **Backend (`db.json` on Render):**
   - **Build Command:** `npm install --include=dev`
   - **Start Command:** `npx json-server --watch db.json --host 0.0.0.0 --port $PORT`
2. **Frontend (Vite + React on Vercel):**
   - **Build Command:** `npm run build` | **Output Directory:** `dist`
   - Set `VITE_API_BASE_URL` to your Render service URL and add `VITE_TMDB_API_KEY`, `VITE_TMDB_IMAGE_BASE`, `VITE_GOOGLE_CLIENT_ID`, and `VITE_GEMINI_API_KEY`.
   - `vercel.json` handles both **TMDB proxying** (`/tmdb-proxy/:path*` → `https://api.themoviedb.org/:path*`) and **SPA client-side routing** (`/(.*)` → `/index.html`).
   - Add your production Vercel domain to **Authorized JavaScript origins** in Google Cloud Console for Google Sign-In.

---

## 🔮 Future Scope

- **Production Database & Backend:** Migrate from JSON Server (`db.json`) to **Node.js/Express + PostgreSQL or MongoDB** with server-side **JWT + refresh tokens**.
- **Personalized ML Recommendations:** Generate custom home feeds from user watch history, ratings, and liked genres.
- **Social & Watch Parties:** Friend profiles, shared watchlists, and real-time synchronized watch rooms via WebSockets.
- **Admin Analytics Dashboard:** Review moderation, trending metrics, and user engagement insights.
