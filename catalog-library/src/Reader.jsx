import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { bySlug, TYPES, SEASON_LABEL } from './catalogs.js';
import { go, saveProgress, replacePageInHash } from './lib.js';
import { openPdf } from './pdf.js';

const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4];
const MAX_CANVAS_AREA = 16_000_000;


/* ---------------- 한 페이지 렌더링 ---------------- */
function PageCanvas({ doc, num, width, aspect }) {
  const ref = useRef(null);
  const [ar, setAr] = useState(aspect);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let task = null;
    (async () => {
      const page = await doc.getPage(num);
      if (cancelled) return;
      const base = page.getViewport({ scale: 1 });
      setAr(base.width / base.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      let scale = (width / base.width) * dpr;
      const area = base.width * base.height * scale * scale;
      if (area > MAX_CANVAS_AREA) scale *= Math.sqrt(MAX_CANVAS_AREA / area);
      const viewport = page.getViewport({ scale });
      // 화면 밖 캔버스에 먼저 그린 뒤 교체 → 확대/축소 시 깜빡임 없음
      const off = document.createElement('canvas');
      off.width = Math.floor(viewport.width);
      off.height = Math.floor(viewport.height);
      task = page.render({ canvas: off, viewport });
      await task.promise;
      if (cancelled || !ref.current) return;
      const cv = ref.current;
      cv.width = off.width;
      cv.height = off.height;
      cv.getContext('2d').drawImage(off, 0, 0);
      setReady(true);
    })().catch((e) => {
      if (e?.name !== 'RenderingCancelledException') console.error(e);
    });
    return () => {
      cancelled = true;
      task?.cancel();
    };
  }, [doc, num, width]);

  return (
    <div className={`page ${ready ? 'ready' : ''}`} style={{ width, aspectRatio: ar }}>
      <canvas ref={ref} aria-label={`${num}쪽`} />
      {!ready && <span className="page-loading">{num}</span>}
    </div>
  );
}

/* ---------------- 썸네일 (보일 때만 렌더링) ---------------- */
function Thumb({ doc, num, aspect, active, onPick, rootRef }) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { root: rootRef.current, rootMargin: '300px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [rootRef]);

  useEffect(() => {
    if (active) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [active]);

  return (
    <button ref={ref} className={`thumb ${active ? 'on' : ''}`} onClick={() => onPick(num)}>
      {visible ? (
        <PageCanvas doc={doc} num={num} width={112} aspect={aspect} />
      ) : (
        <div className="page" style={{ width: 112, aspectRatio: aspect }} />
      )}
      <span>{num}</span>
    </button>
  );
}

/* ---------------- 아이콘 ---------------- */
const I = {
  back: <path d="M15 18l-6-6 6-6" />,
  prev: <path d="M15 18l-6-6 6-6" />,
  next: <path d="M9 18l6-6-6-6" />,
  minus: <path d="M5 12h14" />,
  plus: <path d="M12 5v14M5 12h14" />,
  thumbs: (
    <>
      <rect x="3" y="4" width="7" height="7" rx="1" />
      <rect x="14" y="4" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </>
  ),
  fitW: <path d="M4 12h16M7 9l-3 3 3 3M17 9l3 3-3 3" />,
  fitP: <path d="M12 4v16M9 7l3-3 3 3M9 17l3 3 3-3" />,
  full: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  exitFull: <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />,
  download: <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />,
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
};
const Icon = ({ name }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {I[name]}
  </svg>
);

/* ---------------- 리더 ---------------- */
export default function Reader({ slug, initialPage }) {
  const c = bySlug(slug);
  const rootRef = useRef(null);
  const stageRef = useRef(null);
  const thumbsRef = useRef(null);
  const touch = useRef(null);

  const [doc, setDoc] = useState(null);
  const [error, setError] = useState(null);
  const [loadPct, setLoadPct] = useState(0);
  const [page, setPage] = useState(initialPage || 1);
  const [fit, setFit] = useState('page');
  const [zoom, setZoom] = useState(1);
  const [showThumbs, setShowThumbs] = useState(() => window.innerWidth >= 1100);
  const [stage, setStage] = useState({ w: 0, h: 0 });
  const [isFull, setIsFull] = useState(false);
  const [pageInput, setPageInput] = useState(String(initialPage || 1));

  const total = doc?.numPages || c?.pages || 1;
  const cur = Math.min(page, total);
  const aspectOf = (n) => {
    const sz = c?.sizes?.[n - 1];
    return sz ? sz[0] / sz[1] : c?.aspect || 1.4;
  };

  /* PDF 열기 */
  useEffect(() => {
    if (!c) return;
    const task = openPdf(c.pdf);
    task.onProgress = ({ loaded, total: t }) => t && setLoadPct(Math.min(1, loaded / t));
    task.promise.then(
      (d) => {
        setDoc(d);
        setPage((p) => Math.min(Math.max(1, p), d.numPages));
      },
      (e) => setError(e?.message || String(e)),
    );
    return () => {
      task.destroy();
    };
  }, [c]);

  /* 무대 크기 추적 */
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setStage({ w: Math.floor(width), h: Math.floor(height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  /* 위치 저장 + 주소 반영 */
  useEffect(() => {
    if (!doc) return;
    saveProgress(slug, cur, total);
    replacePageInHash(slug, cur);
    setPageInput(String(cur));
    stageRef.current?.scrollTo({ top: 0, left: 0 });
    document.title = `${cur}쪽 · ${c.title} | 카탈로그 도서관`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, cur]);

  useEffect(() => () => (document.title = '카탈로그 도서관'), []);

  const goto = useCallback((n) => setPage(Math.min(Math.max(1, n), total)), [total]);
  const next = useCallback(() => goto(cur + 1), [goto, cur]);
  const prev = useCallback(() => goto(cur - 1), [goto, cur]);
  const zoomBy = useCallback((dir) => {
    setZoom((z) => {
      const i = ZOOM_STEPS.findIndex((s) => s >= z - 0.001);
      const ni = Math.min(Math.max(0, (i < 0 ? ZOOM_STEPS.length - 1 : i) + dir), ZOOM_STEPS.length - 1);
      return ZOOM_STEPS[ni];
    });
  }, []);
  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen();
    else rootRef.current?.requestFullscreen?.();
  }, []);

  useEffect(() => {
    const on = () => setIsFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', on);
    return () => document.removeEventListener('fullscreenchange', on);
  }, []);

  /* 단축키 */
  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.('input, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (k === 'ArrowRight' || k === 'PageDown' || (k === ' ' && !e.shiftKey)) next();
      else if (k === 'ArrowLeft' || k === 'PageUp' || (k === ' ' && e.shiftKey)) prev();
      else if (k === 'Home') goto(1);
      else if (k === 'End') goto(total);
      else if (k === '+' || k === '=') zoomBy(1);
      else if (k === '-') zoomBy(-1);
      else if (k === '0') setZoom(1);
      else if (k === 't' || k === 'T') setShowThumbs((v) => !v);
      else if (k === 'f' || k === 'F') toggleFull();
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, goto, total, zoomBy, toggleFull]);

  if (!c) {
    return (
      <div className="reader-msg">
        <p>카탈로그를 찾을 수 없어요.</p>
        <button className="btn-primary" onClick={() => go('/')}>
          서가로 돌아가기
        </button>
      </div>
    );
  }

  /* 페이지 표시 크기 계산 (쪽마다 비율이 달라 현재 쪽 기준) */
  const PAD = stage.w < 600 ? 12 : 32;
  const availW = Math.max(100, stage.w - PAD * 2);
  const availH = Math.max(100, stage.h - PAD * 2);
  const fitWidth = fit === 'width' ? availW : Math.min(availW, availH * aspectOf(cur));
  const pageWidth = Math.round(fitWidth * zoom);

  const onTouchStart = (e) => {
    const t = e.touches[0];
    touch.current = e.touches.length === 1 ? { x: t.clientX, y: t.clientY } : null;
  };
  const onTouchEnd = (e) => {
    if (!touch.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.current.x;
    const dy = t.clientY - touch.current.y;
    touch.current = null;
    const el = stageRef.current;
    const scrollableX = el && el.scrollWidth > el.clientWidth + 2;
    if (!scrollableX && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) (dx < 0 ? next : prev)();
  };

  const meta = [c.year && `${c.year}${c.season ? ' ' + SEASON_LABEL[c.season] : ''}`, TYPES[c.type], c.platform]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className={`reader ${showThumbs ? 'with-thumbs' : ''}`} ref={rootRef}>
      <header className="toolbar">
        <div className="tb-left">
          <button className="icon-btn" onClick={() => go('/')} title="서가로" aria-label="서가로 돌아가기">
            <Icon name="back" />
          </button>
          <div className="tb-title">
            <strong>{c.title}</strong>
            <span>{meta}</span>
          </div>
        </div>

        <div className="tb-center">
          <button className="icon-btn" onClick={prev} disabled={cur <= 1} aria-label="이전 페이지">
            <Icon name="prev" />
          </button>
          <form
            className="page-box"
            onSubmit={(e) => {
              e.preventDefault();
              goto(Number(pageInput) || 1);
              e.currentTarget.querySelector('input').blur();
            }}
          >
            <input
              inputMode="numeric"
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value.replace(/\D/g, ''))}
              onFocus={(e) => e.target.select()}
              onBlur={() => setPageInput(String(cur))}
              aria-label="페이지 번호"
            />
            <span>/ {total}</span>
          </form>
          <button className="icon-btn" onClick={next} disabled={cur >= total} aria-label="다음 페이지">
            <Icon name="next" />
          </button>
        </div>

        <div className="tb-right">
          <div className="zoom-group">
            <button className="icon-btn" onClick={() => zoomBy(-1)} aria-label="축소" title="축소 (−)">
              <Icon name="minus" />
            </button>
            <button className="zoom-val" onClick={() => setZoom(1)} title="맞춤 (0)">
              {Math.round(zoom * 100)}%
            </button>
            <button className="icon-btn" onClick={() => zoomBy(1)} aria-label="확대" title="확대 (+)">
              <Icon name="plus" />
            </button>
          </div>
          <button
            className="icon-btn hide-sm"
            onClick={() => {
              setFit((f) => (f === 'page' ? 'width' : 'page'));
              setZoom(1);
            }}
            title={fit === 'page' ? '너비에 맞춤' : '쪽 전체 보기'}
            aria-label={fit === 'page' ? '너비에 맞춤' : '쪽 전체 보기'}
          >
            <Icon name={fit === 'page' ? 'fitW' : 'fitP'} />
          </button>
          <button
            className={`icon-btn ${showThumbs ? 'on' : ''}`}
            onClick={() => setShowThumbs((v) => !v)}
            title="썸네일 (T)"
            aria-pressed={showThumbs}
            aria-label="썸네일 목록"
          >
            <Icon name="thumbs" />
          </button>
          <button className="icon-btn hide-sm" onClick={toggleFull} title="전체 화면 (F)" aria-label="전체 화면">
            <Icon name={isFull ? 'exitFull' : 'full'} />
          </button>
          <a className="icon-btn" href={c.pdf} download={`${c.title}.pdf`} title={`PDF 내려받기 (${c.sizeMB}MB)`} aria-label="PDF 내려받기">
            <Icon name="download" />
          </a>
          <a className="icon-btn hide-sm" href={c.sourceUrl} target="_blank" rel="noreferrer" title="닌텐도 공식 페이지에서 보기" aria-label="원본 페이지">
            <Icon name="external" />
          </a>
        </div>
      </header>

      <div className="reader-body">
        {showThumbs && (
          <aside className="thumbs" ref={thumbsRef} aria-label="페이지 목록">
            {doc &&
              Array.from({ length: total }, (_, i) => i + 1).map((num) => (
                <Thumb
                  key={num}
                  doc={doc}
                  num={num}
                  aspect={aspectOf(num)}
                  active={num === cur}
                  onPick={(p) => {
                    goto(p);
                    if (window.innerWidth < 700) setShowThumbs(false);
                  }}
                  rootRef={thumbsRef}
                />
              ))}
          </aside>
        )}

        <main className="stage" ref={stageRef} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
          {error ? (
            <div className="reader-msg">
              <p>PDF를 불러오지 못했어요.</p>
              <code>{error}</code>
            </div>
          ) : !doc ? (
            <div className="reader-msg">
              <div className="spinner" />
              <p>
                {c.title} 불러오는 중… {loadPct > 0 && loadPct < 1 ? `${Math.round(loadPct * 100)}%` : ''}
              </p>
            </div>
          ) : (
            <div className="stage-inner" style={{ padding: PAD }}>
              <div className="sheet">
                <PageCanvas key={cur} doc={doc} num={cur} width={pageWidth} aspect={aspectOf(cur)} />
              </div>
            </div>
          )}
        </main>

        {doc && (
          <>
            <button className="nav-edge left" onClick={prev} disabled={cur <= 1} aria-label="이전 페이지">
              <Icon name="prev" />
            </button>
            <button className="nav-edge right" onClick={next} disabled={cur >= total} aria-label="다음 페이지">
              <Icon name="next" />
            </button>
          </>
        )}
      </div>

      <div className="read-progress" aria-hidden="true">
        <span style={{ width: `${(cur / total) * 100}%` }} />
      </div>
      <span className="sr-only" aria-live="polite">
        {cur}쪽 / 전체 {total}쪽
      </span>
    </div>
  );
}
