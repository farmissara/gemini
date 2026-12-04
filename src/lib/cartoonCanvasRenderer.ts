import type { AppLanguage, OrganizationType } from '../types';
import {
  computeCartoonAnimationFrame,
  getCartoonMascotProfile,
  getCartoonSpeechText,
} from './cartoonPresenterData';
import type { ModuleShowcaseCategory } from '../data/moduleVideoCatalog';

export interface DrawCartoonPresenterOptions {
  ctx: CanvasRenderingContext2D;
  x: number;
  y: number;
  scale?: number;
  organizationType: OrganizationType;
  moduleId: ModuleShowcaseCategory;
  sceneIndex: number;
  sceneCount: number;
  elapsedSec: number;
  lang: AppLanguage;
  accentHex: string;
  speechText?: string;
}

function drawRoundedBubble(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const chars = Array.from(text);
  const lines: string[] = [];
  let current = '';
  for (const ch of chars) {
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current.length > 0) {
      lines.push(current.trimEnd());
      current = ch === ' ' ? '' : ch;
    } else {
      current = next;
    }
  }
  if (current.trim().length > 0) {
    lines.push(current.trimEnd());
  }
  return lines;
}

export function drawCartoonPresenterCanvas({
  ctx,
  x,
  y,
  scale = 1,
  organizationType,
  moduleId,
  sceneIndex,
  sceneCount,
  elapsedSec,
  lang,
  accentHex,
  speechText,
}: DrawCartoonPresenterOptions) {
  const mascot = getCartoonMascotProfile(organizationType);
  const anim = computeCartoonAnimationFrame({
    elapsedSec,
    sceneIndex,
    sceneCount,
    isPlaying: true,
    reducedMotion: false,
  });
  const bubbleText =
    speechText ?? getCartoonSpeechText(organizationType, moduleId, sceneIndex, lang);

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  // Soft stage spotlight aura behind mascot
  const glow = ctx.createRadialGradient(84, 96, 12, 84, 96, 92);
  glow.addColorStop(0, `${accentHex}44`);
  glow.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(84, 96, 92, 0, Math.PI * 2);
  ctx.fill();

  // Mascot animated group
  ctx.save();
  ctx.translate(76, 118 + anim.bobY);

  // Shoulders & torso
  ctx.fillStyle = mascot.outfitPrimaryHex;
  ctx.beginPath();
  ctx.roundRect(-42, 6, 84, 66, [28, 28, 12, 12]);
  ctx.fill();

  // Collar / Shirt V-detail
  ctx.fillStyle = mascot.outfitSecondaryHex;
  ctx.beginPath();
  ctx.moveTo(-14, 6);
  ctx.lineTo(14, 6);
  ctx.lineTo(0, 32);
  ctx.closePath();
  ctx.fill();

  // Tie or Badge
  if (mascot.collarStyle === 'tie') {
    ctx.fillStyle = mascot.accentHex;
    ctx.beginPath();
    ctx.moveTo(-4, 14);
    ctx.lineTo(4, 14);
    ctx.lineTo(6, 44);
    ctx.lineTo(0, 50);
    ctx.lineTo(-6, 44);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(14, 30, 18, 12, 3);
    ctx.fill();
    ctx.fillStyle = mascot.accentHex;
    ctx.fillRect(16, 33, 10, 3);
  }

  // Left resting/tablet arm
  ctx.save();
  ctx.translate(-42, 22);
  ctx.rotate(0.18);
  ctx.fillStyle = mascot.outfitPrimaryHex;
  ctx.beginPath();
  ctx.roundRect(-10, -4, 18, 36, 9);
  ctx.fill();
  ctx.fillStyle = mascot.skinHex;
  ctx.beginPath();
  ctx.arc(-1, 34, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Right pointing/waving arm
  ctx.save();
  ctx.translate(40, 18);
  ctx.rotate((anim.armWaveDeg * Math.PI) / 180);
  ctx.fillStyle = mascot.outfitPrimaryHex;
  ctx.beginPath();
  ctx.roundRect(-6, -6, 18, 40, 9);
  ctx.fill();
  ctx.fillStyle = mascot.skinHex;
  ctx.beginPath();
  ctx.arc(3, 36, 8.5, 0, Math.PI * 2);
  ctx.fill();
  // Cute pointer baton
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(6, 34);
  ctx.lineTo(26, 22);
  ctx.stroke();
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(28, 21, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Neck
  ctx.fillStyle = mascot.skinHex;
  ctx.fillRect(-10, -8, 20, 18);

  // Head + Hair + Face
  ctx.save();
  ctx.translate(0, -34);
  ctx.rotate((anim.headTiltDeg * Math.PI) / 180);

  // Ears
  ctx.fillStyle = mascot.skinHex;
  ctx.beginPath();
  ctx.arc(-32, 2, 7, 0, Math.PI * 2);
  ctx.arc(32, 2, 7, 0, Math.PI * 2);
  ctx.fill();

  // Hair back
  ctx.fillStyle = mascot.hairHex;
  ctx.beginPath();
  ctx.arc(0, -6, 35, Math.PI, 0);
  ctx.fill();

  // Face oval
  ctx.fillStyle = mascot.skinHex;
  ctx.beginPath();
  ctx.roundRect(-30, -30, 60, 62, 28);
  ctx.fill();

  // Hair bangs
  ctx.fillStyle = mascot.hairHex;
  ctx.beginPath();
  ctx.moveTo(-31, -10);
  ctx.quadraticCurveTo(-18, -36, 0, -33);
  ctx.quadraticCurveTo(22, -36, 31, -10);
  ctx.quadraticCurveTo(18, -22, 2, -16);
  ctx.quadraticCurveTo(-14, -22, -31, -10);
  ctx.closePath();
  ctx.fill();

  // Rosy cheeks
  ctx.fillStyle = 'rgba(244, 114, 182, 0.32)';
  ctx.beginPath();
  ctx.ellipse(-16, 8, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.ellipse(16, 8, 6, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Eyes (blink aware)
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 2.4;
  if (anim.isBlinking) {
    ctx.beginPath();
    ctx.moveTo(-16, -2);
    ctx.lineTo(-8, -2);
    ctx.moveTo(8, -2);
    ctx.lineTo(16, -2);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-12, -3, 4.2, 0, Math.PI * 2);
    ctx.arc(12, -3, 4.2, 0, Math.PI * 2);
    ctx.fill();
    // Eye sparkle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-10.8, -4.5, 1.5, 0, Math.PI * 2);
    ctx.arc(13.2, -4.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Animated talking mouth
  const mouthH = 2.5 + anim.mouthOpenRatio * 6.5;
  ctx.fillStyle = '#991b1b';
  ctx.beginPath();
  ctx.ellipse(0, 13, 7.5, mouthH, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fca5a5';
  ctx.beginPath();
  ctx.ellipse(0, 13 + mouthH * 0.38, 4.5, mouthH * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();

  // Celebration stars on last scene
  if (anim.isCelebrating) {
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(-44, -26, 4.2, 0, Math.PI * 2);
    ctx.arc(46, -22, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore(); // end head
  ctx.restore(); // end mascot body

  // Comic speech bubble to the right of mascot
  const bubbleX = 166;
  const bubbleY = 18;
  const bubbleW = 248;
  const bubbleH = 98;

  drawRoundedBubble(ctx, bubbleX, bubbleY, bubbleW, bubbleH, 16);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Bubble pointer tail
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(bubbleX + 2, bubbleY + 52);
  ctx.lineTo(bubbleX - 16, bubbleY + 62);
  ctx.lineTo(bubbleX + 2, bubbleY + 70);
  ctx.closePath();
  ctx.fill();

  // Mascot Name Tag inside bubble
  const fontFamily = "'Plus Jakarta Sans', 'Sarabun', 'Noto Sans Thai', sans-serif";
  ctx.fillStyle = accentHex;
  ctx.font = `800 13px ${fontFamily}`;
  ctx.fillText(lang === 'th' ? mascot.nameTh : mascot.nameEn, bubbleX + 16, bubbleY + 24);

  // Spoken Cartoon Line
  ctx.fillStyle = '#0f172a';
  ctx.font = `700 14.5px ${fontFamily}`;
  const lines = wrapTextLines(ctx, bubbleText, bubbleW - 32).slice(0, 3);
  lines.forEach((line, idx) => {
    ctx.fillText(line, bubbleX + 16, bubbleY + 46 + idx * 19);
  });

  ctx.restore();
}
