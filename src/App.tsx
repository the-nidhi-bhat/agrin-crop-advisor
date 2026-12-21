import { useLanguage } from './hooks/useLanguage';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Outlet, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { SignedOutGate } from './components/auth/SignedOutGate';
import { AuthProvider } from './hooks/useAuth';
import { useAuth } from './hooks/authContext';

const AuthPage = lazy(() => import('./pages/AuthPage').then((module) => ({ default: module.AuthPage })));
const HealthPage = lazy(() => import('./pages/HealthPage').then((module) => ({ default: module.HealthPage })));
const LandingPage = lazy(() => import('./pages/HomePage').then((module) => ({ default: module.LandingPage })));
const ScanPage = lazy(() => import('./pages/ScanPage').then((module) => ({ default: module.ScanPage })));
const SettingsPage = lazy(() => import('./pages/SettingsPage').then((module) => ({ default: module.SettingsPage })));

function RouteFallback() {
  const { language } = useLanguage();
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas" role="status" aria-label={language.id === 'hi' ? 'पेज खुल रहा है' : 'Loading page'}>
      <span className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </div>
  );
}

function RequireSignedIn() {
  const { user, signedOut } = useAuth();
  if (signedOut && !user) {
    return <SignedOutGate />;
  }
  return <Outlet />;
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/signin" element={<AuthPage mode="signin" />} />
            <Route path="/signup" element={<AuthPage mode="signup" />} />
            <Route path="/forgot" element={<AuthPage mode="forgot" />} />
            <Route element={<RequireSignedIn />}>
              <Route element={<AppLayout />}>
                <Route path="/scan" element={<ScanPage />} />
                <Route path="/health" element={<HealthPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;