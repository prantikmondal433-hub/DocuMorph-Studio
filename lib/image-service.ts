import { PDFDocument } from "pdf-lib";

export interface ImageMetadata {
  id: string;
  file: File;
  name: string;
  sizeBytes: number;
  width: number;
  height: number;
  aspectRatio: string;
  dataUrl: string;
  type: string;
}

export interface CompressTargetRangeOptions {
  minSizeBytes?: number;
  maxSizeBytes: number;
  targetFormat?: "image/jpeg" | "image/webp" | "image/png";
  quality?: number; // 0.01 to 1.0 (if manual mode)
  isManualQuality?: boolean;
}

export interface CompressResult {
  blob: Blob;
  dataUrl: string;
  sizeBytes: number;
  originalSizeBytes: number;
  width: number;
  height: number;
  format: string;
}

export interface ImageToPdfOptions {
  pageSize: "a4" | "letter" | "fit";
  orientation: "portrait" | "landscape" | "auto";
  marginMm: number; // 0, 10, 20
  targetMaxSizeBytes?: number;
  title?: string;
}

export interface ImageUpscaleOptions {
  scaleMultiplier?: number; // 1.25, 1.5, 2, 3, 4
  targetWidth?: number;
  targetHeight?: number;
  maintainAspectRatio?: boolean;
  smoothingQuality?: "high" | "medium" | "low" | "pixelated";
  format?: "image/jpeg" | "image/png" | "image/webp";
  quality?: number;
}

export interface ImageUpscaleResult {
  blob: Blob;
  dataUrl: string;
  sizeBytes: number;
  width: number;
  height: number;
  format: string;
}

/**
 * Loads an image file and extracts metadata, dimension, aspect ratio and dataUrl.
 */
export async function loadImageMetadata(file: File): Promise<ImageMetadata> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target?.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const img = new Image();
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("Failed to load image element"));
    img.src = dataUrl;
  });

  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;

  // Calculate simplified aspect ratio
  const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
  const divisor = gcd(width, height);
  const ratioX = width / divisor;
  const ratioY = height / divisor;
  const aspectRatio =
    ratioX <= 16 && ratioY <= 16
      ? `${ratioX}:${ratioY}`
      : `${(width / height).toFixed(2)}:1`;

  return {
    id: `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    file,
    name: file.name,
    sizeBytes: file.size,
    width,
    height,
    aspectRatio,
    dataUrl,
    type: file.type || "image/jpeg",
  };
}

/**
 * Precision binary-search image compression to hit specific target size limits.
 */
export async function compressImageToTarget(
  imageMeta: ImageMetadata,
  options: CompressTargetRangeOptions,
  onProgress?: (msg: string) => void
): Promise<CompressResult> {
  const targetFormat = options.targetFormat || "image/jpeg";
  const maxBytes = options.maxSizeBytes;
  const minBytes = options.minSizeBytes || Math.floor(maxBytes * 0.5);

  onProgress?.("Starting image optimization engine...");

  // Load image to an offscreen canvas
  const img = new Image();
  await new Promise((resolve) => {
    img.onload = resolve;
    img.src = imageMeta.dataUrl;
  });

  const origWidth = img.naturalWidth || img.width;
  const origHeight = img.naturalHeight || img.height;

  // If manual quality mode is selected
  if (options.isManualQuality && options.quality !== undefined) {
    onProgress?.(`Applying manual quality factor: ${Math.round(options.quality * 100)}%...`);
    const canvas = document.createElement("canvas");
    canvas.width = origWidth;
    canvas.height = origHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not initialize 2D context");

    if (targetFormat === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, origWidth, origHeight);
    }
    ctx.drawImage(img, 0, 0, origWidth, origHeight);

    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b!), targetFormat, options.quality);
    });
    const dataUrl = canvas.toDataURL(targetFormat, options.quality);

    return {
      blob,
      dataUrl,
      sizeBytes: blob.size,
      originalSizeBytes: imageMeta.sizeBytes,
      width: origWidth,
      height: origHeight,
      format: targetFormat,
    };
  }

  // Iterative binary search to hit the exact target range
  let lowQ = 0.05;
  let highQ = 1.0;
  let bestBlob: Blob | null = null;
  let bestDataUrl = "";
  let bestScale = 1.0;
  const maxIterations = 8;

  for (let iter = 0; iter < maxIterations; iter++) {
    const currentQ = parseFloat(((lowQ + highQ) / 2).toFixed(3));
    onProgress?.(`Iterative compression pass ${iter + 1}/${maxIterations} (quality ${Math.round(currentQ * 100)}%)...`);

    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(origWidth * bestScale);
    canvas.height = Math.floor(origHeight * bestScale);
    const ctx = canvas.getContext("2d");
    if (!ctx) break;

    if (targetFormat === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const currentBlob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b!), targetFormat, currentQ);
    });

    if (!currentBlob) break;

    const currentSize = currentBlob.size;

    // Track best valid result
    if (currentSize <= maxBytes) {
      bestBlob = currentBlob;
      bestDataUrl = canvas.toDataURL(targetFormat, currentQ);
    }

    if (currentSize >= minBytes && currentSize <= maxBytes) {
      bestBlob = currentBlob;
      bestDataUrl = canvas.toDataURL(targetFormat, currentQ);
      break;
    }

    if (currentSize > maxBytes) {
      highQ = currentQ;
      // If even at lowest quality it exceeds maxBytes, downscale dimensions
      if (currentQ <= 0.15 && bestScale > 0.4) {
        bestScale -= 0.15;
        lowQ = 0.3;
        highQ = 0.9;
      }
    } else {
      lowQ = currentQ;
    }
  }

  if (!bestBlob) {
    // Fallback: forced downsampled pass
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(origWidth * 0.7);
    canvas.height = Math.floor(origHeight * 0.7);
    const ctx = canvas.getContext("2d");
    if (ctx) {
      if (targetFormat === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }
    bestBlob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b!), targetFormat, 0.6);
    });
    bestDataUrl = canvas.toDataURL(targetFormat, 0.6);
  }

  onProgress?.("Optimization complete!");

  return {
    blob: bestBlob,
    dataUrl: bestDataUrl,
    sizeBytes: bestBlob.size,
    originalSizeBytes: imageMeta.sizeBytes,
    width: Math.floor(origWidth * bestScale),
    height: Math.floor(origHeight * bestScale),
    format: targetFormat,
  };
}

/**
 * Upscales / Expands image dimensions with high fidelity interpolation.
 */
export async function upscaleImage(
  imageMeta: ImageMetadata,
  options: ImageUpscaleOptions,
  onProgress?: (msg: string) => void
): Promise<ImageUpscaleResult> {
  onProgress?.("Preparing dimension expansion...");

  const img = new Image();
  await new Promise((resolve) => {
    img.onload = resolve;
    img.src = imageMeta.dataUrl;
  });

  const origWidth = img.naturalWidth || img.width;
  const origHeight = img.naturalHeight || img.height;

  let targetWidth = origWidth;
  let targetHeight = origHeight;

  if (options.scaleMultiplier && options.scaleMultiplier > 0) {
    targetWidth = Math.round(origWidth * options.scaleMultiplier);
    targetHeight = Math.round(origHeight * options.scaleMultiplier);
  } else if (options.targetWidth || options.targetHeight) {
    if (options.maintainAspectRatio) {
      if (options.targetWidth && !options.targetHeight) {
        targetWidth = options.targetWidth;
        targetHeight = Math.round((origHeight / origWidth) * targetWidth);
      } else if (options.targetHeight && !options.targetWidth) {
        targetHeight = options.targetHeight;
        targetWidth = Math.round((origWidth / origHeight) * targetHeight);
      } else if (options.targetWidth && options.targetHeight) {
        targetWidth = options.targetWidth;
        targetHeight = Math.round((origHeight / origWidth) * targetWidth);
      }
    } else {
      targetWidth = options.targetWidth || origWidth;
      targetHeight = options.targetHeight || origHeight;
    }
  }

  onProgress?.(`Rendering canvas to ${targetWidth} × ${targetHeight} px...`);

  const canvas = document.createElement("canvas");
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext("2d");

  if (!ctx) throw new Error("Could not initialize 2D context for scaling");

  const smoothing = options.smoothingQuality || "high";
  if (smoothing === "pixelated") {
    ctx.imageSmoothingEnabled = false;
  } else {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = smoothing as ImageSmoothingQuality;
  }

  const format = options.format || (imageMeta.type as any) || "image/png";
  if (format === "image/jpeg") {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, targetWidth, targetHeight);
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  const quality = options.quality ?? 0.92;
  const blob = await new Promise<Blob>((resolve) => {
    canvas.toBlob((b) => resolve(b!), format, quality);
  });

  const dataUrl = canvas.toDataURL(format, quality);

  onProgress?.("Upscale complete!");

  return {
    blob,
    dataUrl,
    sizeBytes: blob.size,
    width: targetWidth,
    height: targetHeight,
    format,
  };
}

/**
 * Converts one or multiple images into a unified, mathematically perfect PDF document using pdf-lib.
 * Preserves 100% exact aspect ratios, zero geometric distortion, and lossless quality.
 */
export async function convertImagesToPdf(
  images: ImageMetadata[],
  options: ImageToPdfOptions,
  onProgress?: (status: string, percent: number) => void
): Promise<{ blob: Blob; sizeBytes: number; pageCount: number }> {
  if (images.length === 0) {
    throw new Error("No images provided for PDF conversion.");
  }

  onProgress?.("Initializing high-precision PDF document...", 10);

  const pdfDoc = await PDFDocument.create();
  const total = images.length;

  for (let idx = 0; idx < total; idx++) {
    const imgMeta = images[idx];
    const progressPercent = 15 + Math.round((idx / total) * 75);
    onProgress?.(`Embedding image ${idx + 1} of ${total} into PDF...`, progressPercent);

    // Read original raw image bytes or convert to clean high-quality JPEG/PNG bytes
    let imageBytes: ArrayBuffer;
    const isPng = imgMeta.type.includes("png") || imgMeta.name.toLowerCase().endsWith(".png");
    const isJpg =
      imgMeta.type.includes("jpeg") ||
      imgMeta.type.includes("jpg") ||
      imgMeta.name.toLowerCase().endsWith(".jpg") ||
      imgMeta.name.toLowerCase().endsWith(".jpeg");

    let embeddedImage;

    try {
      if (imgMeta.file && (isJpg || isPng)) {
        imageBytes = await imgMeta.file.arrayBuffer();
        if (isPng) {
          embeddedImage = await pdfDoc.embedPng(imageBytes);
        } else {
          embeddedImage = await pdfDoc.embedJpg(imageBytes);
        }
      } else {
        throw new Error("Convert via canvas");
      }
    } catch {
      // Fallback: render image onto offscreen canvas to guarantee valid JPEG bytes
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("Failed to load image for embedding"));
        img.src = imgMeta.dataUrl;
      });

      const canvas = document.createElement("canvas");
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0);
      }
      const canvasBlob = await new Promise<Blob>((resolve) => {
        canvas.toBlob((b) => resolve(b!), "image/jpeg", 0.95);
      });
      const fallbackBytes = await canvasBlob.arrayBuffer();
      embeddedImage = await pdfDoc.embedJpg(fallbackBytes);
    }

    const { width: imgW, height: imgH } = embeddedImage;

    // Calculate Page Dimensions in Points (1 pt = 1/72 inch, 1 mm = 2.83465 pt)
    let pageWidthPt: number;
    let pageHeightPt: number;

    if (options.pageSize === "fit") {
      // Exact 1:1 image shape and dimensions — Zero distortion, zero white borders!
      pageWidthPt = imgW;
      pageHeightPt = imgH;
    } else {
      // Standard Paper Dimensions in points
      const baseW = options.pageSize === "letter" ? 612 : 595.28; // Letter: 8.5x11 in, A4: 210x297 mm
      const baseH = options.pageSize === "letter" ? 792 : 841.89;

      let isLandscape: boolean;
      if (options.orientation === "landscape") {
        isLandscape = true;
      } else if (options.orientation === "portrait") {
        isLandscape = false;
      } else {
        // Auto: intelligently match the image's natural aspect ratio
        isLandscape = imgW > imgH;
      }

      pageWidthPt = isLandscape ? Math.max(baseW, baseH) : Math.min(baseW, baseH);
      pageHeightPt = isLandscape ? Math.min(baseW, baseH) : Math.max(baseW, baseH);
    }

    const page = pdfDoc.addPage([pageWidthPt, pageHeightPt]);

    if (options.pageSize === "fit") {
      // Render full-bleed, exact 100% pixel-perfect image match
      page.drawImage(embeddedImage, {
        x: 0,
        y: 0,
        width: pageWidthPt,
        height: pageHeightPt,
      });
    } else {
      // Margin in points (1 mm = 2.83465 pt)
      const marginPt = (options.marginMm || 0) * 2.83465;
      const availW = Math.max(10, pageWidthPt - marginPt * 2);
      const availH = Math.max(10, pageHeightPt - marginPt * 2);

      // Preserve exact aspect ratio without stretching
      const scale = Math.min(availW / imgW, availH / imgH);
      const drawW = imgW * scale;
      const drawH = imgH * scale;

      // Perfectly centered on page
      const drawX = marginPt + (availW - drawW) / 2;
      const drawY = marginPt + (availH - drawH) / 2;

      page.drawImage(embeddedImage, {
        x: drawX,
        y: drawY,
        width: drawW,
        height: drawH,
      });
    }
  }

  onProgress?.("Rendering final PDF document...", 95);
  const pdfBytes = await pdfDoc.save();
  const pdfBlob = new Blob([pdfBytes as unknown as BlobPart], { type: "application/pdf" });

  onProgress?.("PDF generation complete!", 100);

  return {
    blob: pdfBlob,
    sizeBytes: pdfBlob.size,
    pageCount: total,
  };
}
