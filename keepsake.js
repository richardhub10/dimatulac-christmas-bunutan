/**
 * Dimatulac Christmas Bunutan — One-Tap Keepsake Ticket PNG Generator
 * Renders a high-resolution (1080x1350) festive Secret Santa ticket
 * directly on an offscreen HTML5 Canvas for instant phone gallery download.
 */
(function (global) {
  'use strict';

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawStar(ctx, cx, cy, spikes, outerR, innerR, fill) {
    let rot = (Math.PI / 2) * 3;
    const step = Math.PI / spikes;
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    for (let i = 0; i < spikes; i++) {
      ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
      rot += step;
      ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
      rot += step;
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  }

  function fitFontSize(ctx, text, maxWidth, startSize, minSize, fontTemplate) {
    let size = startSize;
    while (size > minSize) {
      ctx.font = fontTemplate.replace('{size}', size);
      if (ctx.measureText(text).width <= maxWidth) break;
      size -= 2;
    }
    return size;
  }

  function generateAndDownloadTicket({ giver, recipient, budget, drawnDateText, seed }) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    // 1. Deep Evergreen Festive Background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#061a13');
    bgGrad.addColorStop(0.5, '#0c3023');
    bgGrad.addColorStop(1, '#071f16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Subtle warm radial glow
    const glow = ctx.createRadialGradient(W / 2, 340, 40, W / 2, 340, 560);
    glow.addColorStop(0, 'rgba(212, 175, 55, 0.22)');
    glow.addColorStop(1, 'rgba(212, 175, 55, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Ambient decorative snow dots
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 197 + 53) % W);
      const sy = ((i * 263 + 89) % H);
      const sr = (i % 4) + 1.5;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 250, 235, ${0.12 + (i % 5) * 0.06})`;
      ctx.fill();
    }

    // 2. Outer Gold Decorative Frame
    roundRect(ctx, 46, 46, W - 92, H - 92, 36);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.stroke();

    roundRect(ctx, 64, 64, W - 128, H - 128, 26);
    ctx.strokeStyle = 'rgba(243, 213, 122, 0.32)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3. Top Ribbon Header & Star Emblem
    ctx.beginPath();
    ctx.arc(W / 2, 165, 44, 0, Math.PI * 2);
    ctx.fillStyle = '#9e1b26';
    ctx.fill();
    ctx.strokeStyle = '#f3d57a';
    ctx.lineWidth = 3;
    ctx.stroke();
    drawStar(ctx, W / 2, 165, 5, 24, 10, '#f3d57a');

    ctx.textAlign = 'center';
    ctx.fillStyle = '#f3d57a';
    ctx.font = '700 26px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('MALIGAYANG PASKO  •  FAMILY REUNION', W / 2, 262);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 58px "Playfair Display", Georgia, serif';
    ctx.fillText('Dimatulac Christmas', W / 2, 336);
    ctx.fillText('Bunutan Ticket', W / 2, 404);

    // 4. Drawn By Pill
    roundRect(ctx, 190, 444, W - 380, 62, 31);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#e5efe9';
    ctx.font = '600 26px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(`Drawn by: ${giver.name} (${giver.family})`, W / 2, 484);

    // 5. Snow Parchment Center Reveal Card
    const cardX = 110;
    const cardY = 550;
    const cardW = W - 220;
    const cardH = 470;

    roundRect(ctx, cardX, cardY, cardW, cardH, 32);
    ctx.fillStyle = '#fdfbf7';
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Top crimson accent strip inside card
    ctx.save();
    roundRect(ctx, cardX, cardY, cardW, cardH, 32);
    ctx.clip();
    const stripGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY);
    stripGrad.addColorStop(0, '#9e1b26');
    stripGrad.addColorStop(0.5, '#d4af37');
    stripGrad.addColorStop(1, '#17523c');
    ctx.fillStyle = stripGrad;
    ctx.fillRect(cardX, cardY, cardW, 14);
    ctx.restore();

    ctx.fillStyle = '#9e1b26';
    ctx.font = '700 25px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('YOU ARE BUYING A GIFT FOR:', W / 2, cardY + 100);

    // Recipient Name (auto-fitted)
    const nameFontSize = fitFontSize(
      ctx,
      recipient.name,
      cardW - 96,
      86,
      44,
      '800 {size}px "Playfair Display", Georgia, serif'
    );
    ctx.fillStyle = '#0b291e';
    ctx.font = `800 ${nameFontSize}px "Playfair Display", Georgia, serif`;
    ctx.fillText(recipient.name, W / 2, cardY + 230);

    // Recipient Family Pill
    ctx.font = '700 30px "Plus Jakarta Sans", -apple-system, sans-serif';
    const famWidth = Math.min(cardW - 120, Math.max(320, ctx.measureText(recipient.family).width + 88));
    roundRect(ctx, W / 2 - famWidth / 2, cardY + 275, famWidth, 66, 33);
    ctx.fillStyle = '#fcf6e1';
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#8b6512';
    ctx.fillText(recipient.family, W / 2, cardY + 318);

    // Pool & budget badge
    ctx.fillStyle = '#5a6b62';
    ctx.font = '600 24px "Plus Jakarta Sans", -apple-system, sans-serif';
    const budgetPart = budget ? `  •  Budget: ${budget}` : '';
    ctx.fillText(`${giver.group} Pool${budgetPart}  •  Locked & Verified`, W / 2, cardY + 412);

    // 6. Footer Details
    ctx.fillStyle = '#f3d57a';
    ctx.font = '600 27px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('Shhh! Keep it a secret until exchange gift!', W / 2, 1105);

    ctx.fillStyle = 'rgba(229, 239, 233, 0.78)';
    ctx.font = '500 22px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(`Drawn on ${drawnDateText || 'Christmas Reunion'}  •  Code: ${seed}`, W / 2, 1168);

    ctx.fillStyle = 'rgba(243, 213, 122, 0.65)';
    ctx.font = '600 20px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('DIMATULAC FAMILY REUNION  •  MERRY CHRISTMAS', W / 2, 1226);

    // 7. Trigger PNG Download
    const safeName = String(giver.name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const filename = `dimatulac-bunutan-ticket-${safeName || 'keepsake'}.png`;

    const dataUrl = canvas.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return filename;
  }

  global.BunutanKeepsake = {
    generateAndDownloadTicket
  };
})(window);
