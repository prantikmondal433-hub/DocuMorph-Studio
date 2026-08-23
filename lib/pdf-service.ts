import { PDFDocument } from "pdf-lib";

// Types
export interface PdfMetadata {
  fileName: string;
  fileSizeBytes: number;
  pageCount: number;
  pageThumbnails: string[]; // Base64 or object URL of thumbnails
  width: number;
  height: number;
  rawBlob: Blob;
  rawArrayBuffer: ArrayBuffer;
}

export interface RenderPageResult {
  pageNumber: number;
  blob: Blob;
  dataUrl: string;
  width: number;
  height: number;
  fileSizeBytes: number;
}

export interface PdfCompressionOptions {
  targetSizeBytes?: number; // e.g. 500 * 1024
  targetQuality?: number; // 0.1 to 1.0
  scaleFactor?: number; // e.g. 0.8, 1.0, 1.5
  removeMetadata?: boolean;
}

export interface PdfCompressionResult {
  blob: Blob;
  fileSizeBytes: number;
  originalSizeBytes: number;
  pageCount: number;
  thumbnailUrl: string;
}

// Dynamically load and configure pdfjs-dist on client side
let pdfjsLibInstance: any = null;

export async function getPdfJs(): Promise<any> {
  if (typeof window === "undefined") {
    throw new Error("PDF processing is only supported in browser environments.");
  }

  if (!pdfjsLibInstance) {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
    pdfjsLibInstance = pdfjs;
  }

  return pdfjsLibInstance;
}

async function getFreshBuffer(source: Blob | ArrayBuffer | File): Promise<ArrayBuffer> {
  if (source && typeof (source as any).arrayBuffer === "function") {
    return await (source as Blob).arrayBuffer();
  }
  if (source instanceof ArrayBuffer) {
    if (source.byteLength === 0) {
      throw new Error("PDF buffer was detached. Please re-upload or click Try Demo PDF.");
    }
    return source.slice(0);
  }
  throw new Error("Invalid PDF source.");
}

/**
 * Loads a PDF file and extracts metadata, page count, and page 1 preview.
 */
export async function loadPdfMetadata(
  file: File,
  onProgress?: (msg: string) => void
): Promise<PdfMetadata> {
  const pdfjs = await getPdfJs();
  onProgress?.("Reading file buffer...");
  const arrayBuffer = await file.arrayBuffer();

  onProgress?.("Parsing PDF structure...");
  // Pass a cloned slice so the original ArrayBuffer remains valid
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(arrayBuffer.slice(0)),
    cMapUrl: "https://unpkg.com/pdfjs-dist@4.10.38/cmaps/",
    cMapPacked: true,
  });

  const pdfDoc = await loadingTask.promise;
  const pageCount = pdfDoc.numPages;

  onProgress?.("Generating preview thumbnail...");
  const firstPage = await pdfDoc.getPage(1);
  const baseViewport = firstPage.getViewport({ scale: 1 });
  const thumbScale = Math.min(1.0, 300 / baseViewport.width);
  const thumbViewport = firstPage.getViewport({ scale: thumbScale });

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  canvas.width = Math.floor(thumbViewport.width);
  canvas.height = Math.floor(thumbViewport.height);

  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    await firstPage.render({
      canvasContext: ctx,
      viewport: thumbViewport,
    }).promise;
  }

  const thumbUrl = canvas.toDataURL("image/jpeg", 0.85);

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    pageCount,
    pageThumbnails: [thumbUrl],
    width: Math.round(baseViewport.width),
    height: Math.round(baseViewport.height),
    rawBlob: file,
    rawArrayBuffer: arrayBuffer,
  };
}

/**
 * Renders specific pages of a PDF as high-resolution JPG or PNG images.
 */
export async function renderPdfPages(
  source: Blob | ArrayBuffer,
  options: {
    pageIndices: number[]; // 1-indexed (e.g. [1, 2, 3])
    scale: number; // 1, 2, 3 or custom
    format: "image/jpeg" | "image/png";
    quality: number; // 0.1 - 1.0 (for jpeg)
    onPageProgress?: (current: number, total: number, pageNumber: number) => void;
  }
): Promise<RenderPageResult[]> {
  const pdfjs = await getPdfJs();
  const freshBuffer = await getFreshBuffer(source);

  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(freshBuffer),
    cMapUrl: "https://unpkg.com/pdfjs-dist@4.10.38/cmaps/",
    cMapPacked: true,
  });

  const pdfDoc = await loadingTask.promise;
  const results: RenderPageResult[] = [];
  const total = options.pageIndices.length;

  for (let i = 0; i < total; i++) {
    const pageNum = options.pageIndices[i];
    if (pageNum < 1 || pageNum > pdfDoc.numPages) continue;

    options.onPageProgress?.(i + 1, total, pageNum);

    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: options.scale });

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext("2d");

    if (!ctx) throw new Error("Could not initialize 2D canvas context");

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";

    // Fill white background in case page has transparency
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvasContext: ctx,
      viewport,
    }).promise;

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error(`Failed to render page ${pageNum} to blob`));
        },
        options.format,
        options.quality
      );
    });

    const dataUrl = canvas.toDataURL(options.format, options.quality);

    results.push({
      pageNumber: pageNum,
      blob,
      dataUrl,
      width: canvas.width,
      height: canvas.height,
      fileSizeBytes: blob.size,
    });
  }

  return results;
}

/**
 * Compresses a PDF to meet target size requirements.
 * Employs structural optimization + stream downsampling if needed to match target KB/MB.
 */
export async function compressPdf(
  source: Blob | ArrayBuffer,
  options: {
    targetSizeBytes?: number;
    quality?: number; // 0.1 to 1.0
    scale?: number; // 0.5 to 2.0
    onProgress?: (status: string, percent: number) => void;
  }
): Promise<PdfCompressionResult> {
  const pdfjs = await getPdfJs();
  const freshBuffer = await getFreshBuffer(source);
  const originalSize = freshBuffer.byteLength;

  options.onProgress?.("Analyzing PDF structure...", 10);
  const pdfDoc = await pdfjs.getDocument({
    data: new Uint8Array(freshBuffer),
    cMapUrl: "https://unpkg.com/pdfjs-dist@4.10.38/cmaps/",
    cMapPacked: true,
  }).promise;

  const numPages = pdfDoc.numPages;

  // Determine compression parameters based on target size vs original size
  let renderScale = options.scale || 1.2;
  let imgQuality = options.quality || 0.75;

  if (options.targetSizeBytes && options.targetSizeBytes < originalSize) {
    const ratio = options.targetSizeBytes / originalSize;
    if (ratio < 0.25) {
      renderScale = 0.85;
      imgQuality = 0.45;
    } else if (ratio < 0.5) {
      renderScale = 1.0;
      imgQuality = 0.6;
    } else if (ratio < 0.75) {
      renderScale = 1.2;
      imgQuality = 0.72;
    }
  }

  options.onProgress?.("Re-encoding PDF document...", 25);
  const newPdfDoc = await PDFDocument.create();

  let firstPageThumb = "";

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const progressPercent = 25 + Math.round((pageNum / numPages) * 60);
    options.onProgress?.(`Compressing page ${pageNum} of ${numPages}...`, progressPercent);

    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale: renderScale });
    const originalViewport = page.getViewport({ scale: 1 });

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext("2d");

    if (ctx) {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      await page.render({
        canvasContext: ctx,
        viewport,
      }).promise;

      const jpgDataUrl = canvas.toDataURL("image/jpeg", imgQuality);
      if (pageNum === 1) {
        firstPageThumb = jpgDataUrl;
      }

      // Convert data URL to bytes
      const base64Data = jpgDataUrl.split(",")[1];
      const binaryString = window.atob(base64Data);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let k = 0; k < len; k++) {
        bytes[k] = binaryString.charCodeAt(k);
      }

      const embeddedImage = await newPdfDoc.embedJpg(bytes);
      const newPage = newPdfDoc.addPage([originalViewport.width, originalViewport.height]);
      newPage.drawImage(embeddedImage, {
        x: 0,
        y: 0,
        width: originalViewport.width,
        height: originalViewport.height,
      });
    }
  }

  options.onProgress?.("Finalizing compressed PDF...", 92);
  const pdfBytes = await newPdfDoc.save({ useObjectStreams: true });
  const blob = new Blob([pdfBytes as any], { type: "application/pdf" });

  options.onProgress?.("Compression complete!", 100);

  return {
    blob,
    fileSizeBytes: blob.size,
    originalSizeBytes: originalSize,
    pageCount: numPages,
    thumbnailUrl: firstPageThumb,
  };
}
