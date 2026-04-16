export const generateShareImage = async (data: {
  authorName: string;
  originalityPercent: number;
  aiPercent: number;
  fileName: string;
  docType: string;
  certificateId: string;
}): Promise<string> => {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext("2d")!;

  // Background gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 1920);
  grad.addColorStop(0, "#0f172a");
  grad.addColorStop(0.5, "#1e293b");
  grad.addColorStop(1, "#0f172a");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1080, 1920);

  // Decorative circles
  ctx.globalAlpha = 0.06;
  ctx.fillStyle = "#3b82f6";
  ctx.beginPath();
  ctx.arc(900, 300, 400, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(180, 1600, 350, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Gold top line
  ctx.strokeStyle = "#c8aa3c";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(140, 280);
  ctx.lineTo(940, 280);
  ctx.stroke();

  // "SERTIFIKAT" header
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 72px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("SERTIFIKAT", 540, 380);

  // Subtitle
  ctx.fillStyle = "#94a3b8";
  ctx.font = "28px sans-serif";
  ctx.fillText("ANTIPLAGIAT TEKSHIRUV NATIJASI", 540, 430);

  // Gold line
  ctx.strokeStyle = "#c8aa3c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(280, 460);
  ctx.lineTo(800, 460);
  ctx.stroke();

  // Author name
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 52px sans-serif";
  ctx.fillText(data.authorName, 540, 560);

  // Intro text
  ctx.fillStyle = "#94a3b8";
  ctx.font = "26px sans-serif";
  ctx.fillText("ning ilmiy ishi tekshiruvdan muvaffaqiyatli o'tdi", 540, 610);

  // File name
  ctx.fillStyle = "#e2e8f0";
  ctx.font = "bold 32px sans-serif";
  const displayName = data.fileName.length > 35 ? data.fileName.slice(0, 32) + "..." : data.fileName;
  ctx.fillText(displayName, 540, 680);

  // Doc type
  ctx.fillStyle = "#64748b";
  ctx.font = "26px sans-serif";
  ctx.fillText(data.docType, 540, 720);

  // Result boxes
  const boxY = 810;
  const boxW = 260;
  const boxH = 200;
  const gap = 30;
  const startX = (1080 - boxW * 3 - gap * 2) / 2;

  // Box 1 - Originallik
  drawRoundedRect(ctx, startX, boxY, boxW, boxH, 20, "rgba(76, 175, 80, 0.15)");
  ctx.strokeStyle = "rgba(76, 175, 80, 0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#94a3b8";
  ctx.font = "22px sans-serif";
  ctx.fillText("ORIGINALLIK", startX + boxW / 2, boxY + 50);
  ctx.fillStyle = "#4caf50";
  ctx.font = "bold 72px sans-serif";
  ctx.fillText(`${data.originalityPercent}%`, startX + boxW / 2, boxY + 140);

  // Box 2 - Plagiat
  const b2x = startX + boxW + gap;
  drawRoundedRect(ctx, b2x, boxY, boxW, boxH, 20, "rgba(244, 67, 54, 0.15)");
  ctx.strokeStyle = "rgba(244, 67, 54, 0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#94a3b8";
  ctx.font = "22px sans-serif";
  ctx.fillText("PLAGIAT", b2x + boxW / 2, boxY + 50);
  ctx.fillStyle = "#f44336";
  ctx.font = "bold 72px sans-serif";
  ctx.fillText(`${100 - data.originalityPercent}%`, b2x + boxW / 2, boxY + 140);

  // Box 3 - AI
  const b3x = b2x + boxW + gap;
  drawRoundedRect(ctx, b3x, boxY, boxW, boxH, 20, "rgba(33, 150, 243, 0.15)");
  ctx.strokeStyle = "rgba(33, 150, 243, 0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = "#94a3b8";
  ctx.font = "22px sans-serif";
  ctx.fillText("AI", b3x + boxW / 2, boxY + 50);
  ctx.fillStyle = "#2196f3";
  ctx.font = "bold 72px sans-serif";
  ctx.fillText(`${data.aiPercent}%`, b3x + boxW / 2, boxY + 140);

  // Passed badge
  if (data.originalityPercent >= 70) {
    drawRoundedRect(ctx, 340, 1080, 400, 70, 35, "#4caf50");
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px sans-serif";
    ctx.fillText("✓ TEKSHIRUVDAN O'TDI", 540, 1125);
  }

  // Certificate ID
  ctx.fillStyle = "#64748b";
  ctx.font = "22px sans-serif";
  ctx.fillText(`Sertifikat: ${data.certificateId}`, 540, 1210);

  // Divider
  ctx.strokeStyle = "#c8aa3c";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(200, 1300);
  ctx.lineTo(880, 1300);
  ctx.stroke();

  // Platform branding
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 44px sans-serif";
  ctx.fillText("antiplagiat-edu.uz", 540, 1400);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "24px sans-serif";
  ctx.fillText("O'zbekistonning #1 antiplagiat platformasi", 540, 1450);

  // CTA
  drawRoundedRect(ctx, 280, 1520, 520, 80, 40, "#3b82f6");
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 30px sans-serif";
  ctx.fillText("Siz ham tekshiring →", 540, 1570);

  // Bottom note
  ctx.fillStyle = "#475569";
  ctx.font = "20px sans-serif";
  ctx.fillText("QR kod orqali sertifikatni tekshiring", 540, 1700);

  return canvas.toDataURL("image/png");
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number, y: number, w: number, h: number,
  r: number, fill: string
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
