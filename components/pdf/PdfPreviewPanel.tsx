"use client";

import React, { useState } from "react";
import {
  Download,
  Archive,
  Eye,
  CheckCircle2,
  FileText,
  Sparkles,
  ArrowDownRight,
  Maximize2,
  X,
  Loader2,
} from "lucide-react";
import { formatBytes, calculateSavings } from "@/lib/formatters";
import { RenderPageResult, PdfCompressionResult } from "@/lib/pdf-service";
import { createAndDownloadZip, downloadSingleFile } from "@/lib/zip-service";
import confetti from "canvas-confetti";
import { useToast } from "@/components/Toast";

interface PdfPreviewPanelProps {
  originalPdfName: string;
  originalSizeBytes: number;
  mode: "convert" | "compress";
  renderResults: RenderPageResult[];
  compressResult: PdfCompressionResult | null;
  isProcessing: boolean;
  progressMessage: string;
  progressPercent: number;
}

export const PdfPreviewPanel: React.FC<PdfPreviewPanelProps> = ({
  originalPdfName,
  originalSizeBytes,
  mode,
  renderResults,
  compressResult,
  isProcessing,
  progressMessage,
  progressPercent,
}) => {
  const [activeModalImage, setActiveModalImage] = useState<string | null>(null);
  const [isZipping, setIsZipping] = useState(false);
  const { success, error } = useToast();

  const handleDownloadAllZip = async () => {
    if (renderResults.length === 0) return;
    try {
      setIsZipping(true);
      const baseName = originalPdfName.replace(/\.pdf$/i, "");
      const zipEntries = renderResults.map((res) => ({
        name: `${baseName}_page_${res.pageNumber}.${res.blob.type.includes("png") ? "png" : "jpg"}`,
        blob: res.blob,
      }));

      await createAndDownloadZip(zipEntries, `${baseName}_converted_pages.zip`);
      confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } });
      success("ZIP Download Ready", `Exported ${renderResults.length} high-res pages.`);
    } catch (err: any) {
      error("ZIP Failed", err.message);
    } finally {
      setIsZipping(false);
    }
  };

  const handleDownloadSinglePage = (res: RenderPageResult) => {
    const baseName = originalPdfName.replace(/\.pdf$/i, "");
    const ext = res.blob.type.includes("png") ? "png" : "jpg";
    downloadSingleFile(res.blob, `${baseName}_page_${res.pageNumber}.${ext}`);
    confetti({ particleCount: 30, spread: 50, origin: { y: 0.8 } });
  };

  const handleDownloadCompressedPdf = () => {
    if (!compressResult) return;
    const baseName = originalPdfName.replace(/\.pdf$/i, "");
    downloadSingleFile(compressResult.blob, `${baseName}_compressed.pdf`);
    confetti({ particleCount: 100, spread: 80, origin: { y: 0.6 } });
    success("Compressed PDF Downloaded", `Saved ${formatBytes(compressResult.fileSizeBytes)}`);
  };

  const totalRenderedSize = renderResults.reduce((acc, r) => acc + r.fileSizeBytes, 0);

  return (
    <div className="w-full rounded-2xl glass-panel p-5 sm:p-6 border border-slate-200 dark:border-slate-800 flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <span>Output & Preview Deck</span>
            {renderResults.length > 0 && mode === "convert" && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30">
                {renderResults.length} Pages Extracted
              </span>
            )}
            {compressResult && mode === "compress" && (
              <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border border-emerald-500/30">
                Optimized PDF
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
            Real-time visual validation and batch download
          </p>
        </div>
      </div>

      {/* Processing Progress Bar */}
      {isProcessing && (
        <div className="p-4 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-indigo-600 dark:text-indigo-300 flex items-center gap-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
              {progressMessage || "Processing in browser memory..."}
            </span>
            <span className="font-mono font-bold text-indigo-600 dark:text-indigo-200">
              {progressPercent}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-indigo-950/30 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 transition-all duration-300 rounded-full"
              style={{ width: `${Math.max(5, progressPercent)}%` }}
            />
          </div>
        </div>
      )}

      {/* Mode A Results: Converted Images */}
      {mode === "convert" && renderResults.length > 0 && (
        <div className="flex flex-col gap-4">
          {/* Top Actions Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-100 dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-700 dark:text-slate-300">
              Total Extracted Size:{" "}
              <strong className="text-slate-900 dark:text-white font-mono font-bold">
                {formatBytes(totalRenderedSize)}
              </strong>
            </div>

            <button
              type="button"
              onClick={handleDownloadAllZip}
              disabled={isZipping}
              className="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 flex items-center justify-center gap-2 transition-all hover:scale-105 active:scale-95"
            >
              {isZipping ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Archive className="w-3.5 h-3.5" />
              )}
              <span>Download All as ZIP</span>
            </button>
          </div>

          {/* Grid of Rendered Pages */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5 max-h-96 overflow-y-auto p-1">
            {renderResults.map((res) => (
              <div
                key={res.pageNumber}
                className="group relative rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden shadow-sm hover:shadow-md hover:border-indigo-500/40 transition-all"
              >
                {/* Thumbnail Image */}
                <div className="relative aspect-[3/4] bg-slate-100 dark:bg-slate-950 overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={res.dataUrl}
                    alt={`Page ${res.pageNumber}`}
                    className="w-full h-full object-contain p-2"
                  />
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-slate-950/85 text-white text-[10px] font-mono font-bold">
                    Pg {res.pageNumber}
                  </div>

                  {/* Hover Overlay */}
                  <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveModalImage(res.dataUrl)}
                      title="Enlarge Preview"
                      className="p-2 rounded-lg bg-white/20 hover:bg-white/30 text-white backdrop-blur-sm transition-transform hover:scale-110"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadSinglePage(res)}
                      title="Download this page"
                      className="p-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white shadow-md transition-transform hover:scale-110"
                    >
                      <Download className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Bottom Details */}
                <div className="p-2.5 flex items-center justify-between text-[11px] bg-slate-50 dark:bg-slate-900/90 border-t border-slate-200 dark:border-slate-800">
                  <span className="font-mono text-slate-600 dark:text-slate-400">
                    {res.width}×{res.height}
                  </span>
                  <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                    {formatBytes(res.fileSizeBytes)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mode B Results: Compressed PDF */}
      {mode === "compress" && compressResult && (
        <div className="flex flex-col gap-5">
          {/* Comparison Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/60">
              <div className="text-xs text-slate-600 dark:text-slate-300 mb-1">
                Original PDF Size
              </div>
              <div className="text-xl font-mono font-bold text-slate-900 dark:text-white">
                {formatBytes(compressResult.originalSizeBytes)}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/15">
              <div className="text-xs text-emerald-700 dark:text-emerald-300 mb-1 flex items-center justify-between">
                <span>Compressed PDF Size</span>
                {(() => {
                  const savings = calculateSavings(
                    compressResult.originalSizeBytes,
                    compressResult.fileSizeBytes
                  );
                  return (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-600 text-white font-bold text-[10px] shadow-[0_0_8px_#10b981]">
                      -{savings.percent}% ({savings.formattedDiff} saved)
                    </span>
                  );
                })()}
              </div>
              <div className="text-xl font-mono font-bold text-emerald-600 dark:text-emerald-300 text-glow-emerald">
                {formatBytes(compressResult.fileSizeBytes)}
              </div>
            </div>
          </div>

          {/* Compressed Preview Thumbnail */}
          {compressResult.thumbnailUrl && (
            <div className="flex items-center gap-4 p-4 rounded-xl glass-card">
              <div className="w-16 h-20 rounded-lg overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 shrink-0 shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={compressResult.thumbnailUrl}
                  alt="Compressed preview"
                  className="w-full h-full object-cover object-top"
                />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Ready for instant download
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Re-encoded structure with stream optimization ({compressResult.pageCount} pages).
                </p>
              </div>
            </div>
          )}

          {/* Download Compressed Button */}
          <button
            type="button"
            onClick={handleDownloadCompressedPdf}
            className="w-full py-3.5 px-6 rounded-xl font-bold text-sm text-white bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 transition-all hover:scale-[1.01] active:scale-[0.99] text-glow-white"
          >
            <Download className="w-4 h-4" />
            <span>Download Compressed PDF ({formatBytes(compressResult.fileSizeBytes)})</span>
          </button>
        </div>
      )}

      {/* Empty State */}
      {!isProcessing && renderResults.length === 0 && !compressResult && (
        <div className="py-12 flex flex-col items-center justify-center text-center text-slate-500 dark:text-slate-400">
          <FileText className="w-12 h-12 stroke-1 text-slate-400 dark:text-slate-500 mb-3" />
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 mb-1">
            No Processed Output Yet
          </h4>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs leading-relaxed">
            Configure your resolution or target size on the left and click &quot;Render & Convert&quot; to begin.
          </p>
        </div>
      )}

      {/* Enlarged Modal Preview */}
      {activeModalImage && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setActiveModalImage(null)}
        >
          <div
            className="relative max-w-4xl max-h-[90vh] bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl p-2"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setActiveModalImage(null)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-slate-800 text-white hover:bg-slate-700 transition-colors z-10"
            >
              <X className="w-5 h-5" />
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeModalImage}
              alt="Enlarged preview"
              className="max-h-[85vh] w-auto object-contain rounded-lg mx-auto"
            />
          </div>
        </div>
      )}
    </div>
  );
};
