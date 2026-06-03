import QRCode from "qrcode";
import logoImg from "@/assets/antiplag-logo.png";

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

export const generateShareImage = async (data: {
  authorName: string;
  originalityPercent: number;
  aiPercent: number;
  fileName: string;
  docType: string;
  certificateId: string;
  verifyUrl?: string;
}): Promise<string> => {
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;

  // ── Brend ranglari (sertifikat PDF bilan bir xil) ──
  const PAPER = "#fdfbf4";
  const TEAL = "#2f8f7c";
  const TEAL_DARK = "#19695a";
  const TEAL_LIGHT = "#b4dcd2";
  const NAVY = "#163c60";
  const NAVY_DARK = "#0a2640";
  const GOLD = "#b49150";
  const MUTED = "#6e7882";
  const STAMP_RED = "#8c1e23";
  const SUCCESS = "#196e32";
  const PLAG = "#b41e1e";
  const AI_C = "#1d6ea8";

  // 1) Krem qog'oz fon
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);

  // Qog'oz tolalari
  for (let i = 0; i < 3500; i++) {
    const x = Math.random() * W;
    const y = Math.random() * H;
    const len = 1 + Math.random() * 4;
    const a = Math.random() * Math.PI * 2;
    const r = Math.random();
    ctx.strokeStyle = r < 0.5 ? "#dce7da" : r < 0.8 ? "#c7d8cc" : "#e8efe6";
    ctx.lineWidth = 0.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len);
    ctx.stroke();
  }

  // 2) Guilloché fon naqshi
  ctx.lineWidth = 0.5;
  ctx.strokeStyle = TEAL_LIGHT;
  for (let y = 40; y < H - 40; y += 9) {
    ctx.beginPath();
    let prevX = 40;
    let prevY = y;
    for (let x = 40; x <= W - 40; x += 8) {
      const ny = y + Math.sin((x + y) * 0.012) * 5 + Math.cos(x * 0.008) * 2.5;
      ctx.moveTo(prevX, prevY);
      ctx.lineTo(x, ny);
      prevX = x;
      prevY = ny;
    }
    ctx.stroke();
  }

  // 3) Watermark logo va rosette markazda
  const logo = await loadImage(logoImg).catch(() => null);
  const cx = W / 2;
  const cy = H / 2 + 60;
  if (logo) {
    ctx.globalAlpha = 0.06;
    const wmS = 700;
    ctx.drawImage(logo, cx - wmS / 2, cy - wmS / 2, wmS, wmS);
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = TEAL_LIGHT;
  ctx.lineWidth = 1;
  for (let r = 220; r <= 460; r += 14) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 220, cy + Math.sin(a) * 220);
    ctx.lineTo(cx + Math.cos(a) * 460, cy + Math.sin(a) * 460);
    ctx.stroke();
  }

  // 4) Uch qatlamli ornamental ramka
  const drawRect = (x: number, y: number, w: number, h: number, color: string, lw: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.strokeRect(x, y, w, h);
  };
  drawRect(40, 40, W - 80, H - 80, TEAL, 14);
  drawRect(60, 60, W - 120, H - 120, NAVY, 3);
  drawRect(72, 72, W - 144, H - 144, GOLD, 2);
  drawRect(84, 84, W - 168, H - 168, TEAL_DARK, 1.5);

  // Burchak ornamentlari
  const corner = (x: number, y: number) => {
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = 3;
    for (let r = 16; r <= 50; r += 10) {
      ctx.strokeRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.fillStyle = TEAL;
    ctx.beginPath();
    ctx.arc(x, y, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 2;
    ctx.stroke();
  };
  corner(98, 98);
  corner(W - 98, 98);
  corner(98, H - 98);
  corner(W - 98, H - 98);

  // 5) HEADER — logo + raqam/sana
  if (logo) {
    ctx.drawImage(logo, 130, 130, 200, 200);
  }

  ctx.textAlign = "right";
  ctx.fillStyle = MUTED;
  ctx.font = "28px Helvetica, Arial, sans-serif";
  ctx.fillText("Raqami", W - 130, 175);
  ctx.fillStyle = NAVY_DARK;
  ctx.font = "bold 22px monospace";
  ctx.fillText(data.certificateId.slice(0, 23), W - 130, 215);
  ctx.fillText(data.certificateId.slice(23), W - 130, 245);

  ctx.textAlign = "center";

  // 6) SERTIFIKAT title
  ctx.fillStyle = NAVY_DARK;
  ctx.font = "bold 140px Helvetica, Arial, sans-serif";
  ctx.fillText("S E R T I F I K A T", cx, 470);

  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 320, 500);
  ctx.lineTo(cx + 320, 500);
  ctx.stroke();
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(cx - 320, 510);
  ctx.lineTo(cx + 320, 510);
  ctx.stroke();

  ctx.fillStyle = MUTED;
  ctx.font = "italic 32px Georgia, serif";
  ctx.fillText("antiplagiat tekshiruvidan o'tganligi haqida rasmiy guvohlik", cx, 555);

  // 7) Muallif ismi
  ctx.fillStyle = NAVY_DARK;
  ctx.font = "italic bold 88px Georgia, serif";
  ctx.fillText(data.authorName, cx, 700);

  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - 380, 735);
  ctx.lineTo(cx + 380, 735);
  ctx.stroke();
  ctx.fillStyle = TEAL;
  ctx.beginPath();
  ctx.arc(cx, 735, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, 735, 11, 0, Math.PI * 2);
  ctx.stroke();

  // Fayl + ish turi
  const displayName = data.fileName.length > 42 ? data.fileName.slice(0, 39) + "..." : data.fileName;
  ctx.fillStyle = NAVY_DARK;
  ctx.font = "bold 36px Helvetica, Arial, sans-serif";
  ctx.fillText(displayName, cx, 795);
  ctx.fillStyle = MUTED;
  ctx.font = "28px Helvetica, Arial, sans-serif";
  ctx.fillText(data.docType, cx, 835);

  // 8) Natija qutilari — krem fonli, sertifikat uslubida
  const boxY = 900;
  const boxW = 280;
  const boxH = 240;
  const gap = 28;
  const totalW = boxW * 3 + gap * 2;
  const startX = (W - totalW) / 2;

  const drawResultBox = (
    x: number,
    label: string,
    value: string,
    valueColor: string,
    accent: string,
  ) => {
    // Soya
    ctx.fillStyle = "rgba(10, 38, 64, 0.08)";
    drawRoundedRect(ctx, x + 4, boxY + 6, boxW, boxH, 14, "rgba(10, 38, 64, 0.08)");
    // Krem fonli karta
    drawRoundedRect(ctx, x, boxY, boxW, boxH, 14, "#fffaf0");
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    ctx.strokeRect(x, boxY, boxW, boxH);
    // Yuqori bezakli chiziq
    ctx.fillStyle = accent;
    ctx.fillRect(x, boxY, boxW, 6);
    // Label
    ctx.fillStyle = MUTED;
    ctx.font = "bold 26px Helvetica, Arial, sans-serif";
    ctx.fillText(label, x + boxW / 2, boxY + 60);
    // Value
    ctx.fillStyle = valueColor;
    ctx.font = "bold 96px Helvetica, Arial, sans-serif";
    ctx.fillText(value, x + boxW / 2, boxY + 170);
  };

  drawResultBox(startX, "ORIGINALLIK", `${data.originalityPercent}%`, SUCCESS, SUCCESS);
  drawResultBox(startX + boxW + gap, "PLAGIAT", `${100 - data.originalityPercent}%`, PLAG, PLAG);
  drawResultBox(startX + (boxW + gap) * 2, "AI", `${data.aiPercent}%`, AI_C, AI_C);

  // 9) "TASDIQLANDI" badge — muhr uslubida
  const badgeY = 1210;
  ctx.fillStyle = SUCCESS;
  drawRoundedRect(ctx, cx - 260, badgeY, 520, 90, 45, SUCCESS);
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 36px Helvetica, Arial, sans-serif";
  ctx.fillText("✓  TEKSHIRUVDAN O'TDI", cx, badgeY + 58);

  // 10) Rasmiy muhr (chap) + QR (o'ng) — sertifikat pastki qismi uslubi
  const stampCx = 240;
  const stampCy = 1480;
  const stampR = 130;
  ctx.strokeStyle = STAMP_RED;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(stampCx, stampCy, stampR, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(stampCx, stampCy, stampR - 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(stampCx, stampCy, stampR - 26, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = STAMP_RED;
  ctx.font = "bold 32px Georgia, serif";
  ctx.fillText("TASDIQLANDI", stampCx, stampCy + 6);
  ctx.font = "bold 22px Helvetica, Arial, sans-serif";
  ctx.fillText("✶", stampCx, stampCy + 40);

  // Aylana atrofidagi matn (yuqori)
  ctx.font = "bold 16px Georgia, serif";
  const topText = "★ ANTIPLAGIAT-EDU.UZ ★ RASMIY MUHR ★";
  for (let i = 0; i < topText.length; i++) {
    const ang = -Math.PI / 2 + (i - topText.length / 2 + 0.5) * 0.085;
    const tx = stampCx + Math.cos(ang) * (stampR - 18);
    const ty = stampCy + Math.sin(ang) * (stampR - 18);
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillText(topText[i], 0, 0);
    ctx.restore();
  }

  // QR kod
  const verifyOrigin =
    typeof window !== "undefined" && window.location?.origin
      ? window.location.origin
      : "https://antiplagiat-edu.uz";
  const verifyUrl =
    data.verifyUrl || `${verifyOrigin}/verify/${data.certificateId}`;

  const qrDataUrl = await QRCode.toDataURL(verifyUrl, {
    width: 600,
    margin: 0,
    color: { dark: "#0f3a52", light: "#ffffff" },
    errorCorrectionLevel: "H",
  });
  const qrImg = await loadImage(qrDataUrl);
  const qrSize = 280;
  const qrX = W - 240 - qrSize / 2;
  const qrY = stampCy - qrSize / 2;
  // Oq fon + ramka
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28);
  ctx.strokeStyle = NAVY;
  ctx.lineWidth = 3;
  ctx.strokeRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28);
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(qrX - 8, qrY - 8, qrSize + 16, qrSize + 16);
  ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

  ctx.fillStyle = MUTED;
  ctx.font = "22px Helvetica, Arial, sans-serif";
  ctx.fillText("QR kodni skanerlang", qrX + qrSize / 2, qrY + qrSize + 38);
  ctx.font = "italic 20px Helvetica, Arial, sans-serif";
  ctx.fillText("haqiqiyligini tekshirish uchun", qrX + qrSize / 2, qrY + qrSize + 64);

  // 11) Pastki brend qismi
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(180, 1700);
  ctx.lineTo(W - 180, 1700);
  ctx.stroke();

  ctx.fillStyle = NAVY_DARK;
  ctx.font = "bold 48px Helvetica, Arial, sans-serif";
  ctx.fillText("ANTIPLAGIAT-EDU.UZ", cx, 1770);

  ctx.fillStyle = MUTED;
  ctx.font = "italic 26px Georgia, serif";
  ctx.fillText("O'zbekistonning #1 antiplagiat platformasi", cx, 1815);

  ctx.fillStyle = "#94a0aa";
  ctx.font = "18px Helvetica, Arial, sans-serif";
  ctx.fillText("© 2024–2026, Antiplagiat-Edu MCHJ. Barcha huquqlar himoyalangan.", cx, 1860);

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
