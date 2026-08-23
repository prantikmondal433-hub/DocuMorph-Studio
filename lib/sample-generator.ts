import { PDFDocument, rgb, StandardFonts } from "pdf-lib";

/**
 * Generates a realistic sample multi-page business invoice/report PDF in client memory.
 */
export async function generateSamplePdf(): Promise<File> {
  const pdfDoc = await PDFDocument.create();
  const fontHelvetica = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontHelveticaBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  // Page 1: Modern Invoice
  const page1 = pdfDoc.addPage([595.28, 841.89]); // A4
  const { width, height } = page1.getSize();

  // Top header background
  page1.drawRectangle({
    x: 0,
    y: height - 120,
    width: width,
    height: 120,
    color: rgb(0.06, 0.09, 0.16),
  });

  // Title
  page1.drawText("DocuMorph Studio", {
    x: 40,
    y: height - 60,
    size: 24,
    font: fontHelveticaBold,
    color: rgb(0.39, 0.4, 0.95),
  });

  page1.drawText("ENTERPRISE REPORT & SAMPLE INVOICE", {
    x: 40,
    y: height - 85,
    size: 10,
    font: fontHelvetica,
    color: rgb(0.6, 0.65, 0.75),
  });

  // Invoice Details
  page1.drawText("Invoice #: INV-2026-8890", {
    x: 40,
    y: height - 160,
    size: 12,
    font: fontHelveticaBold,
    color: rgb(0.1, 0.1, 0.1),
  });

  page1.drawText("Date: August 24, 2026", {
    x: 40,
    y: height - 180,
    size: 10,
    font: fontHelvetica,
    color: rgb(0.4, 0.4, 0.4),
  });

  page1.drawText("Status: PAID IN FULL", {
    x: 40,
    y: height - 200,
    size: 10,
    font: fontHelveticaBold,
    color: rgb(0.1, 0.65, 0.3),
  });

  // Table header
  page1.drawRectangle({
    x: 40,
    y: height - 260,
    width: width - 80,
    height: 30,
    color: rgb(0.93, 0.95, 0.98),
  });

  page1.drawText("ITEM DESCRIPTION", {
    x: 55,
    y: height - 248,
    size: 9,
    font: fontHelveticaBold,
    color: rgb(0.2, 0.25, 0.35),
  });

  page1.drawText("QTY", {
    x: 340,
    y: height - 248,
    size: 9,
    font: fontHelveticaBold,
    color: rgb(0.2, 0.25, 0.35),
  });

  page1.drawText("AMOUNT", {
    x: 460,
    y: height - 248,
    size: 9,
    font: fontHelveticaBold,
    color: rgb(0.2, 0.25, 0.35),
  });

  // Table Rows
  const items = [
    { name: "Client-Side High-Res PDF Page Renderer Engine", qty: "1", amt: "$1,450.00" },
    { name: "Dynamic Iterative Binary-Search Image Compressor", qty: "1", amt: "$980.00" },
    { name: "Smart A4 / Letter PDF Compiler with Fit Modes", qty: "1", amt: "$750.00" },
    { name: "Bicubic & Bilinear Canvas Image Upscaler Module", qty: "1", amt: "$620.00" },
    { name: "Zero-Latency In-Memory Privacy Sandbox", qty: "1", amt: "$500.00" },
  ];

  let currentY = height - 290;
  items.forEach((item, idx) => {
    if (idx % 2 === 1) {
      page1.drawRectangle({
        x: 40,
        y: currentY - 8,
        width: width - 80,
        height: 24,
        color: rgb(0.97, 0.98, 0.99),
      });
    }

    page1.drawText(item.name, {
      x: 55,
      y: currentY,
      size: 9,
      font: fontHelvetica,
      color: rgb(0.2, 0.2, 0.2),
    });

    page1.drawText(item.qty, {
      x: 350,
      y: currentY,
      size: 9,
      font: fontHelvetica,
      color: rgb(0.2, 0.2, 0.2),
    });

    page1.drawText(item.amt, {
      x: 460,
      y: currentY,
      size: 9,
      font: fontHelveticaBold,
      color: rgb(0.1, 0.1, 0.1),
    });

    currentY -= 26;
  });

  // Total
  page1.drawRectangle({
    x: 320,
    y: currentY - 30,
    width: width - 360,
    height: 35,
    color: rgb(0.39, 0.4, 0.95),
  });

  page1.drawText("TOTAL AMOUNT:  $4,300.00", {
    x: 335,
    y: currentY - 17,
    size: 11,
    font: fontHelveticaBold,
    color: rgb(1, 1, 1),
  });

  // Page 2: Analytics & Summary
  const page2 = pdfDoc.addPage([595.28, 841.89]);
  page2.drawRectangle({
    x: 0,
    y: height - 80,
    width: width,
    height: 80,
    color: rgb(0.06, 0.09, 0.16),
  });

  page2.drawText("Page 2: Executive Summary & Performance Verification", {
    x: 40,
    y: height - 50,
    size: 16,
    font: fontHelveticaBold,
    color: rgb(1, 1, 1),
  });

  page2.drawText("DocuMorph Studio Client-Side Processing Benchmark", {
    x: 40,
    y: height - 120,
    size: 14,
    font: fontHelveticaBold,
    color: rgb(0.2, 0.2, 0.2),
  });

  const notes = [
    "• 100% Client-Side Processing: Zero bytes sent to cloud servers.",
    "• Fast Canvas multi-threaded execution with Web Workers.",
    "• High DPI rendering fidelity for vector crispness and typography.",
    "• Multi-page batch export into zipped archives directly in browser memory.",
  ];

  let noteY = height - 160;
  notes.forEach((note) => {
    page2.drawText(note, {
      x: 40,
      y: noteY,
      size: 10,
      font: fontHelvetica,
      color: rgb(0.3, 0.35, 0.45),
    });
    noteY -= 28;
  });

  const pdfBytes = await pdfDoc.save();
  const blob = new Blob([pdfBytes as any], { type: "application/pdf" });
  return new File([blob], "DocuMorph_Sample_Document.pdf", {
    type: "application/pdf",
  });
}

/**
 * Generates a colorful high-resolution sample image in client memory.
 */
export async function generateSampleImage(): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = 1600;
  canvas.height = 1000;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Rich Background Gradient
    const gradient = ctx.createLinearGradient(0, 0, 1600, 1000);
    gradient.addColorStop(0, "#0f172a");
    gradient.addColorStop(0.3, "#1e1b4b");
    gradient.addColorStop(0.7, "#311042");
    gradient.addColorStop(1, "#090d16");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 1600, 1000);

    // Glowing geometric shapes
    ctx.save();
    ctx.filter = "blur(40px)";
    ctx.fillStyle = "rgba(99, 102, 241, 0.45)";
    ctx.beginPath();
    ctx.arc(400, 350, 260, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(236, 72, 153, 0.4)";
    ctx.beginPath();
    ctx.arc(1200, 600, 300, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(6, 182, 212, 0.35)";
    ctx.beginPath();
    ctx.arc(800, 750, 220, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Center Card Graphic
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(250, 180, 1100, 640, 32);
    ctx.fill();
    ctx.stroke();

    // Text details
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 56px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText("DocuMorph Studio", 320, 310);

    ctx.fillStyle = "#a5b4fc";
    ctx.font = "28px -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    ctx.fillText("High-Fidelity Sample Graphic (1600 × 1000 px)", 320, 370);

    // Badges inside image
    const badges = [
      { label: "🔒 100% In-Browser Privacy", color: "#10b981", x: 320, y: 440 },
      { label: "⚡ Target Range Compression", color: "#6366f1", x: 670, y: 440 },
      { label: "✨ Bicubic Upscaler & Resizer", color: "#ec4899", x: 320, y: 530 },
      { label: "📄 PDF A4 / Letter Compiler", color: "#06b6d4", x: 690, y: 530 },
    ];

    badges.forEach((b) => {
      ctx.fillStyle = "rgba(15, 23, 42, 0.6)";
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, 320, 60, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 16px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(b.label, b.x + 20, b.y + 36);
    });

    ctx.fillStyle = "rgba(255, 255, 255, 0.6)";
    ctx.font = "16px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("Created on client • Ready for compression, conversion & scaling tests", 320, 680);
  }

  const blob = await new Promise<Blob>((resolve) => {
    canvas.toBlob((b) => resolve(b!), "image/jpeg", 0.95);
  });

  return new File([blob], "DocuMorph_Sample_Photo.jpg", {
    type: "image/jpeg",
  });
}
