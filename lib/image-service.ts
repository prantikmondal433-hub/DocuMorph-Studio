import imageCompression from "browser-image-compression";
import { jsPDF } from "jspdf";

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
  scaleMultiplier?: number; // e.g. 1.25, 1.5, 2.0, 3.0, 4.0
  targetWidth?: number;
  targetHeight?: number;
  maintainAspectRatio?: boolean;
  smoothingQuality?: "high" | "medium" | "low" | "pixelated";
  format?: "image/jpeg" | "image/png" | "image/webp";
  quality?: number; // 0.1 to 1.0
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
 * Loads an image file, reads dimensions, aspect ratio, and data URL.
 * Strictly throws if GIF is passed.
 */
export async function loadImageMetadata(file: File): Promise<ImageMetadata> {
  const isGif =
    file.type === "image/gif" || file.name.toLowerCase().endsWith(".gif");
  if (isGif) {
    throw new Error(
      "GIF format is strictly not supported. Please upload JPG, PNG, or WEBP."
    );
  }

  const validTypes = [
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/bmp",
  ];
  if (!validTypes.includes(file.type) && !file.name.match(/\.(jpe?g|png|webp|bmp)$/i)) {
    throw new Error("Unsupported image format. Please upload JPG, PNG, or WEBP.");
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
        const divisor = gcd(img.width, img.height);
        const rW = Math.round(img.width / divisor);
        const rH = Math.round(img.height / divisor);
        const aspectRatio =
          rW > 50 || rH > 50
            ? `${(img.width / img.height).toFixed(2)}:1`
            : `${rW}:${rH}`;

        resolve({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
          file,
          name: file.name,
          sizeBytes: file.size,
          width: img.naturalWidth || img.width,
          height: img.naturalHeight || img.height,
          aspectRatio,
          dataUrl,
          type: file.type || "image/jpeg",
        });
      };
      img.onerror = () => reject(new Error("Failed to load image structure."));
      img.src = dataUrl;
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses an image targeting a specific file size range or exact target size using binary search.
 */
export async function compressImageToTarget(
  imageMeta: ImageMetadata,
  options: CompressTargetRangeOptions,
  onProgress?: (progressText: string) => void
): Promise<CompressResult> {
  const targetFormat = options.targetFormat || "image/jpeg";

  // If manual quality was explicitly selected:
  if (options.isManualQuality && options.quality !== undefined) {
    onProgress?.("Applying compression quality...");
    const canvas = document.createElement("canvas");
    const img = new Image();
    await new Promise((resolve) => {
      img.onload = resolve;
      img.src = imageMeta.dataUrl;
    });

    canvas.width = img.naturalWidth || img.width;
    canvas.height = img.naturalHeight || img.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context creation failed");

    if (targetFormat === "image/jpeg") {
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);

    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b!), targetFormat, options.quality);
    });

    const dataUrl = canvas.toDataURL(targetFormat, options.quality);

    return {
      blob,
      dataUrl,
      sizeBytes: blob.size,
      originalSizeBytes: imageMeta.sizeBytes,
      width: canvas.width,
      height: canvas.height,
      format: targetFormat,
    };
  }

  // Target Range Binary Search Algorithm
  const targetMax = options.maxSizeBytes;
  const targetMin = options.minSizeBytes || Math.max(10 * 1024, targetMax * 0.5);

  onProgress?.("Starting iterative range compression...");

  const img = new Image();
  await new Promise((resolve) => {
    img.onload = resolve;
    img.src = imageMeta.dataUrl;
  });

  const origWidth = img.naturalWidth || img.width;
  const origHeight = img.naturalHeight || img.height;

  let bestBlob: Blob | null = null;
  let bestDataUrl: string = "";
  let bestQuality = 0.8;
  let bestScale = 1.0;

  // Binary search over quality levels & resolution scales
  let lowQ = 0.05;
  let highQ = 0.98;
  let currentScale = 1.0;

  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  for (let iteration = 0; iteration < 8; iteration++) {
    const currentQ = (lowQ + highQ) / 2;
    onProgress?.(`Calibrating compression: trial ${iteration + 1} (${Math.round(currentQ * 100)}% quality)...`);

    canvas.width = Math.floor(origWidth * currentScale);
    canvas.height = Math.floor(origHeight * currentScale);

    if (ctx) {
      if (targetFormat === "image/jpeg") {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    }

    const trialBlob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b!), targetFormat, currentQ);
    });

    const trialSize = trialBlob.size;

    if (!bestBlob || Math.abs(trialSize - targetMax) < Math.abs(bestBlob.size - targetMax)) {
      bestBlob = trialBlob;
      bestDataUrl = canvas.toDataURL(targetFormat, currentQ);
      bestQuality = currentQ;
      bestScale = currentScale;
    }

    // Check if within target bounds
    if (trialSize <= targetMax && trialSize >= targetMin) {
      bestBlob = trialBlob;
      bestDataUrl = canvas.toDataURL(targetFormat, currentQ);
      break;
    }

    if (trialSize > targetMax) {
      highQ = currentQ;
      // If quality is already very low and still oversized, downscale resolution slightly
      if (currentQ < 0.25 && currentScale > 0.4) {
        currentScale *= 0.85;
        lowQ = 0.3;
        highQ = 0.9;
      }
    } else {
      lowQ = currentQ;
    }
  }

  if (!bestBlob) {
    throw new Error("Could not compress image to target bounds.");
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
 * Converts one or multiple images into a unified PDF document with page styling and target size controls.
 */
export async function convertImagesToPdf(
  images: ImageMetadata[],
  options: ImageToPdfOptions,
  onProgress?: (status: string, percent: number) => void
): Promise<{ blob: Blob; sizeBytes: number; pageCount: number }> {
  if (images.length === 0) {
    throw new Error("No images provided for PDF conversion.");
  }

  onProgress?.("Initializing PDF document...", 10);

  // Determine initial doc orientation and format
  const docOrientation =
    options.orientation === "landscape" ? "l" : "p";

  const pdf = new jsPDF({
    orientation: docOrientation,
    unit: "mm",
    format: options.pageSize === "fit" ? "a4" : options.pageSize,
  });

  const total = images.length;

  for (let idx = 0; idx < total; idx++) {
    const imgMeta = images[idx];
    const progressPercent = 15 + Math.round((idx / total) * 75);
    onProgress?.(`Processing image ${idx + 1} of ${total} into PDF...`, progressPercent);

    const img = new Image();
    await new Promise((resolve) => {
      img.onload = resolve;
      img.src = imgMeta.dataUrl;
    });

    const imgW = img.naturalWidth || img.width;
    const imgH = img.naturalHeight || img.height;

    let pageWidthMm = 210;
    let pageHeightMm = 297;

    if (options.pageSize === "letter") {
      pageWidthMm = docOrientation === "l" ? 279.4 : 215.9;
      pageHeightMm = docOrientation === "l" ? 215.9 : 279.4;
    } else if (options.pageSize === "a4") {
      pageWidthMm = docOrientation === "l" ? 297 : 210;
      pageHeightMm = docOrientation === "l" ? 210 : 297;
    } else if (options.pageSize === "fit") {
      const mmPerPx = 0.264583;
      pageWidthMm = imgW * mmPerPx;
      pageHeightMm = imgH * mmPerPx;
    }

    if (idx === 0) {
      if (options.pageSize === "fit") {
        pdf.deletePage(1);
        pdf.addPage([pageWidthMm, pageHeightMm], imgW > imgH ? "l" : "p");
      }
    } else {
      if (options.pageSize === "fit") {
        pdf.addPage([pageWidthMm, pageHeightMm], imgW > imgH ? "l" : "p");
      } else {
        pdf.addPage(options.pageSize, docOrientation);
      }
    }

    const margin = options.pageSize === "fit" ? 0 : options.marginMm;
    const availableWidth = pageWidthMm - margin * 2;
    const availableHeight = pageHeightMm - margin * 2;

    // Calculate fitted dimensions preserving aspect ratio
    const imgAspect = imgW / imgH;
    let renderW = availableWidth;
    let renderH = availableWidth / imgAspect;

    if (renderH > availableHeight) {
      renderH = availableHeight;
      renderW = availableHeight * imgAspect;
    }

    const posX = margin + (availableWidth - renderW) / 2;
    const posY = margin + (availableHeight - renderH) / 2;

    // Determine format
    const imgFormat = imgMeta.type.includes("png") ? "PNG" : "JPEG";
    pdf.addImage(imgMeta.dataUrl, imgFormat, posX, posY, renderW, renderH, undefined, "FAST");
  }

  onProgress?.("Rendering final PDF document...", 95);
  const pdfBlob = pdf.output("blob");

  onProgress?.("PDF generation complete!", 100);

  return {
    blob: pdfBlob,
    sizeBytes: pdfBlob.size,
    pageCount: total,
  };
}
