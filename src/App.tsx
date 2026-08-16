import { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProjectProvider } from './state/ProjectContext';
import { AppShell } from './components/shared/AppShell';
const ToolHubScreen = lazy(() => import('./pages/ToolHubScreen').then(m => ({ default: m.ToolHubScreen })));
const PassportToolScreen = lazy(() => import('./pages/PassportToolScreen').then(m => ({ default: m.PassportToolScreen })));
const NationalIdToolScreen = lazy(() => import('./pages/NationalIdToolScreen').then(m => ({ default: m.NationalIdToolScreen })));
const CbcPortfolioToolScreen = lazy(() => import('./pages/CbcPortfolioToolScreen').then(m => ({ default: m.CbcPortfolioToolScreen })));
const CvGeneratorScreen = lazy(() => import('./pages/CvGeneratorScreen').then(m => ({ default: m.CvGeneratorScreen })));
const PhotoLayoutToolScreen = lazy(() => import('./pages/PhotoLayoutToolScreen').then(m => ({ default: m.PhotoLayoutToolScreen })));

// A simple loading fallback
const LoadingFallback = () => (
  <div className="flex-1 flex items-center justify-center min-h-screen bg-slate-50">
    <div className="flex flex-col items-center gap-4">
      <svg className="animate-spin h-8 w-8 text-indigo-600" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      <span className="text-sm font-medium text-slate-500">Loading module...</span>
    </div>
  </div>
);

export default function App() {
  return (
    <ProjectProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<Suspense fallback={<LoadingFallback />}><ToolHubScreen /></Suspense>} />
            <Route path="/tools/passport-photos" element={<Suspense fallback={<LoadingFallback />}><PassportToolScreen /></Suspense>} />
            <Route path="/tools/national-id" element={<Suspense fallback={<LoadingFallback />}><NationalIdToolScreen /></Suspense>} />
            <Route path="/tools/cbc-portfolio" element={<Suspense fallback={<LoadingFallback />}><CbcPortfolioToolScreen /></Suspense>} />
            <Route path="/tools/cv-generator" element={<Suspense fallback={<LoadingFallback />}><CvGeneratorScreen /></Suspense>} />
            <Route path="/tools/photo-layout" element={<Suspense fallback={<LoadingFallback />}><PhotoLayoutToolScreen /></Suspense>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </ProjectProvider>
  );
}
