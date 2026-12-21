import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LanguageProvider } from './i18n/LanguageContext.tsx';
import { registerDataRepository, resolveDataProviderId } from './services/dataService.ts';
import { createFirebaseDataRepository } from './services/cloudSync.ts';
import { initGlobalErrorTracking } from './services/errorTracker.ts';
import { registerNabdServiceWorker } from './services/pushNotifications.ts';
import { createSupabaseStubRepository } from './services/supabaseAdapter.ts';
import './index.css';

initGlobalErrorTracking();
registerNabdServiceWorker();

registerDataRepository(
  resolveDataProviderId() === 'supabase'
    ? createSupabaseStubRepository()
    : createFirebaseDataRepository()
);

createRoot(document.getElementById('root')!).render(
  <ErrorBoundary>
    <LanguageProvider>
      <App />
    </LanguageProvider>
  </ErrorBoundary>
);
