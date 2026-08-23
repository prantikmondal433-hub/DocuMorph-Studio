"use client";

import React, { useState } from "react";
import { PdfDropzone } from "./PdfDropzone";
import {
  PdfActionSelector,
  PdfMode,
  PdfConvertOptions,
  PdfCompressOptions,
} from "./PdfActionSelector";
import { PdfPreviewPanel } from "./PdfPreviewPanel";
import {
  PdfMetadata,
  RenderPageResult,
  PdfCompressionResult,
  renderPdfPages,
  compressPdf,
} from "@/lib/pdf-service";
import { useToast } from "@/components/Toast";

export const PdfWorkstation: React.FC = () => {
  const [currentPdf, setCurrentPdf] = useState<PdfMetadata | null>(null);
  const [mode, setMode] = useState<PdfMode>("convert");

  // Options for Convert
  const [convertOptions, setConvertOptions] = useState<PdfConvertOptions>({
    scale: 2,
    format: "image/jpeg",
    quality: 0.9,
    pageSelectionMode: "all",
    customRange: "",
    selectedPageNumbers: [1],
  });

  // Options for Compress
  const [compressOptions, setCompressOptions] = useState<PdfCompressOptions>({
    presetTarget: "1mb",
    customTargetKb: 800,
    targetPercent: 50,
    quality: 0.75,
    scale: 1.0,
  });

  // Processing State
  const [isProcessing, setIsProcessing] = useState(false);
  const [loadingStatus, setLoadingStatus] = useState("Initializing...");
  const [progressPercent, setProgressPercent] = useState(0);

  // Results
  const [renderResults, setRenderResults] = useState<RenderPageResult[]>([]);
  const [compressResult, setCompressResult] = useState<PdfCompressionResult | null>(null);

  const { success, error } = useToast();

  const handlePdfLoaded = (pdf: PdfMetadata) => {
    setCurrentPdf(pdf);
    // Default select all pages
    const all = Array.from({ length: pdf.pageCount }, (_, i) => i + 1);
    setConvertOptions((prev) => ({
      ...prev,
      selectedPageNumbers: all,
    }));
    setRenderResults([]);
    setCompressResult(null);
  };

  const handleClear = () => {
    setCurrentPdf(null);
    setRenderResults([]);
    setCompressResult(null);
    setIsProcessing(false);
  };

  const handleProcess = async () => {
    if (!currentPdf) return;

    try {
      setIsProcessing(true);
      setProgressPercent(10);

      if (mode === "convert") {
        setLoadingStatus("Rendering PDF pages to canvas...");
        const results = await renderPdfPages(currentPdf.rawBlob, {
          pageIndices: convertOptions.selectedPageNumbers,
          scale: convertOptions.scale,
          format: convertOptions.format,
          quality: convertOptions.quality,
          onPageProgress: (curr, total, pageNum) => {
            const pct = 10 + Math.round((curr / total) * 85);
            setProgressPercent(pct);
            setLoadingStatus(`Rendering page ${pageNum} (${curr} of ${total})...`);
          },
        });

        setRenderResults(results);
        setProgressPercent(100);
        success("Extraction Complete", `Rendered ${results.length} pages at ${convertOptions.scale}x resolution.`);
      } else {
        // Mode Compress
        setLoadingStatus("Compressing and optimizing PDF...");
        let targetBytes: number | undefined;
        if (compressOptions.presetTarget === "500kb") targetBytes = 500 * 1024;
        else if (compressOptions.presetTarget === "1mb") targetBytes = 1024 * 1024;
        else if (compressOptions.presetTarget === "2mb") targetBytes = 2048 * 1024;
        else if (compressOptions.presetTarget === "custom") targetBytes = compressOptions.customTargetKb * 1024;
        else if (compressOptions.presetTarget === "percent") {
          targetBytes = (currentPdf.fileSizeBytes * (100 - compressOptions.targetPercent)) / 100;
        }

        const result = await compressPdf(currentPdf.rawBlob, {
          targetSizeBytes: targetBytes,
          quality: compressOptions.quality,
          scale: compressOptions.scale,
          onProgress: (status, pct) => {
            setLoadingStatus(status);
            setProgressPercent(pct);
          },
        });

        setCompressResult(result);
        setProgressPercent(100);
        success("PDF Compressed", `Output size: ${(result.fileSizeBytes / 1024).toFixed(1)} KB`);
      }
    } catch (err: any) {
      console.error(err);
      error("Processing Failed", err.message || "An unexpected error occurred during processing.");
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="w-full flex flex-col gap-6">
      {/* Upload Zone */}
      <PdfDropzone
        currentPdf={currentPdf}
        onPdfLoaded={handlePdfLoaded}
        onClear={handleClear}
        isLoading={isProcessing}
        setIsLoading={setIsProcessing}
        loadingStatus={loadingStatus}
        setLoadingStatus={setLoadingStatus}
      />

      {/* Main 2-Column Workstation Dashboard */}
      {currentPdf && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Action Controls */}
          <div className="lg:col-span-5 w-full">
            <PdfActionSelector
              mode={mode}
              onModeChange={setMode}
              totalPages={currentPdf.pageCount}
              originalSizeBytes={currentPdf.fileSizeBytes}
              convertOptions={convertOptions}
              onConvertOptionsChange={setConvertOptions}
              compressOptions={compressOptions}
              onCompressOptionsChange={setCompressOptions}
              onProcess={handleProcess}
              isProcessing={isProcessing}
            />
          </div>

          {/* Right Column: Preview & Output Panel */}
          <div className="lg:col-span-7 w-full">
            <PdfPreviewPanel
              originalPdfName={currentPdf.fileName}
              originalSizeBytes={currentPdf.fileSizeBytes}
              mode={mode}
              renderResults={renderResults}
              compressResult={compressResult}
              isProcessing={isProcessing}
              progressMessage={loadingStatus}
              progressPercent={progressPercent}
            />
          </div>
        </div>
      )}
    </div>
  );
};
