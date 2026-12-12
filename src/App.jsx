import React, { Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from './components/layout/ProtectedRoute/ProtectedRoute.jsx'

// Load page components only when their routes are visited (code splitting)
const LoginPage = React.lazy(() => import('./pages/Login/LoginPage.jsx'))
const WatchlistPage2 = React.lazy(() => import('./pages/Watchlist/WatchlistPage2.jsx'))
const WatchedPage2 = React.lazy(() => import('./pages/Watched/WatchedPage2.jsx'))
const FavouritesPage = React.lazy(() => import('./pages/Favourites/FavouritesPage.jsx'))
const ProfilePage = React.lazy(() => import('./pages/Profile/ProfilePage.jsx'))
const AnimePage = React.lazy(() => import('./pages/Anime/AnimePage.jsx'))
const AnimeDetailsPage = React.lazy(() => import('./pages/AnimeDetails/AnimeDetailsPage.jsx'))
const HomePage = React.lazy(() => import('./pages/Home/HomePage.jsx'))
const MoviesPage = React.lazy(() => import('./pages/Movies/MoviesPage.jsx'))
const TvSeriesPage = React.lazy(() => import('./pages/TvSeries/TvSeriesPage.jsx'))
const MovieDetailsPage = React.lazy(() => import('./pages/MovieDetails/MovieDetailsPage.jsx'))
const AiFeaturesPage = React.lazy(() => import('./pages/AiFeatures/AiFeaturesPage.jsx'))

function App() {
  return (
    // Suspense displays a fallback message while a lazy-loaded page is loading
    <Suspense fallback={<div style={{ padding: '2rem', textAlign: 'center' }}>Loading page...</div>}>
      <Routes>
      {/* Default → Home (ProtectedRoute guards and redirects to /login if needed) */}
      <Route path="/" element={<Navigate to="/home" replace />} />

      {/* Authentication */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/auth/callback" element={<Navigate to="/home" replace />} />

      {/* ── Protected: Movie Discovery ── */}
      <Route path="/home" element={
        <ProtectedRoute><HomePage /></ProtectedRoute>
      } />
      <Route path="/movies" element={
        <ProtectedRoute><MoviesPage /></ProtectedRoute>
      } />
      <Route path="/tv-series" element={
        <ProtectedRoute><TvSeriesPage /></ProtectedRoute>
      } />
      <Route path="/movie/:id" element={
        <MovieDetailsPage />
      } />
      <Route path="/ai-features" element={
        <ProtectedRoute><AiFeaturesPage /></ProtectedRoute>
      } />

      {/* ── Protected: Member 2 – Watchlist, Watched & Anime ── */}
      <Route path="/watchlist" element={
        <ProtectedRoute><WatchlistPage2 /></ProtectedRoute>
      } />
      <Route path="/watched" element={
        <ProtectedRoute><WatchedPage2 /></ProtectedRoute>
      } />
      <Route path="/favourites" element={
        <ProtectedRoute><FavouritesPage /></ProtectedRoute>
      } />
      <Route path="/profile" element={
        <ProtectedRoute><ProfilePage /></ProtectedRoute>
      } />
      <Route path="/anime" element={
        <ProtectedRoute><AnimePage /></ProtectedRoute>
      } />
      <Route path="/anime/:id" element={
        <ProtectedRoute><AnimeDetailsPage /></ProtectedRoute>
      } />

      {/* ── Protected: Placeholder routes ── */}
      <Route path="/search" element={
        <ProtectedRoute><HomePage /></ProtectedRoute>
      } />
      <Route path="/explore" element={
        <ProtectedRoute><HomePage /></ProtectedRoute>
      } />
      <Route path="/ratings" element={
        <ProtectedRoute><HomePage /></ProtectedRoute>
      } />
      <Route path="/ai-recommender" element={
        <ProtectedRoute><HomePage /></ProtectedRoute>
      } />
      <Route path="/actors" element={
        <ProtectedRoute><HomePage /></ProtectedRoute>
      } />
      <Route path="/genres" element={
        <ProtectedRoute><HomePage /></ProtectedRoute>
      } />
      <Route path="/directors" element={
        <ProtectedRoute><HomePage /></ProtectedRoute>
      } />
      <Route path="/settings" element={
        <ProtectedRoute><HomePage /></ProtectedRoute>
      } />
      </Routes>
    </Suspense>
  )
}

export default App