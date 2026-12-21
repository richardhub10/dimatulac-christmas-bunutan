/**
 * Dimatulac Christmas Bunutan — One-Tap Keepsake Ticket PNG Generator
 * Renders a high-resolution (1080x1350) festive Secret Santa souvenir card
 * featuring the Dimatulac Family watercolor illustration and crimson "D" wax seal.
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

  function drawWaxSeal(ctx, cx, cy, r) {
    // Outer shadow halo
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(158, 27, 38, 0.35)';
    ctx.fill();

    // Main crimson wax disc
    const grad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 4, cx, cy, r);
    grad.addColorStop(0, '#d92b3a');
    grad.addColorStop(0.6, '#9e1b26');
    grad.addColorStop(1, '#690e16');
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#f3d57a';
    ctx.lineWidth = 3.5;
    ctx.stroke();

    // Inner dashed gold ring
    ctx.beginPath();
    ctx.setLineDash([5, 4]);
    ctx.arc(cx, cy, r - 9, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(243, 213, 122, 0.75)';
    ctx.lineWidth = 1.8;
    ctx.stroke();
    ctx.setLineDash([]);

    // Monogram "D"
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fce79c';
    ctx.font = '800 34px "Playfair Display", Georgia, serif';
    ctx.fillText('D', cx, cy + 2);
    ctx.restore();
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

  function loadFamilyPortrait(src) {
    return new Promise((resolve) => {
      if (typeof Image === 'undefined') {
        resolve(null);
        return;
      }
      const img = new Image();
      let settled = false;
      const done = (val) => {
        if (settled) return;
        settled = true;
        resolve(val);
      };
      const timer = setTimeout(() => done(null), 2200);
      img.onload = () => {
        clearTimeout(timer);
        done(img);
      };
      img.onerror = () => {
        clearTimeout(timer);
        done(null);
      };
      img.src = src;
    });
  }

  async function generateAndDownloadTicket({ giver, recipient, budget, drawnDateText, seed }) {
    const W = 1080;
    const H = 1350;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const portraitImg = await loadFamilyPortrait('family-portrait.jpg');

    // 1. Deep Evergreen Festive Background
    const bgGrad = ctx.createLinearGradient(0, 0, W, H);
    bgGrad.addColorStop(0, '#061a13');
    bgGrad.addColorStop(0.5, '#0c3023');
    bgGrad.addColorStop(1, '#071f16');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, W, H);

    // Warm candlelight glow
    const glow = ctx.createRadialGradient(W / 2, 260, 40, W / 2, 260, 520);
    glow.addColorStop(0, 'rgba(212, 175, 55, 0.22)');
    glow.addColorStop(1, 'rgba(212, 175, 55, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Ambient decorative snow dots
    for (let i = 0; i < 60; i++) {
      const sx = (i * 197 + 53) % W;
      const sy = (i * 263 + 89) % H;
      const sr = (i % 4) + 1.4;
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 250, 235, ${0.12 + (i % 5) * 0.05})`;
      ctx.fill();
    }

    // 2. Outer Gold Decorative Frame
    roundRect(ctx, 42, 42, W - 84, H - 84, 34);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.stroke();

    roundRect(ctx, 58, 58, W - 116, H - 116, 26);
    ctx.strokeStyle = 'rgba(243, 213, 122, 0.3)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // 3. Top Header & Star Emblem
    ctx.beginPath();
    ctx.arc(W / 2, 128, 36, 0, Math.PI * 2);
    ctx.fillStyle = '#9e1b26';
    ctx.fill();
    ctx.strokeStyle = '#f3d57a';
    ctx.lineWidth = 3;
    ctx.stroke();
    drawStar(ctx, W / 2, 128, 5, 19, 8, '#f3d57a');

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f3d57a';
    ctx.font = '700 23px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('MALIGAYANG PASKO  •  DIMATULAC FAMILY REUNION', W / 2, 204);

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 52px "Playfair Display", Georgia, serif';
    ctx.fillText('Christmas Bunutan Ticket', W / 2, 268);

    // 4. Drawn By Pill
    roundRect(ctx, 180, 298, W - 360, 54, 27);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(212, 175, 55, 0.45)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#e5efe9';
    ctx.font = '600 24px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(`Drawn by: ${giver.name} (${giver.family})`, W / 2, 333);

    // 5. Center Parchment Reveal Card with Embedded Dimatulac Family Portrait
    const cardX = 96;
    const cardY = 384;
    const cardW = W - 192;
    const cardH = 770;

    ctx.save();
    roundRect(ctx, cardX, cardY, cardW, cardH, 30);
    ctx.fillStyle = '#f6ede2';
    ctx.fill();
    ctx.clip();

    // Draw the Dimatulac Family watercolor illustration cleanly in the bottom portion of the parchment card
    if (portraitImg && portraitImg.naturalWidth > 0) {
      // Crop the portrait from 42% downward (showing full altar + every family member)
      const srcY = Math.round(portraitImg.naturalHeight * 0.44);
      const srcH = portraitImg.naturalHeight - srcY;
      const drawW = cardW;
      const drawH = Math.round(drawW * (srcH / portraitImg.naturalWidth));
      const drawY = cardY + cardH - drawH + 18;
      ctx.drawImage(
        portraitImg,
        0,
        srcY,
        portraitImg.naturalWidth,
        srcH,
        cardX,
        drawY,
        drawW,
        drawH
      );

      // Soft warm parchment fade blending top edge of portrait into the text zone
      const fadeGrad = ctx.createLinearGradient(0, drawY - 10, 0, drawY + 115);
      fadeGrad.addColorStop(0, '#f6ede2');
      fadeGrad.addColorStop(1, 'rgba(246, 237, 226, 0)');
      ctx.fillStyle = fadeGrad;
      ctx.fillRect(cardX, drawY - 12, cardW, 130);
    }

    // Top holiday accent strip inside card
    const stripGrad = ctx.createLinearGradient(cardX, cardY, cardX + cardW, cardY);
    stripGrad.addColorStop(0, '#9e1b26');
    stripGrad.addColorStop(0.5, '#d4af37');
    stripGrad.addColorStop(1, '#17523c');
    ctx.fillStyle = stripGrad;
    ctx.fillRect(cardX, cardY, cardW, 12);
    ctx.restore();

    // Gold border around the parchment card
    roundRect(ctx, cardX, cardY, cardW, cardH, 30);
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Embossed Crimson & Gold "D" Wax Seal at top of parchment card
    drawWaxSeal(ctx, W / 2, cardY + 56, 36);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#9e1b26';
    ctx.font = '700 23px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('YOU ARE BUYING A GIFT FOR:', W / 2, cardY + 132);

    // Recipient Name (auto-fitted)
    const nameFontSize = fitFontSize(
      ctx,
      recipient.name,
      cardW - 88,
      78,
      42,
      '800 {size}px "Playfair Display", Georgia, serif'
    );
    ctx.fillStyle = '#0b291e';
    ctx.font = `800 ${nameFontSize}px "Playfair Display", Georgia, serif`;
    ctx.fillText(recipient.name, W / 2, cardY + 220);

    // Recipient Family Pill
    ctx.font = '700 27px "Plus Jakarta Sans", -apple-system, sans-serif';
    const famWidth = Math.min(cardW - 120, Math.max(300, ctx.measureText(recipient.family).width + 80));
    roundRect(ctx, W / 2 - famWidth / 2, cardY + 246, famWidth, 56, 28);
    ctx.fillStyle = '#fcf6e1';
    ctx.fill();
    ctx.strokeStyle = '#d4af37';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#8b6512';
    ctx.fillText(recipient.family, W / 2, cardY + 283);

    // Pool & Budget summary line
    ctx.fillStyle = '#3c4a42';
    ctx.font = '700 22px "Plus Jakarta Sans", -apple-system, sans-serif';
    const budgetPart = budget ? `  •  Gift Budget: ${budget}` : '';
    ctx.fillText(`${giver.group} Pool${budgetPart}  •  Locked & Verified`, W / 2, cardY + 340);

    // 6. Footer Details
    ctx.fillStyle = '#f3d57a';
    ctx.font = '600 25px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText('Shhh! Keep it a secret until exchange gift!', W / 2, 1208);

    ctx.fillStyle = 'rgba(229, 239, 233, 0.78)';
    ctx.font = '500 21px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillText(`Drawn on ${drawnDateText || 'Christmas Reunion'}  •  Code: ${seed}`, W / 2, 1254);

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
