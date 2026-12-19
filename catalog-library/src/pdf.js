import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/** Range 요청으로 필요한 부분만 받아오도록 설정 (대용량 PDF 대비) */
export function openPdf(url) {
  return pdfjs.getDocument({
    url,
    disableAutoFetch: true,
    rangeChunkSize: 1 << 20,
  });
}

