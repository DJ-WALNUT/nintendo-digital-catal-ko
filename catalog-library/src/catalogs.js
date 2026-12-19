import pages from './generated/pages.json';

const PDF_BASE = import.meta.env.VITE_PDF_BASE || './pdfs/';
const SOURCE = 'https://www.nintendo.com/kr/pdf/';

export const TYPES = {
  guide: '입문 가이드',
  lineup: '라인업 책자',
  magazine: 'Nintendo Magazine',
  catalog: '종합 카탈로그',
};

export const SEASON_LABEL = {
  spring: '봄',
  summer: '여름',
  fall: '가을',
  winter: '겨울',
  special: '특별호',
};

// no: 발행 순서 (오래된 것 → 최신)
const RAW = [
  { no: 1, slug: 'first-meet-switch', title: '처음 만나는 Nintendo Switch', type: 'guide', platform: 'Switch', year: null, tagline: 'Nintendo Switch 기종과 기본 기능을 소개하는 입문 책자', source: 'first_meet.html' },
  { no: 2, slug: 'animal-crossing-starter', title: '처음 시작하는 모여봐요 동물의 숲', type: 'guide', platform: 'Switch', year: null, tagline: '모여봐요 동물의 숲을 처음 시작하는 분을 위한 안내 리플릿', source: '%EC%B2%98%EC%9D%8C_%EC%8B%9C%EC%9E%91%ED%95%98%EB%8A%94_%EB%AA%A8%EC%97%AC%EB%B4%90%EC%9A%94%EB%8F%99%EB%AC%BC%EC%9D%98%EC%88%B2.pdf' },
  { no: 3, slug: 'lineup-2022-summer', title: 'Nintendo Switch 라인업 2022 여름', type: 'lineup', platform: 'Switch', year: 2022, season: 'summer', tagline: 'Nintendo Switch Sports 표지', source: 'NintendoSwitch_lineup_brochure_web_2022_summer.pdf' },
  { no: 4, slug: 'lineup-2022-fall', title: 'Nintendo Switch 라인업 2022 가을', type: 'lineup', platform: 'Switch', year: 2022, season: 'fall', tagline: '스플래툰 3 표지', source: 'NintendoSwitch_lineup_brochure_web_2022_fall.pdf' },
  { no: 5, slug: 'lineup-2022-winter', title: 'Nintendo Switch 라인업 2022 겨울', type: 'lineup', platform: 'Switch', year: 2022, season: 'winter', tagline: 'Happy Holidays 표지', source: 'NintendoSwitch_lineup_brochure_web_2022_winter.pdf' },
  { no: 6, slug: 'lineup-2023-spring', title: 'Nintendo Switch 라인업 2023 봄', type: 'lineup', platform: 'Switch', year: 2023, season: 'spring', tagline: '별의 커비 Wii 디럭스 표지', source: 'nintendo-switchLineup_2023_spring.html' },
  { no: 7, slug: 'lineup-2023-summer', title: 'Nintendo Switch 라인업 2023 여름', type: 'lineup', platform: 'Switch', year: 2023, season: 'summer', tagline: '젤다의 전설 티어스 오브 더 킹덤 표지', source: 'nintendo-switchLineup_2023_summer.html' },
  { no: 8, slug: 'lineup-2023-autumn', title: 'Nintendo Switch 라인업 2023 가을', type: 'lineup', platform: 'Switch', year: 2023, season: 'fall', tagline: '슈퍼 마리오브라더스 원더 표지', source: 'nintendo-switchLineup_2023_autumn.html' },
  { no: 9, slug: 'magazine-2023-winter', title: 'Nintendo Magazine 2023 겨울', type: 'magazine', platform: 'Switch', year: 2023, season: 'winter', tagline: 'Nintendo Switch로 꾸미는 겨울', source: '2023_winter/' },
  { no: 10, slug: 'magazine-2024-summer', title: 'Nintendo Magazine 2024 여름', type: 'magazine', platform: 'Switch', year: 2024, season: 'summer', tagline: '여름의 Nintendo Switch 화려하게 소개', source: '2024_summer/' },
  { no: 11, slug: 'magazine-2024-winter', title: 'Nintendo Magazine 2024 겨울', type: 'magazine', platform: 'Switch', year: 2024, season: 'winter', tagline: 'Nintendo Switch로 따뜻한 겨울나기', source: '2024_winter/' },
  { no: 12, slug: 'switch2-catalog', title: 'Nintendo Switch 2 카탈로그', type: 'catalog', platform: 'Switch 2', year: 2025, tagline: 'Nintendo Switch 2 본체와 소프트웨어 소개', source: 'nintendo_switch2_catalog/' },
  { no: 13, slug: 'magazine-2025-special', title: 'Nintendo Magazine 2025 특별호', type: 'magazine', platform: 'Switch 2', year: 2025, season: 'special', tagline: 'Nintendo Switch 2 특별호', source: '2025_special/' },
  { no: 14, slug: 'lineup-2026-summer', title: '소프트웨어 라인업 2026 여름', type: 'catalog', platform: 'Switch 2', year: 2026, season: 'summer', tagline: '종합 카탈로그 2026 여름', source: '2026_summer/' },
  { no: 15, slug: 'lineup-2026-winter', title: '소프트웨어 라인업 2026 겨울', type: 'catalog', platform: 'Switch 2', year: 2026, season: 'winter', tagline: '종합 카탈로그 2026 겨울', source: '2026_winter/' },
];

export const CATALOGS = RAW.map((c) => {
  const p = pages[c.slug] || {};
  return {
    ...c,
    pages: p.pages,
    sizeMB: p.sizeMB,
    sizes: p.sizes,
    aspect: p.width && p.height ? p.width / p.height : 0.71,
    pdf: `${PDF_BASE}${c.slug}.pdf`,
    cover: `./covers/${c.slug}.jpg`,
    sourceUrl: SOURCE + c.source,
  };
});

export const bySlug = (slug) => CATALOGS.find((c) => c.slug === slug);
