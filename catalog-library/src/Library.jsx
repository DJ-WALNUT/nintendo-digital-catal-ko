import { useMemo, useState } from 'react';
import { CATALOGS, TYPES, SEASON_LABEL } from './catalogs.js';
import { getProgress, clearProgress, go } from './lib.js';

const PLATFORMS = ['전체', 'Switch', 'Switch 2'];
const TYPE_FILTERS = [['all', '전체'], ...Object.entries(TYPES)];

function metaLine(c) {
  const parts = [];
  if (c.year) parts.push(`${c.year}${c.season ? ' ' + SEASON_LABEL[c.season] : ''}`);
  parts.push(TYPES[c.type]);
  if (c.pages) parts.push(`${c.pages}쪽`);
  // 항목 단위로 묶어 '2024 겨울 · Nintendo / Magazine'처럼 중간에서 끊기지 않게 함
  return parts.map((t, i) => (
    <span key={i}>
      <span className="meta-part">
        {t}
        {i < parts.length - 1 && ' ·'}
      </span>{' '}
    </span>
  ));
}

function Book({ c, progress }) {
  const pct = progress ? Math.round((progress.page / (progress.total || c.pages || 1)) * 100) : 0;
  return (
    <button
      className="book"
      style={{ '--ar': c.aspect }}
      onClick={() => go(`/read/${c.slug}${progress ? `?p=${progress.page}` : ''}`)}
    >
      <div className="book-cover">
        <img src={c.cover} alt="" loading="lazy" />
        <span className={`badge badge-${c.platform === 'Switch 2' ? 's2' : 's1'}`}>{c.platform}</span>
        {progress && (
          <span className="book-progress" aria-label={`${pct}% 읽음`}>
            <span style={{ width: `${pct}%` }} />
          </span>
        )}
      </div>
      <div className="plank-seg" aria-hidden="true" />
      <div className="book-info">
        <h3>{c.title}</h3>
        <p>{metaLine(c)}</p>
      </div>
    </button>
  );
}

export default function Library() {
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState('전체');
  const [type, setType] = useState('all');
  const [newestFirst, setNewestFirst] = useState(true);
  const [progress, setProgress] = useState(getProgress);

  const recent = useMemo(
    () =>
      Object.entries(progress)
        .map(([slug, p]) => ({ c: CATALOGS.find((x) => x.slug === slug), p }))
        .filter((x) => x.c)
        .sort((a, b) => b.p.at - a.p.at)
        .slice(0, 4),
    [progress],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return CATALOGS.filter(
      (c) =>
        (platform === '전체' || c.platform === platform) &&
        (type === 'all' || c.type === type) &&
        (!q ||
          [c.title, c.tagline, TYPES[c.type], c.platform, c.year, SEASON_LABEL[c.season]]
            .join(' ')
            .toLowerCase()
            .includes(q)),
    );
  }, [query, platform, type]);

  const shelves = useMemo(() => {
    const groups = new Map();
    for (const c of filtered) {
      const key = c.year ?? 'guide';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(c);
    }
    const dir = newestFirst ? -1 : 1;
    const keys = [...groups.keys()].sort((a, b) => {
      if (a === 'guide') return 1;
      if (b === 'guide') return -1;
      return (a - b) * dir;
    });
    return keys.map((k) => ({
      key: k,
      label: k === 'guide' ? '입문 가이드' : `${k}`,
      items: groups.get(k).sort((a, b) => (a.no - b.no) * dir),
    }));
  }, [filtered, newestFirst]);

  const totalPages = CATALOGS.reduce((s, c) => s + (c.pages || 0), 0);

  return (
    <div className="library">
      <header className="hero">
        <div className="hero-inner">
          <p className="eyebrow">Nintendo Catalogue Archive</p>
          <h1>카탈로그 도서관</h1>
          <p className="hero-sub">
            닌텐도 코리아가 공개해 온 공식 카탈로그와 매거진을 한 서가에 모았습니다.
            <br />
            <strong>{CATALOGS.length}권</strong> · <strong>{totalPages.toLocaleString()}쪽</strong> · 2022 – 2026
          </p>
        </div>
      </header>

      <main className="wrap">
        {recent.length > 0 && (
          <section className="continue">
            <h2 className="section-title">이어 읽기</h2>
            <div className="continue-list">
              {recent.map(({ c, p }) => (
                <div key={c.slug} className="continue-item">
                  <button className="continue-main" onClick={() => go(`/read/${c.slug}?p=${p.page}`)}>
                    <img src={c.cover} alt="" />
                    <span className="continue-text">
                      <strong>{c.title}</strong>
                      <span>
                        {p.page} / {p.total || c.pages}쪽
                      </span>
                      <span className="bar">
                        <span style={{ width: `${(p.page / (p.total || c.pages)) * 100}%` }} />
                      </span>
                    </span>
                  </button>
                  <button
                    className="continue-x"
                    title="기록 지우기"
                    aria-label={`${c.title} 읽기 기록 지우기`}
                    onClick={() => {
                      clearProgress(c.slug);
                      setProgress(getProgress());
                    }}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="controls" aria-label="검색 및 필터">
          <label className="search">
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
            <input
              type="search"
              placeholder="제목, 연도, 계절로 찾기 (예: 2023 겨울, 젤다)"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </label>
          <div className="filter-row">
            <div className="chips" role="group" aria-label="기종">
              {PLATFORMS.map((p) => (
                <button key={p} className={`chip ${platform === p ? 'on' : ''}`} onClick={() => setPlatform(p)}>
                  {p}
                </button>
              ))}
            </div>
            <div className="chips" role="group" aria-label="종류">
              {TYPE_FILTERS.map(([k, l]) => (
                <button key={k} className={`chip ${type === k ? 'on' : ''}`} onClick={() => setType(k)}>
                  {l}
                </button>
              ))}
            </div>
            <button className="sort" onClick={() => setNewestFirst((v) => !v)}>
              {newestFirst ? '최신순 ↓' : '오래된순 ↑'}
            </button>
          </div>
        </section>

        {shelves.length === 0 && <p className="empty">조건에 맞는 카탈로그가 없어요.</p>}

        {shelves.map((s) => (
          <section key={s.key} className="shelf">
            <div className="shelf-head">
              <h2>{s.label}</h2>
              <span>{s.items.length}권</span>
            </div>
            <div className="shelf-row">
              {s.items.map((c) => (
                <Book key={c.slug} c={c} progress={progress[c.slug]} />
              ))}
              <div className="shelf-fill" aria-hidden="true">
                <div className="plank-seg" />
              </div>
            </div>
          </section>
        ))}
      </main>

      <footer className="foot wrap">
        <p>
          비공식 개인 아카이브입니다. 모든 카탈로그의 저작권은 Nintendo에 있으며, 원본은{' '}
          <a href="https://www.nintendo.com/kr/" target="_blank" rel="noreferrer">
            닌텐도 코리아 공식 홈페이지
          </a>
          에서 볼 수 있습니다.
        </p>
        <p className="keys">읽기 화면 단축키: ← → 페이지 · + − 확대/축소 · 0 맞춤 · T 썸네일 · F 전체 화면</p>
      </footer>
    </div>
  );
}
