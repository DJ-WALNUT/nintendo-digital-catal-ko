import { useEffect, useState } from 'react';
/* ---------- 해시 라우팅: #/  ·  #/read/<slug>?p=3 ---------- */
function parseHash() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const [path, query = ''] = raw.split('?');
  const params = new URLSearchParams(query);
  const m = path.match(/^\/read\/([\w-]+)/);
  if (m) return { view: 'read', slug: m[1], page: Number(params.get('p')) || null };
  return { view: 'library' };
}

export function useRoute() {
  const [route, setRoute] = useState(parseHash);
  useEffect(() => {
    const on = () => setRoute(parseHash());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return route;
}

export const go = (hash) => {
  window.location.hash = hash;
};

/** 히스토리를 쌓지 않고 현재 페이지 번호만 주소에 반영 */
export function replacePageInHash(slug, page) {
  const url = `${window.location.pathname}${window.location.search}#/read/${slug}?p=${page}`;
  window.history.replaceState(null, '', url);
}

/* ---------- 읽기 기록 (브라우저에만 저장) ---------- */
const KEY = 'catalog-library:progress';

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

export function getProgress() {
  return readAll();
}

export function saveProgress(slug, page, total) {
  try {
    const all = readAll();
    all[slug] = { page, total, at: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* 저장 불가 환경은 무시 */
  }
}

export function clearProgress(slug) {
  try {
    const all = readAll();
    delete all[slug];
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* noop */
  }
}
