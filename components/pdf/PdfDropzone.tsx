"use client";

import React, { useState, useRef } from "react";
import { UploadCloud, FileText, CheckCircle, Trash2, Sparkles, Loader2 } from "lucide-react";
import { formatBytes } from "@/lib/formatters";
import { useToast } from "@/components/Toast";
import { generateSamplePdf } from "@/lib/sample-generator";
import { loadPdfMetadata, PdfMetadata } from "@/lib/pdf-service";

interface PdfDropzoneProps {
  currentPdf: PdfMetadata | null;
  onPdfLoaded: (pdf: PdfMetadata) => void;
  onClear: () => void;
  isLoading: boolean;
  setIsLoading: (val: boolean) => void;
  loadingStatus: string;
  setLoadingStatus: (status: string) => void;
}

export const PdfDropzone: React.FC<PdfDropzoneProps> = ({
  currentPdf,
  onPdfLoaded,
  onClear,
  isLoading,
  setIsLoading,
  loadingStatus,
  setLoadingStatus,
}) => {
  const [isDragOver, setIsDragOver] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { success, error, warning } = useToast();

  const handleFileProcess = async (file: File) => {
    if (!file) return;

    if (!file.name.toLowerCase().endsWith(".pdf") && file.type !== "application/pdf") {
      setIsShaking(true);
      setTimeout(() => setIsShaking(false), 500);
      error("Invalid File Type", "PDF Workstation strictly accepts .pdf files only.");
      return;
    }

    try {
      setIsLoading(true);
      setLoadingStatus("Reading and parsing PDF...");
      const meta = await loadPdfMetadata(file, (status) => setLoadingStatus(status));
      onPdfLoaded(meta);
      success("PDF Loaded Successfully", `${meta.fileName} (${meta.pageCount} pages, ${formatBytes(meta.fileSizeBytes)})`);
    } catch (err: any) {
      console.error(err);
      error("PDF Load Failed", err.message || "Could not read this PDF document.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileProcess(e.dataTransfer.files[0]);
    }
  };

  const handleLoadDemo = async () => {
    try {
      setIsLoading(true);
      setLoadingStatus("Generating demo enterprise invoice PDF...");
      const demoFile = await generateSamplePdf();
      await handleFileProcess(demoFile);
    } catch (err: any) {
      error("Demo Generation Error", err.message);
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full">
      <input
        type="file"
        ref={fileInputRef}
        accept=".pdf,application/pdf"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleFileProcess(e.target.files[0]);
          }
        }}
      />

      {!currentPdf ? (
        <div
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={() => !isLoading && fileInputRef.current?.click()}
          className={`relative group cursor-pointer rounded-2xl border-2 border-dashed transition-all duration-300 p-8 sm:p-10 flex flex-col items-center justify-center text-center ${
            isDragOver
              ? "border-indigo-500 bg-indigo-500/15 scale-[1.01] pulse-glow"
              : "border-slate-300 dark:border-slate-700/80 hover:border-indigo-400 dark:hover:border-indigo-500/80 glass-panel"
          } ${isShaking ? "animate-shake border-rose-500" : ""}`}
        >
          {/* Animated Background Ring */}
          <div className="absolute inset-0 rounded-2xl pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity bg-radial-glow" />

          <div className="relative z-10 flex flex-col items-center">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-600/20 to-purple-600/20 dark:from-indigo-500/20 dark:to-purple-500/30 border border-indigo-500/30 flex items-center justify-center mb-4 group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300 shadow-md">
              {isLoading ? (
                <Loader2 className="w-8 h-8 text-indigo-500 dark:text-indigo-400 animate-spin" />
              ) : (
                <UploadCloud className="w-8 h-8 text-indigo-600 dark:text-indigo-400" />
              )}
            </div>

            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1.5 dark:text-glow-white">
              {isLoading ? loadingStatus : "Drop your PDF file here"}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-200 max-w-sm mb-5 leading-relaxed">
              Drag and drop any PDF document, or click to browse from your device. 100% processed in browser.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  fileInputRef.current?.click();
                }}
                className="px-4 py-2 text-xs font-bold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-600/30 transition-all hover:scale-105 active:scale-95"
              >
                Browse Files
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleLoadDemo();
                }}
                className="px-4 py-2 text-xs font-bold rounded-xl border border-indigo-500/50 hover:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 bg-white/50 dark:bg-slate-900/60 transition-all hover:scale-105 active:scale-95 flex items-center gap-1.5 shadow-sm"
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
                <span>Try Demo PDF</span>
              </button>
            </div>

            <div className="mt-4 text-[11px] text-slate-600 dark:text-slate-300 flex items-center gap-2 font-medium">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shadow-[0_0_6px_#34d399]" />
              <span>Strict format: .pdf only (Max 250MB)</span>
            </div>
          </div>
        </div>
      ) : (
        /* Loaded PDF Card */
        <div className="relative rounded-2xl glass-panel p-5 border border-slate-200 dark:border-slate-800 transition-all">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            {/* Left: Thumbnail & Info */}
            <div className="flex items-center gap-4 min-w-0">
              {currentPdf.pageThumbnails[0] ? (
                <div className="relative shrink-0 w-16 h-20 rounded-xl overflow-hidden border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-900 shadow-md">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={currentPdf.pageThumbnails[0]}
                    alt="Page 1 preview"
                    className="w-full h-full object-cover object-top"
                  />
                  <div className="absolute bottom-0 inset-x-0 bg-slate-950/85 text-[9px] font-mono font-bold text-center text-slate-100 py-0.5">
                    Page 1
                  </div>
                </div>
              ) : (
                <div className="w-16 h-20 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center shrink-0">
                  <FileText className="w-7 h-7 text-indigo-500" />
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm sm:text-base font-bold text-slate-900 dark:text-white truncate max-w-[220px] sm:max-w-xs">
                    {currentPdf.fileName}
                  </h4>
                  <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-md bg-indigo-500/10 dark:bg-indigo-500/25 text-indigo-600 dark:text-indigo-300 border border-indigo-500/30">
                    <CheckCircle className="w-3 h-3 text-emerald-400" /> Ready
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 mt-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <span className="px-2 py-0.5 rounded-md bg-slate-200/70 dark:bg-slate-800 font-mono text-slate-800 dark:text-slate-200 font-semibold">
                    {formatBytes(currentPdf.fileSizeBytes)}
                  </span>
                  <span>•</span>
                  <span className="font-bold text-indigo-600 dark:text-indigo-300">
                    {currentPdf.pageCount} {currentPdf.pageCount === 1 ? "Page" : "Pages"}
                  </span>
                  <span>•</span>
                  <span className="text-slate-600 dark:text-slate-300 font-mono">{currentPdf.width} × {currentPdf.height} pt</span>
                </div>
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-3.5 py-1.5 text-xs font-bold rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
              >
                Change PDF
              </button>

              <button
                type="button"
                onClick={onClear}
                title="Remove loaded PDF"
                className="p-2 text-rose-500 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
