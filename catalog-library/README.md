# 카탈로그 도서관

닌텐도 코리아 공식 카탈로그 15권을 서가처럼 둘러보고 웹에서 바로 읽는 React + Vite 사이트.

## 실행

```bash
npm install
npm run dev        # 개발 서버
npm run build      # dist/ 생성
npm run preview    # 빌드 결과 확인
```

## 구조

| 경로 | 내용 |
|---|---|
| `src/catalogs.js` | 카탈로그 목록(제목·연도·종류·원본 링크). 새 카탈로그는 여기에 추가 |
| `src/Library.jsx` | 서가 화면: 검색, 기종/종류 필터, 정렬, 이어 읽기 |
| `src/Reader.jsx` | 읽기 화면: pdf.js로 쪽 단위 렌더링, 썸네일, 확대/축소, 전체 화면 |
| `src/pdf.js` | pdf.js 설정 (Range 요청으로 필요한 부분만 받음) |
| `scripts/prepare_assets.py` | 상위 폴더 PDF → `public/pdfs/` 복사, 표지 이미지·쪽 크기 정보 생성 |
| `public/pdfs/`, `public/covers/` | 배포되는 PDF와 표지 |

주소는 해시 방식(`#/read/<slug>?p=3`)이라 서버 리라이트 설정 없이 어느 정적 호스팅에서도 동작하고, 특정 쪽 링크를 공유할 수 있다.

## 카탈로그 추가

1. 상위 폴더에 `16_이름.pdf` 저장
2. `scripts/prepare_assets.py`의 `SLUGS`에 `"16": "slug"` 추가
3. `src/catalogs.js`의 `RAW`에 항목 추가 (같은 slug)
4. `pip install pymupdf` 후 `npm run prepare-assets`

## 배포 시 주의: 파일 크기

PDF 합계 약 550MB, 가장 큰 파일 약 56MB.

- **Netlify, GitHub Pages**: 그대로 배포 가능 (GitHub은 50MB 초과 파일에 경고만 표시, 한도는 100MB).
- **Cloudflare Pages**: 파일당 25MiB 제한으로 6개 PDF가 올라가지 않음 → PDF는 R2 등에 올리고 `.env`에 `VITE_PDF_BASE=https://.../` 지정 (해당 버킷에 CORS 허용 필요).
- **Vercel** 등 다른 호스팅: 배포 전 파일 크기/용량 제한을 확인.

PDF는 Range 요청으로 보이는 쪽만 받아오므로 56MB 파일도 첫 쪽이 금방 뜬다 (호스팅이 Range 요청을 지원해야 함, 대부분 지원).

## 저작권

카탈로그의 저작권은 Nintendo에 있다. 공개 배포 전 이용 범위를 확인할 것.
