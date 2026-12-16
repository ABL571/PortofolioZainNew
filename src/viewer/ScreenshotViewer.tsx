import { useCallback, useEffect, useRef, useState } from 'react';
import { useTerminalStore } from '../store/useTerminalStore';

const SCREENSHOT_HIGHLIGHTS: Record<string, string[]> = {
  'kemudi-erp': [
    'Direct T-Codes (ZTOWER, VA01, MM01, ME21N, QA32, PFCG)',
    '6-Stage VIN Storage Location Pipeline (SL01 → SL06)',
    'MM / QM / SD / FI Modular Navigation & Role Governance',
  ],
  'showroom-hub': [
    'Centralized Application Catalog (ERP, CRM, HRIS, WMS)',
    'SSO OpenID Connect Access Terminology',
    'Staff Access Administration Portal',
  ],
  'showroom-crm': [
    'Prospect & Follow-Up Workspace',
    'Filter Tabs (All, Unassigned, Overdue, Upcoming)',
    'List & Pipeline View Switcher',
  ],
  'showroom-hris': [
    'Weekly Shift Readiness Matrix (Showroom & Workshop)',
    'Employee Approval Queues & ESS Portal',
    'Access Role, Segregation of Duties & Contract Compliance',
  ],
  'cloom-dashboard': [
    'Weaving Floor Machine Efficiency & Output Overview',
    'Date-Based Operational Filtering & Shift Monitoring',
    'Integrated Maintenance, QC Recap, Incentives & HR Training',
  ],
};

export function ScreenshotViewer() {
  const viewer = useTerminalStore((s) => s.viewer);
  const closeViewer = useTerminalStore((s) => s.closeViewer);
  const setViewerIndex = useTerminalStore((s) => s.setViewerIndex);

  const [zoom, setZoom] = useState(1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setZoom(1);
  }, [viewer?.currentIndex]);

  useEffect(() => {
    if (viewer) {
      closeBtnRef.current?.focus();
    }
  }, [viewer]);

  const toggleFullscreen = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => undefined);
    } else {
      document.exitFullscreen?.().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (!viewer) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeViewer();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setViewerIndex(viewer.currentIndex - 1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        setViewerIndex(viewer.currentIndex + 1);
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))));
      } else if (e.key === '-') {
        e.preventDefault();
        setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))));
      } else if (e.key === '0') {
        e.preventDefault();
        setZoom(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [viewer, closeViewer, setViewerIndex]);

  if (!viewer || viewer.screenshots.length === 0) return null;

  const current = viewer.screenshots[viewer.currentIndex];
  const hasMultiple = viewer.screenshots.length > 1;

  return (
    <div
      ref={containerRef}
      className="viewer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`Image preview: ${current.filename}`}
      data-testid="screenshot-viewer"
    >
      <div className="viewer-toolbar">
        <div className="viewer-title-group">
          <span className="viewer-filename">{current.vfsPath}</span>
          {hasMultiple && (
            <span className="viewer-counter">
              {viewer.currentIndex + 1} / {viewer.screenshots.length}
            </span>
          )}
        </div>
        <div className="viewer-controls">
          {hasMultiple && (
            <>
              <button
                type="button"
                className="tb-btn"
                onClick={() => setViewerIndex(viewer.currentIndex - 1)}
                aria-label="Previous screenshot"
              >
                Prev
              </button>
              <button
                type="button"
                className="tb-btn"
                onClick={() => setViewerIndex(viewer.currentIndex + 1)}
                aria-label="Next screenshot"
              >
                Next
              </button>
            </>
          )}
          <button
            type="button"
            className="tb-btn"
            onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
            aria-label="Zoom out"
          >
            -
          </button>
          <span className="viewer-zoom-readout">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            className="tb-btn"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
            aria-label="Zoom in"
          >
            +
          </button>
          <button
            type="button"
            className="tb-btn"
            onClick={() => setZoom(1)}
            aria-label="Reset zoom"
          >
            Fit
          </button>
          <button
            type="button"
            className="tb-btn"
            onClick={toggleFullscreen}
            aria-label="Toggle fullscreen"
          >
            Fullscreen
          </button>
          <button
            ref={closeBtnRef}
            type="button"
            className="tb-btn tb-btn-close"
            onClick={closeViewer}
            aria-label="Close image viewer"
          >
            Close (Esc)
          </button>
        </div>
      </div>

      <div className="viewer-stage">
        <img
          src={current.path}
          alt={current.altText}
          className="viewer-image"
          style={{ transform: `scale(${zoom})` }}
          loading="lazy"
        />
      </div>

      <div className="viewer-caption" role="note">
        <div className="viewer-caption-main">
          <span>{current.caption}</span>
          {SCREENSHOT_HIGHLIGHTS[current.id] && (
            <div className="viewer-highlights">
              {SCREENSHOT_HIGHLIGHTS[current.id].map((h) => (
                <span key={h} className="viewer-hl-tag">
                  · {h}
                </span>
              ))}
            </div>
          )}
        </div>
        <span className="viewer-hint">Arrows: navigate | +/-: zoom | Esc: return to terminal</span>
      </div>
    </div>
  );
}
