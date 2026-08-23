"use client";

import React, { useState } from "react";
import { ImageDropzone } from "./ImageDropzone";
import {
  ImageActionSelector,
  ImageActionMode,
  ImageCompressOptions,
  ImagePdfOptions,
  ImageUpscaleOptionsState,
} from "./ImageActionSelector";
import { ImagePreviewPanel } from "./ImagePreviewPanel";
import {
  ImageMetadata,
  CompressResult,
  ImageUpscaleResult,
  compressImageToTarget,
  convertImagesToPdf,
  upscaleImage,
} from "@/lib/image-service";
import { useToast } from "@/components/Toast";

export const ImageWorkstation: React.FC = () => {
  const [images, setImages] = useState<ImageMetadata[]>([]);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [mode, setMode] = useState<ImageActionMode>("compress");

  // Options State
  const [compressOptions, setCompressOptions] = useState<ImageCompressOptions>({
    preset: "50-100kb",
    minKb: 50,
    maxKb: 100,
    manualQuality: 0.75,
    targetFormat: "image/jpeg",
  });

  const [pdfOptions, setPdfOptions] = useState<ImagePdfOptions>({
    pageSize: "fit",
    orientation: "auto",
    marginMm: 0,
    targetMaxKb: 1024,
  });

  const [upscaleOptions, setUpscaleOptions] = useState<ImageUpscaleOptionsState>({
    scaleMultiplier: 2.0,
    customWidth: 0,
    customHeight: 0,
    maintainAspectRatio: true,
    smoothingQuality: "high",
    format: "image/jpeg",
    quality: 0.92,
  });

  // Processing State
  const [isProcessing, setIsProcessing] = useState(false);
  const [progressText, setProgressText] = useState("Initializing...");

  // Results
  const [compressResult, setCompressResult] = useState<CompressResult | null>(null);
  const [upscaleResult, setUpscaleResult] = useState<ImageUpscaleResult | null>(null);
  const [pdfResultBlob, setPdfResultBlob] = useState<{
    blob: Blob;
    sizeBytes: number;
    pageCount: number;
  } | null>(null);

  const { success, error } = useToast();

  const handleImagesAdded = (newImages: ImageMetadata[]) => {
    setImages((prev) => {
      const combined = [...prev, ...newImages];
      return combined;
    });
    // Reset processed states for fresh processing
    setCompressResult(null);
    setUpscaleResult(null);
    setPdfResultBlob(null);
  };

  const handleRemoveImage = (index: number) => {
    setImages((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      if (activeImageIndex >= updated.length) {
        setActiveImageIndex(Math.max(0, updated.length - 1));
      }
      return updated;
    });
    setCompressResult(null);
    setUpscaleResult(null);
  };

  const handleClearAll = () => {
    setImages([]);
    setActiveImageIndex(0);
    setCompressResult(null);
    setUpscaleResult(null);
    setPdfResultBlob(null);
  };

  const activeImage = images[activeImageIndex] || images[0];

  const handleProcess = async () => {
    if (!activeImage) return;

    try {
      setIsProcessing(true);

      if (mode === "compress") {
        setProgressText("Evaluating image target bounds...");
        let minBytes = 50 * 1024;
        let maxBytes = 100 * 1024;
        const isManual = compressOptions.preset === "manual";

        if (compressOptions.preset === "50-100kb") {
          minBytes = 45 * 1024;
          maxBytes = 100 * 1024;
        } else if (compressOptions.preset === "100-200kb") {
          minBytes = 95 * 1024;
          maxBytes = 200 * 1024;
        } else if (compressOptions.preset === "200-500kb") {
          minBytes = 190 * 1024;
          maxBytes = 500 * 1024;
        }

        const res = await compressImageToTarget(
          activeImage,
          {
            minSizeBytes: minBytes,
            maxSizeBytes: maxBytes,
            targetFormat: compressOptions.targetFormat,
            quality: compressOptions.manualQuality,
            isManualQuality: isManual,
          },
          (msg) => setProgressText(msg)
        );

        setCompressResult(res);
        success("Compression Succeeded", `Output size: ${(res.sizeBytes / 1024).toFixed(1)} KB`);
      } else if (mode === "upscale") {
        setProgressText("Scaling canvas dimensions...");
        const res = await upscaleImage(
          activeImage,
          {
            scaleMultiplier: upscaleOptions.scaleMultiplier,
            targetWidth: upscaleOptions.customWidth,
            targetHeight: upscaleOptions.customHeight,
            maintainAspectRatio: upscaleOptions.maintainAspectRatio,
            smoothingQuality: upscaleOptions.smoothingQuality,
            format: upscaleOptions.format,
            quality: upscaleOptions.quality,
          },
          (msg) => setProgressText(msg)
        );

        setUpscaleResult(res);
        success("Upscale Complete", `Dimensions: ${res.width} × ${res.height} px`);
      } else if (mode === "pdf") {
        setProgressText("Compiling image pages to PDF...");
        const res = await convertImagesToPdf(
          images,
          {
            pageSize: pdfOptions.pageSize,
            orientation: pdfOptions.orientation,
            marginMm: pdfOptions.marginMm,
            targetMaxSizeBytes: pdfOptions.targetMaxKb * 1024,
          },
          (msg) => setProgressText(msg)
        );

        setPdfResultBlob(res);
        success("PDF Created", `Generated ${res.pageCount}-page PDF (${(res.sizeBytes / 1024).toFixed(1)} KB)`);
      }
    } catch (err: any) {
      console.error(err);
      error("Processing Failed", err.message || "An error occurred during image processing.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Upload Zone */}
      <ImageDropzone
        images={images}
        activeImageIndex={activeImageIndex}
        onImagesAdded={handleImagesAdded}
        onSelectImage={setActiveImageIndex}
        onRemoveImage={handleRemoveImage}
        onClearAll={handleClearAll}
        isMultiAllowed={true}
      />

      {/* Main 2-Column Workstation Dashboard */}
      {images.length > 0 && activeImage && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Action Selector */}
          <div className="lg:col-span-5 w-full">
            <ImageActionSelector
              mode={mode}
              onModeChange={(m) => {
                setMode(m);
                setCompressResult(null);
                setUpscaleResult(null);
                setPdfResultBlob(null);
              }}
              activeImage={activeImage}
              totalImagesCount={images.length}
              compressOptions={compressOptions}
              onCompressOptionsChange={setCompressOptions}
              pdfOptions={pdfOptions}
              onPdfOptionsChange={setPdfOptions}
              upscaleOptions={upscaleOptions}
              onUpscaleOptionsChange={setUpscaleOptions}
              onProcess={handleProcess}
              isProcessing={isProcessing}
            />
          </div>

          {/* Right Column: Visual Preview Deck */}
          <div className="lg:col-span-7 w-full">
            <ImagePreviewPanel
              activeOriginal={activeImage}
              mode={mode}
              compressResult={compressResult}
              upscaleResult={upscaleResult}
              pdfResultBlob={pdfResultBlob}
              isProcessing={isProcessing}
              progressText={progressText}
            />
          </div>
        </div>
      )}
    </div>
  );
};
