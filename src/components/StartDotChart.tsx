import { useMemo } from 'react';
import {
  DEFAULT_SETTINGS,
  layoutDocument,
  type LayoutOptions,
  type SheetSettings,
} from '../engine/index.ts';
import { detectDictationPlatform } from '../lib/platform.ts';
import { iosLayoutOptions, iosLayoutSettings, sheetPrintCrop } from '../lib/printArea.ts';
import { SheetSvg } from './SheetSvg.tsx';

/**
 * Hidden review page (`/?startdots`): every letter and digit as an outline trace letter with its
 * start dots, rendered by the real layout engine and sheet renderer, so Nick can check each start
 * point against what his son's school teaches before start dots are turned on for real sheets.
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
  showStartDots: true,
  showStartMarker: false,
  showBaseline: true,
  wordGapMult: 1.2,
};

export function StartDotChart() {
  const isIpad = useMemo(() => detectDictationPlatform() === 'ipad', []);
  const { settings, options, layout } = useMemo(() => {
    const s = isIpad ? iosLayoutSettings(CHART_SETTINGS) : CHART_SETTINGS;
    const o: LayoutOptions = isIpad ? iosLayoutOptions(CHART_SETTINGS) : {};
    return { settings: s, options: o, layout: layoutDocument(CHART_TEXT, s, o) };
  }, [isIpad]);

  const print = () => {
    // Print straight from the tap (iOS Safari blocks delayed print()); nothing to re-render.
    window.print();
  };

  return (
    <>
      <style>{`@media print { @page { size: 8.5in 11in; margin: 0; } }`}</style>
      <div className="no-print mx-auto flex max-w-3xl flex-col gap-4 p-5 safe-top safe-x">
        <h1 className="text-xl font-bold">Start-dot chart (for parent review)</h1>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          Each dot marks where a pen stroke starts. Check every letter and number against how
          school teaches it, and note any that start in the wrong place.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={print}
            className="min-h-12 rounded-xl px-5 text-base font-bold"
            style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-text)' }}
          >
            Print chart
          </button>
          <a
            href="/"
            className="flex min-h-12 items-center rounded-xl px-4 text-sm font-semibold"
            style={{ border: '1px solid var(--border)', color: 'var(--text)' }}
          >
            Back to the app
          </a>
        </div>
        {layout.pages.map((page) => (
          <div
            key={page.pageIndex}
            className="overflow-hidden rounded-lg border"
            style={{ borderColor: 'var(--border)', boxShadow: 'var(--paper-shadow)' }}
          >
            <SheetSvg page={page} settings={settings} className="preview-svg" />
          </div>
        ))}
        <footer className="pt-2 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
          Build {__BUILD_INFO__}
        </footer>
      </div>
      <div className="print-only" aria-hidden="true">
        {layout.pages.map((page) => (
          <div key={page.pageIndex} className="print-page">
            <SheetSvg
              page={page}
              settings={settings}
              className="print-svg"
              cropIn={isIpad ? sheetPrintCrop(page, options.marginYIn ?? settings.marginIn) : undefined}
            />
          </div>
        ))}
      </div>
    </>
  );
}
