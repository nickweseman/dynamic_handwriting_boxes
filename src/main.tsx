import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { CompareCalibration } from './components/CompareCalibration.tsx';
import { StartDotChart } from './components/StartDotChart.tsx';
import { registerOfflineShell } from './pwa/registerSw.ts';
import { applyThemeToDocument, loadTheme } from './lib/themes.ts';
import './index.css';

applyThemeToDocument(loadTheme());

// Parent utility pages: `/?startdots` = start-dot chart, `/?compare` = multi-line comparison calibration.
const params = new URLSearchParams(window.location.search);
const page = params.has('startdots') ? (
  <StartDotChart />
) : params.has('compare') ? (
  <CompareCalibration />
) : (
  <App />
);

createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>);

registerOfflineShell();
