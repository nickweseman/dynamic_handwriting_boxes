import { useMemo } from 'react';
import {
  DEFAULT_SETTINGS,
  layoutDocument,
  type LayoutOptions,
  type SheetSettings,
} from '../engine/index.ts';
import { detectDictationPlatform } from '../lib/platform.ts';
import { iosLayoutOptions, iosLayoutSettings, sheetPrintCrop } from '../lib/printArea.ts';
import { AppMark, ArrowLeftIcon, PrinterIcon } from './Icons.tsx';
import { SheetSvg } from './SheetSvg.tsx';

/**
 * Review page (`/?startdots`): every letter and digit as an outline trace letter with its
 * start dots, rendered by the real layout engine and sheet renderer, so parents can check each
 * start point against what school teaches.
 */
const CHART_TEXT = [
  'a b c d e f g h i j k l m',
  'n o p q r s t u v w x y z',
  'A B C D E F G H I J K L M',
  'N O P Q R S T U V W X Y Z',
  '0 1 2 3 4 5 6 7 8 9',
].join('\n');

const CHART_SETTINGS: SheetSettings = {
  ...DEFAULT_SETTINGS,
  rowModes: ['trace'],
  xHeightIn: 0.5,
  traceStyle: 'outline',
  startDotsOn: true,
  showStartMarker: false,
  showBaseline: true,
  showMidLine: false,
  showTopLine: false,
  wordGapMult: 1.2,
};

export function StartDotChart() {
  const isIpad = useMemo(() => detectDictationPlatform() === 'ipad', []);
  const { settings, layout } = useMemo(() => {
    const s = isIpad ? iosLayoutSettings(CHART_SETTINGS) : CHART_SETTINGS;
    const o: LayoutOptions = isIpad ? iosLayoutOptions(CHART_SETTINGS) : {};
    return { settings: s, layout: layoutDocument(CHART_TEXT, s, o) };
  }, [isIpad]);

  const print = () => {
    // Print straight from the tap (iOS Safari blocks delayed print()); nothing to re-render.
    window.print();
  };

  return (
    <>
      <style>{`@media print { @page { size: 8.5in 11in; margin: 0; } }`}</style>
      <div className="no-print min-h-screen pb-16 safe-top safe-bottom">
        <header className="ui-header sticky top-0 z-30">
          <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 py-3 safe-x">
            <div className="flex items-center gap-3">
              <AppMark size={34} className="shrink-0" />
              <div>
                <h1 className="text-lg font-bold tracking-tight sm:text-xl">Start-Dot Chart</h1>
                <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                  Each dot marks where a pen stroke begins.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="/"
                className="ui-btn ui-btn-secondary flex min-h-12 items-center gap-1.5 rounded-xl px-4 text-sm font-semibold"
              >
                <ArrowLeftIcon size={16} />
                <span>Back to App</span>
              </a>
              <button
                type="button"
                onClick={print}
                className="ui-btn ui-btn-primary flex min-h-12 items-center gap-2 rounded-xl px-5 text-base font-bold"
              >
                <PrinterIcon size={18} />
                <span>Print Chart</span>
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto flex max-w-4xl flex-col items-center gap-5 py-6 safe-x">
          {layout.pages.map((page) => (
            <div key={page.pageIndex} className="flex w-full flex-col items-center gap-2.5">
              <div
                className="tabular-nums rounded-full px-3 py-1 text-xs font-semibold tracking-wide"
                style={{
                  backgroundColor: 'var(--surface)',
                  color: 'var(--text-muted)',
                  border: '1px solid var(--border)',
                }}
              >
                Page {page.pageIndex + 1} of {layout.pages.length} · US Letter (8.5 × 11 in)
              </div>
              <div
                className="w-full max-w-3xl overflow-hidden rounded-md"
                style={{ boxShadow: 'var(--paper-shadow)' }}
              >
                <SheetSvg page={page} settings={settings} className="preview-svg" />
              </div>
            </div>
          ))}
          <footer className="pt-2 text-center text-xs" style={{ color: 'var(--text-subtle)' }}>
            Build {__BUILD_INFO__}
          </footer>
        </main>
      </div>

      <div className="print-only" aria-hidden="true">
        {layout.pages.map((page) => (
          <div key={page.pageIndex} className="print-page">
            <SheetSvg
              page={page}
              settings={settings}
              className="print-svg"
              cropIn={isIpad ? sheetPrintCrop(page) : undefined}
            />
          </div>
        ))}
      </div>
    </>
  );
}
