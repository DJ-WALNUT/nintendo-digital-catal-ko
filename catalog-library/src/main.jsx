import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import Library from './Library.jsx';
import { useRoute } from './lib.js';
import './styles.css';

// pdf.js가 포함된 리더는 열 때만 불러옴
const Reader = lazy(() => import('./Reader.jsx'));

function App() {
  const route = useRoute();
  if (route.view === 'read') {
    return (
      <Suspense fallback={<div className="reader-msg"><div className="spinner" /></div>}>
        <Reader key={route.slug} slug={route.slug} initialPage={route.page} />
      </Suspense>
    );
  }
  return <Library />;
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
