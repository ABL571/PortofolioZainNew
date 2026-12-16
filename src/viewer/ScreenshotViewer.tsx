import { useCallback, useEffect, useRef, useState } from 'react';
import { useTerminalStore } from '../store/useTerminalStore';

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
        <span>{current.caption}</span>
        <span className="viewer-hint">Arrows: navigate | +/-: zoom | Esc: return to terminal</span>
      </div>
    </div>
  );
}
