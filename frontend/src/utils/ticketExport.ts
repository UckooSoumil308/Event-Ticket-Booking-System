import { formatDate, formatPrice, formatTime } from './eventVisuals';

export interface PrintableTicketData {
  bookingId: string;
  eventCode: string;
  eventName: string;
  venue: string;
  category: string;
  dateTime: string;
  tickets: number;
  totalPrice: number;
  status: string;
}

const drawRoundedRect = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) => {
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
};

/**
 * Renders a crisp dark concert E-Ticket pass (including the QR code canvas)
 * to an offscreen HTML5 Canvas and triggers a PNG download.
 */
export const renderAndDownloadTicketPng = (
  ticket: PrintableTicketData,
  qrCanvas: HTMLCanvasElement | null
): void => {
  const width = 920;
  const height = 420;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Background obsidian
  ctx.fillStyle = '#0A0A0D';
  ctx.fillRect(0, 0, width, height);

  // Main ticket card
  const cardX = 24;
  const cardY = 24;
  const cardW = width - 48;
  const cardH = height - 48;
  const stubDividerX = 635;

  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 24);
  ctx.fillStyle = '#141419';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#23232D';
  ctx.stroke();
  ctx.clip();

  // Top gradient header bar
  const grad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY);
  grad.addColorStop(0, '#8A2387');
  grad.addColorStop(0.52, '#E94057');
  grad.addColorStop(1, '#FF4D3D');
  ctx.fillStyle = grad;
  ctx.fillRect(cardX, cardY, cardW, 74);

  // Brand & Event Code
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 20px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('QUICKETS  E-PASS', cardX + 32, cardY + 44);

  ctx.font = 'bold 14px monospace';
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.fillText(ticket.eventCode, stubDividerX - 150, cardY + 43);

  // Confirmed badge on stub header
  ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
  drawRoundedRect(ctx, stubDividerX + 42, cardY + 21, 168, 32, 16);
  ctx.fill();
  ctx.fillStyle = '#A7F3D0';
  ctx.font = 'bold 13px Inter, Arial, sans-serif';
  ctx.fillText(`● ${ticket.status.toUpperCase()}`, stubDividerX + 68, cardY + 42);

  // Category Eyebrow
  ctx.fillStyle = '#FF4D3D';
  ctx.font = 'bold 13px Inter, Arial, sans-serif';
  ctx.fillText(ticket.category.toUpperCase(), cardX + 32, cardY + 114);

  // Event Name
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 30px "Plus Jakarta Sans", Arial, sans-serif';
  const title =
    ticket.eventName.length > 34
      ? `${ticket.eventName.slice(0, 31)}...`
      : ticket.eventName;
  ctx.fillText(title, cardX + 32, cardY + 154);

  // Venue / Date / Time
  ctx.fillStyle = '#A1A1B5';
  ctx.font = '16px Inter, Arial, sans-serif';
  ctx.fillText(`Venue: ${ticket.venue}`, cardX + 32, cardY + 202);
  ctx.fillText(
    `Date: ${formatDate(ticket.dateTime)}   •   Time: ${formatTime(ticket.dateTime)}`,
    cardX + 32,
    cardY + 232
  );

  // Tickets & Total Paid box
  ctx.fillStyle = '#0A0A0D';
  drawRoundedRect(ctx, cardX + 32, cardY + 260, 540, 82, 16);
  ctx.fill();
  ctx.strokeStyle = '#23232D';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#71717A';
  ctx.font = 'bold 11px Inter, Arial, sans-serif';
  ctx.fillText('TICKETS', cardX + 54, cardY + 288);
  ctx.fillText('TOTAL PAID', cardX + 240, cardY + 288);
  ctx.fillText('BOOKING ID', cardX + 410, cardY + 288);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 20px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText(
    `${ticket.tickets} ${ticket.tickets === 1 ? 'Seat' : 'Seats'}`,
    cardX + 54,
    cardY + 320
  );

  ctx.fillStyle = '#FF4D3D';
  ctx.fillText(formatPrice(ticket.totalPrice), cardX + 240, cardY + 320);

  ctx.fillStyle = '#D4D4D8';
  ctx.font = '12px monospace';
  const shortId =
    ticket.bookingId.length > 14
      ? `${ticket.bookingId.slice(0, 12)}...`
      : ticket.bookingId;
  ctx.fillText(shortId, cardX + 410, cardY + 318);

  // Vertical dashed perforation line
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = '#2D2D3A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(stubDividerX, cardY + 86);
  ctx.lineTo(stubDividerX, cardY + cardH - 12);
  ctx.stroke();
  ctx.restore();

  // QR Code on right stub
  const qrBoxSize = 176;
  const qrX = stubDividerX + (cardX + cardW - stubDividerX - qrBoxSize) / 2;
  const qrY = cardY + 108;

  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 16);
  ctx.fill();

  if (qrCanvas) {
    ctx.drawImage(qrCanvas, qrX + 12, qrY + 12, qrBoxSize - 24, qrBoxSize - 24);
  }

  ctx.fillStyle = '#A1A1B5';
  ctx.font = 'bold 11px Inter, Arial, sans-serif';
  ctx.fillText('SCAN AT VENUE GATE', qrX + 22, qrY + qrBoxSize + 28);

  ctx.restore();

  // Semi-circle ticket cutouts along top & bottom of perforation
  ctx.fillStyle = '#0A0A0D';
  ctx.beginPath();
  ctx.arc(stubDividerX, cardY, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(stubDividerX, cardY + cardH, 13, 0, Math.PI * 2);
  ctx.fill();

  const dataUrl = canvas.toDataURL('image/png');
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = `ticket-${ticket.eventCode.toLowerCase()}.png`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
