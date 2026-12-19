import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { PrintProbe } from './components/PrintProbe.tsx';
import { registerOfflineShell } from './pwa/registerSw.ts';
import './index.css';

// `/?printprobe` = hidden Phase 3 AirPrint scaling diagnostic (temporary).
const showPrintProbe = new URLSearchParams(window.location.search).has('printprobe');

createRoot(document.getElementById('root')!).render(
  <StrictMode>{showPrintProbe ? <PrintProbe /> : <App />}</StrictMode>,
);

registerOfflineShell();
