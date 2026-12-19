import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { StartDotChart } from './components/StartDotChart.tsx';
import { registerOfflineShell } from './pwa/registerSw.ts';
import './index.css';

// Hidden page: `/?startdots` = start-dot chart for parent review.
const params = new URLSearchParams(window.location.search);
const page = params.has('startdots') ? <StartDotChart /> : <App />;

createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>);

registerOfflineShell();
