"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Download,
  ArrowRight,
  Split,
  Columns,
  Loader2,
  FileText,
} from "lucide-react";
import { formatBytes, formatDimensions, calculateSavings } from "@/lib/formatters";
import { ImageMetadata, CompressResult, ImageUpscaleResult } from "@/lib/image-service";
import { downloadSingleFile } from "@/lib/zip-service";
import confetti from "canvas-confetti";
import { useToast } from "@/components/Toast";

interface ImagePreviewPanelProps {
  activeOriginal: ImageMetadata;
  mode: "compress" | "pdf" | "upscale";
  compressResult: CompressResult | null;
  upscaleResult: ImageUpscaleResult | null;
  pdfResultBlob: { blob: Blob; sizeBytes: number; pageCount: number } | null;
  isProcessing: boolean;
  progressText: string;
}

export const ImagePreviewPanel: React.FC<ImagePreviewPanelProps> = ({
  activeOriginal,
  mode,
  compressResult,
  upscaleResult,
  pdfResultBlob,
  isProcessing,
  progressText,
}) => {
  const [sliderPosition, setSliderPosition] = useState(50); // percentage 0 - 100
  const [isDragging, setIsDragging] = useState(false);
  const [viewMode, setViewMode] = useState<"split" | "side">("split");
  const [containerWidth, setContainerWidth] = useState<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const { success } = useToast();

  // Active processed outcome
  const processedDataUrl =
    mode === "compress"
      ? compressResult?.dataUrl
      : mode === "upscale"
      ? upscaleResult?.dataUrl
      : null;

  const processedSizeBytes =
    mode === "compress"
      ? compressResult?.sizeBytes
      : mode === "upscale"
      ? upscaleResult?.sizeBytes
      : mode === "pdf"
      ? pdfResultBlob?.sizeBytes
      : null;

  const processedWidth =
    mode === "compress"
      ? compressResult?.width
      : mode === "upscale"
      ? upscaleResult?.width
      : null;

  const processedHeight =
    mode === "compress"
      ? compressResult?.height
      : mode === "upscale"
      ? upscaleResult?.height
      : null;

  // Track container width safely outside of render
  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth);
      }
    };
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  // Handle Dragging Split Slider
  const handleMouseDown = () => setIsDragging(true);
  const handleTouchStart = () => setIsDragging(true);

  useEffect(() => {
    const handleMouseUp = () => setIsDragging(false);
    const handleMouseMove = (e: MouseEvent | TouchEvent) => {
      if (!isDragging || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = "touches" in e ? e.touches[0].clientX : e.clientX;
      const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
      const percent = (x / rect.width) * 100;
      setSliderPosition(percent);
    };

    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
      window.addEventListener("touchmove", handleMouseMove);
      window.addEventListener("touchend", handleMouseUp);
    }

    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
      window.removeEventListener("touchmove", handleMouseMove);
      window.removeEventListener("touchend", handleMouseUp);
    };
  }, [isDragging]);

  const handleDownloadProcessed = () => {
    if (mode === "compress" && compressResult) {
      const baseName = activeOriginal.name.replace(/\.[^/.]+$/, "");
      const ext = compressResult.format.includes("webp")
        ? "webp"
        : compressResult.format.includes("png")
        ? "png"
        : "jpg";
      downloadSingleFile(compressResult.blob, `${baseName}_compressed.${ext}`);
      confetti({ particleCount: 60, spread: 70, origin: { y: 0.6 } });
      success("Downloaded", `${formatBytes(compressResult.sizeBytes)} output file.`);
    } else if (mode === "upscale" && upscaleResult) {
      const baseName = activeOriginal.name.replace(/\.[^/.]+$/, "");
      const ext = upscaleResult.format.includes("webp")
        ? "webp"
        : upscaleResult.format.includes("png")
        ? "png"
        : "jpg";
      downloadSingleFile(upscaleResult.blob, `${baseName}_upscaled_${upscaleResult.width}x${upscaleResult.height}.${ext}`);
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      success("Downloaded", `Exported ${upscaleResult.width}×${upscaleResult.height} px.`);
    } else if (mode === "pdf" && pdfResultBlob) {
      const baseName = activeOriginal.name.replace(/\.[^/.]+$/, "");
      downloadSingleFile(pdfResultBlob.blob, `${baseName}_converted.pdf`);
      confetti({ particleCount: 90, spread: 80, origin: { y: 0.6 } });
      success("PDF Downloaded", `Saved ${formatBytes(pdfResultBlob.sizeBytes)}.`);
    }
  };

  return (
    <div className="w-full rounded-2xl glass-panel p-5 sm:p-6 border border-slate-200 dark:border-slate-800 flex flex-col gap-6">
      {/* Header & View Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>Visual Inspection & Output</span>
            {processedDataUrl && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-pink-500/15 text-pink-600 dark:text-pink-300 border border-pink-500/30">
                Ready
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            Real-time before/after comparison and dimension analysis
          </p>
        </div>

        {processedDataUrl && (
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode("split")}
              className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                viewMode === "split"
                  ? "bg-pink-600 text-white shadow-md shadow-pink-600/30"
                  : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Split className="w-3.5 h-3.5" />
              <span>Split Slider</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("side")}
              className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                viewMode === "side"
                  ? "bg-pink-600 text-white shadow-md shadow-pink-600/30"
                  : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
              }`}
            >
              <Columns className="w-3.5 h-3.5" />
              <span>Side-by-Side</span>
            </button>
          </div>
        )}
      </div>

      {/* Processing Loader */}
      {isProcessing && (
        <div className="p-4 rounded-xl bg-pink-500/15 border border-pink-500/30 flex items-center gap-3">
          <Loader2 className="w-5 h-5 text-pink-500 dark:text-pink-400 animate-spin shrink-0" />
          <div className="text-xs font-bold text-pink-600 dark:text-pink-300">
            {progressText || "Processing image on client..."}
          </div>
        </div>
      )}

      {/* Metrics Counters Bar */}
      {processedSizeBytes && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* File Size Delta Card */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60 flex flex-col justify-between">
            <div className="text-xs text-slate-600 dark:text-slate-300 mb-1 flex items-center justify-between">
              <span>File Size Morph</span>
              {(() => {
                const savings = calculateSavings(activeOriginal.sizeBytes, processedSizeBytes);
                return (
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                      savings.isReduced
                        ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-300 border border-emerald-500/40 shadow-[0_0_8px_#10b981]"
                        : "bg-cyan-500/20 text-cyan-600 dark:text-cyan-300 border border-cyan-500/40 shadow-[0_0_8px_#06b6d4]"
                    }`}
                  >
                    {savings.isReduced
                      ? `-${savings.percent}% (${savings.formattedDiff} saved)`
                      : `+${Math.round(((processedSizeBytes - activeOriginal.sizeBytes) / activeOriginal.sizeBytes) * 100)}%`}
                  </span>
                );
              })()}
            </div>
            <div className="flex items-center gap-2 font-mono font-bold text-sm sm:text-base">
              <span className="text-slate-500 dark:text-slate-400 line-through">
                {formatBytes(activeOriginal.sizeBytes)}
              </span>
              <ArrowRight className="w-4 h-4 text-slate-400 dark:text-slate-500" />
              <span className="text-pink-600 dark:text-pink-300 text-glow-pink">
                {formatBytes(processedSizeBytes)}
              </span>
            </div>
          </div>

          {/* Dimensions Delta Card */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60 flex flex-col justify-between">
            <div className="text-xs text-slate-600 dark:text-slate-300 mb-1">
              {mode === "pdf" ? "Document Pages" : "Resolution (Width × Height)"}
            </div>
            <div className="flex items-center gap-2 font-mono font-bold text-sm sm:text-base">
              {mode === "pdf" ? (
                <span className="text-purple-600 dark:text-purple-300">
                  {pdfResultBlob?.pageCount || 1} Page Document
                </span>
              ) : (
                <>
                  <span className="text-slate-500 dark:text-slate-400">
                    {formatDimensions(activeOriginal.width, activeOriginal.height)}
                  </span>
                  <ArrowRight className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                  <span className="text-cyan-600 dark:text-cyan-300 text-glow-cyan">
                    {formatDimensions(processedWidth || activeOriginal.width, processedHeight || activeOriginal.height)}
                  </span>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Interactive Visual Comparison Stage */}
      {processedDataUrl ? (
        viewMode === "split" ? (
          /* ============ SPLIT SLIDER VIEW ============ */
          <div className="flex flex-col gap-2">
            <div
              ref={containerRef}
              onMouseDown={handleMouseDown}
              onTouchStart={handleTouchStart}
              className="relative w-full h-80 sm:h-96 rounded-2xl overflow-hidden select-none cursor-ew-resize border border-slate-300 dark:border-slate-700 bg-slate-950 shadow-inner"
            >
              {/* Processed (After) Image - Full Width Underlying */}
              { }
              <img
                src={processedDataUrl}
                alt="Processed"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              />

              {/* Original (Before) Image - Clipped by Slider */}
              <div
                className="absolute inset-0 overflow-hidden pointer-events-none"
                style={{ width: `${sliderPosition}%` }}
              >
                { }
                <img
                  src={activeOriginal.dataUrl}
                  alt="Original"
                  className="absolute inset-0 w-full h-full object-contain pointer-events-none"
                  style={{
                    width: containerWidth > 0 ? `${containerWidth}px` : "100%",
                    maxWidth: "none",
                  }}
                />
              </div>

              {/* Draggable Divider Line */}
              <div
                className="absolute top-0 bottom-0 w-1 bg-white shadow-2xl pointer-events-none flex items-center justify-center"
                style={{ left: `calc(${sliderPosition}% - 2px)` }}
              >
                <div className="w-8 h-8 rounded-full bg-white text-slate-900 shadow-xl border border-slate-300 flex items-center justify-center pointer-events-auto cursor-ew-resize hover:scale-110 active:scale-95 transition-transform">
                  <Split className="w-4 h-4 text-pink-600" />
                </div>
              </div>

              {/* Labels */}
              <div className="absolute top-3 left-3 px-3 py-1 rounded-lg bg-slate-950/85 backdrop-blur-md text-white text-[11px] font-bold border border-white/20 shadow-md pointer-events-none">
                Original (Before)
              </div>
              <div className="absolute top-3 right-3 px-3 py-1 rounded-lg bg-pink-950/85 backdrop-blur-md text-pink-200 text-[11px] font-bold border border-pink-500/40 shadow-md pointer-events-none">
                Processed (After)
              </div>
            </div>

            <p className="text-center text-[11px] text-slate-600 dark:text-slate-300 font-medium">
              Drag the center slider left / right to inspect pixel sharpness and compression fidelity.
            </p>
          </div>
        ) : (
          /* ============ SIDE BY SIDE VIEW ============ */
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">
                Original Before ({formatBytes(activeOriginal.sizeBytes)})
              </span>
              <div className="relative h-64 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-950 overflow-hidden flex items-center justify-center p-2">
                { }
                <img
                  src={activeOriginal.dataUrl}
                  alt="Original Before"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="text-xs font-bold text-pink-600 dark:text-pink-300">
                Processed After ({formatBytes(processedSizeBytes || 0)})
              </span>
              <div className="relative h-64 rounded-xl border border-pink-500/40 bg-slate-950 overflow-hidden flex items-center justify-center p-2">
                { }
                <img
                  src={processedDataUrl}
                  alt="Processed After"
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            </div>
          </div>
        )
      ) : mode === "pdf" && pdfResultBlob ? (
        /* PDF Output State */
        <div className="p-6 rounded-2xl glass-card border border-purple-500/40 flex flex-col items-center justify-center text-center gap-3">
          <div className="w-16 h-16 rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center">
            <FileText className="w-8 h-8 text-purple-400" />
          </div>
          <div>
            <h4 className="text-base font-bold text-slate-900 dark:text-white">
              PDF Document Compiled
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 max-w-xs leading-relaxed">
              Contains {pdfResultBlob.pageCount} page{pdfResultBlob.pageCount > 1 ? "s" : ""} • Size: {formatBytes(pdfResultBlob.sizeBytes)}
            </p>
          </div>
        </div>
      ) : (
        /* Empty Preview Placeholder */
        <div className="py-12 flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400">
          <div className="relative w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-center mb-3">
            { }
            <img
              src={activeOriginal.dataUrl}
              alt="Source preview"
              className="w-full h-full object-cover rounded-2xl opacity-60"
            />
          </div>
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
            Ready to Transform
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
            Select your target size range or upscale multiplier and click &quot;Morph Image&quot; to inspect output.
          </p>
        </div>
      )}

      {/* Download Action Button */}
      {(processedDataUrl || pdfResultBlob) && (
        <button
          type="button"
          onClick={handleDownloadProcessed}
          className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 hover:from-pink-500 hover:to-indigo-500 shadow-lg shadow-pink-600/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] active:scale-[0.99] text-glow-white"
        >
          <Download className="w-4 h-4" />
          <span>
            {mode === "pdf"
              ? `Download PDF Document (${formatBytes(pdfResultBlob?.sizeBytes || 0)})`
              : `Download Processed Image (${formatBytes(processedSizeBytes || 0)})`}
          </span>
        </button>
      )}
    </div>
  );
};
