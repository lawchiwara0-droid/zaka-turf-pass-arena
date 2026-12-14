import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';

const rootEl = document.getElementById('root');
if (rootEl) {
  createRoot(rootEl).render(<App />);
}

if (typeof window !== 'undefined') {
  (window as unknown as { __ZAKA_APP_MOUNTED__?: boolean }).__ZAKA_APP_MOUNTED__ = true;
}
