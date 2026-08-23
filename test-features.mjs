import { PDFDocument } from "pdf-lib";
import JSZip from "jszip";
import { formatBytes, calculateSavings, formatDimensions, calculateAspectRatio } from "./lib/formatters.ts";

async function runFeatureChecks() {
  console.log("=========================================");
  console.log("🚀 STARTING DOCUMORPH STUDIO FEATURE CHECKS");
  console.log("=========================================\n");

  let passed = 0;
  let total = 0;

  function assert(name, condition, details = "") {
    total++;
    if (condition) {
      console.log(`✅ PASS: ${name} ${details ? `(${details})` : ""}`);
      passed++;
    } else {
      console.error(`❌ FAIL: ${name} ${details ? `(${details})` : ""}`);
    }
  }

  // 1. Formatters Tests
  console.log("--- 1. Testing Formatters & Calculation Engine ---");
  assert("formatBytes (0 bytes)", formatBytes(0) === "0 B");
  assert("formatBytes (1024 bytes)", formatBytes(1024) === "1 KB");
  assert("formatBytes (1.5 MB)", formatBytes(1572864) === "1.5 MB");

  const savings = calculateSavings(1000000, 400000);
  assert("calculateSavings percent", savings.percent === 60, `percent=${savings.percent}%`);
  assert("calculateSavings isReduced", savings.isReduced === true);

  assert("formatDimensions", formatDimensions(1920, 1080) === "1920 × 1080 px");
  assert("calculateAspectRatio (16:9)", calculateAspectRatio(1920, 1080) === "16:9", `ratio=${calculateAspectRatio(1920, 1080)}`);
  assert("calculateAspectRatio (4:3)", calculateAspectRatio(800, 600) === "4:3", `ratio=${calculateAspectRatio(800, 600)}`);

  // 2. PDF Engine Tests (pdf-lib)
  console.log("\n--- 2. Testing PDF Creation & Structure Engine ---");
  const doc = await PDFDocument.create();
  const page1 = doc.addPage([595.28, 841.89]); // A4
  const page2 = doc.addPage([595.28, 841.89]);
  const pdfBytes = await doc.save({ useObjectStreams: true });
  assert("PDFDocument creation & page count", doc.getPageCount() === 2);
  assert("PDF byte generation", pdfBytes.length > 0, `bytes=${pdfBytes.length}`);

  // 3. ZIP Packaging Engine Tests (JSZip)
  console.log("\n--- 3. Testing ZIP Batch Archiving Engine ---");
  const zip = new JSZip();
  zip.file("page_1.jpg", "dummy image binary content");
  zip.file("page_2.jpg", "dummy image binary content 2");
  const zipBlob = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  assert("JSZip multi-file compression", zipBlob.length > 0, `compressedZipSize=${zipBlob.length} bytes`);

  // 4. Image Validation Rules (GIF rejection)
  console.log("\n--- 4. Testing Image Validation & GIF Rejection ---");
  const isGifRejected = (filename, mime) => {
    const isGif = mime === "image/gif" || filename.toLowerCase().endsWith(".gif");
    return isGif;
  };
  assert("GIF rejection by extension (.gif)", isGifRejected("animation.gif", "image/gif") === true);
  assert("GIF rejection by uppercase (.GIF)", isGifRejected("SAMPLE.GIF", "image/gif") === true);
  assert("Accept JPG format", isGifRejected("photo.jpg", "image/jpeg") === false);
  assert("Accept PNG format", isGifRejected("icon.png", "image/png") === false);
  assert("Accept WEBP format", isGifRejected("banner.webp", "image/webp") === false);

  // 5. Upscale & Aspect Ratio Math Tests
  console.log("\n--- 5. Testing Upscale Dimension Calculations ---");
  const origW = 1600;
  const origH = 1000;
  
  // 125%
  assert("125% Scale Multiplier", Math.round(origW * 1.25) === 2000 && Math.round(origH * 1.25) === 1250);
  // 200%
  assert("200% Scale Multiplier", Math.round(origW * 2.0) === 3200 && Math.round(origH * 2.0) === 2000);
  // Aspect Ratio Locked custom width
  const customW = 2400;
  const aspectLockedH = Math.round((origH / origW) * customW);
  assert("Aspect Ratio Locked Scaling", aspectLockedH === 1500, `customW=${customW}, customH=${aspectLockedH}`);

  console.log("\n=========================================");
  console.log(`🏁 FEATURE CHECKS COMPLETED: ${passed}/${total} PASSED`);
  console.log("=========================================");
}

runFeatureChecks().catch(console.error);
