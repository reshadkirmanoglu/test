// src/lib/videoLessonRenderer.ts
// ATROQ Education - Real HTML5 Canvas + Web Audio Video Lesson Renderer & Exporter

export type VideoAspectRatio = '16:9' | '9:16' | '1:1';
export type VideoVisualStyle =
  | '3d_animation'
  | 'realistic_teacher'
  | 'scientific_visual'
  | 'cinematic_explainer'
  | 'infographic_animation';
export type VideoVoiceOption = 'male' | 'female' | 'silent';

export interface VideoScene {
  sceneNumber: number;
  title: string;
  durationSec: number;
  experimentPhase?: 'setup' | 'execution' | 'result' | 'explain';
  narration: string;
  subtitle: string;
  onScreenTitle: string;
  formula?: string;
  bulletPoints?: string[];
  visualCategory?: string;
  accentColor?: string;
  svgPrompt?: string;
  svgCode?: string;
  audioDataUrl?: string | null;
}

export interface VideoLessonScript {
  title: string;
  pedagogicalSummary?: string;
  durationSeconds: number;
  aspectRatio: VideoAspectRatio;
  visualStyle: VideoVisualStyle;
  voiceOption: VideoVoiceOption;
  scenes: VideoScene[];
}

export function getCanvasDimensions(aspectRatio: VideoAspectRatio): { width: number; height: number } {
  if (aspectRatio === '9:16') return { width: 720, height: 1280 };
  if (aspectRatio === '1:1') return { width: 960, height: 960 };
  return { width: 1280, height: 720 };
}

/**
 * Wrap text into lines fitting maxWidth on a 2D canvas
 */
function wrapCanvasText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const words = (text || '').split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const test = current ? `${current} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = w;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

/**
 * Convert an SVG string to an HTMLImageElement for crisp canvas compositing
 */
export function svgToImage(svgCode: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (!svgCode || !svgCode.includes('<svg')) return resolve(null);
    const blob = new Blob([svgCode], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(null);
    };
    img.src = url;
  });
}

/**
 * Draw subject-aware 3D/2D animated background graphics for a scene
 */
function drawSubjectAnimation(
  ctx: CanvasRenderingContext2D,
  category: string,
  t: number, // elapsed seconds
  area: { x: number; y: number; w: number; h: number },
  accent: string
) {
  const cx = area.x + area.w / 2;
  const cy = area.y + area.h / 2;
  const minDim = Math.min(area.w, area.h);

  ctx.save();
  ctx.beginPath();
  ctx.rect(area.x, area.y, area.w, area.h);
  ctx.clip();

  if (category === 'physics_experiment') {
    // Animated Piston Cylinder + Burner Flame + Pressure Gauge + Accelerating Molecules
    const cylW = Math.min(area.w * 0.48, 240);
    const cylH = area.h * 0.62;
    const cylX = cx - cylW * 0.65;
    const cylY = area.y + area.h * 0.14;
    const compression = Math.sin(t * 1.1) * 0.5 + 0.5; // 0..1
    const pistonY = cylY + 26 + compression * (cylH * 0.36);

    // Cylinder walls
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cylX, cylY);
    ctx.lineTo(cylX, cylY + cylH);
    ctx.lineTo(cylX + cylW, cylY + cylH);
    ctx.lineTo(cylX + cylW, cylY);
    ctx.stroke();

    // Heated gas glow
    const gasGrad = ctx.createLinearGradient(cylX, pistonY, cylX, cylY + cylH);
    gasGrad.addColorStop(0, 'rgba(56, 189, 248, 0.25)');
    gasGrad.addColorStop(1, `rgba(249, 115, 22, ${0.15 + compression * 0.25})`);
    ctx.fillStyle = gasGrad;
    ctx.fillRect(cylX + 3, pistonY, cylW - 6, cylY + cylH - pistonY - 2);

    // Gas molecules bouncing inside active cylinder volume
    const speedMult = 1.2 + compression * 1.6;
    for (let i = 0; i < 14; i++) {
      const mx = cylX + 14 + ((Math.sin(t * speedMult * (1 + (i % 3) * 0.3) + i * 2.1) * 0.5 + 0.5) * (cylW - 28));
      const my = pistonY + 12 + ((Math.cos(t * speedMult * (1.1 + (i % 4) * 0.25) + i * 3.7) * 0.5 + 0.5) * Math.max(20, cylY + cylH - pistonY - 24));
      ctx.fillStyle = i % 2 === 0 ? '#38bdf8' : '#fb923c';
      ctx.beginPath();
      ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Moving piston head & rod
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(cylX + 3, pistonY - 12, cylW - 6, 12);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(cylX + cylW / 2 - 5, cylY - 12, 10, pistonY - cylY);

    // Burner flame under cylinder
    const flameH = 16 + Math.sin(t * 14) * 4 + compression * 10;
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.ellipse(cylX + cylW / 2, cylY + cylH + 14, 22, flameH * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pressure Manometer Gauge on right
    const gCx = cylX + cylW + 75;
    const gCy = cy;
    const gR = 42;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(gCx, gCy, gR, 0, Math.PI * 2);
    ctx.stroke();
    const needleAngle = -Math.PI * 0.75 + compression * Math.PI * 1.1;
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gCx, gCy);
    ctx.lineTo(gCx + Math.cos(needleAngle) * (gR - 8), gCy + Math.sin(needleAngle) * (gR - 8));
    ctx.stroke();
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 13px system-ui, sans-serif';
    ctx.fillText(`P = ${(1.0 + compression * 1.4).toFixed(1)} atm`, gCx - 38, gCy + gR + 22);
  } else if (category === 'physics_electric') {
    // Animated Electric Circuit + Glowing Bulb + Moving Electrons
    const rx = area.x + area.w * 0.18;
    const ry = area.y + area.h * 0.22;
    const rw = area.w * 0.64;
    const rh = area.h * 0.56;
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 4;
    ctx.strokeRect(rx, ry, rw, rh);

    // Glowing bulb on top wire
    const bulbX = rx + rw / 2;
    const bulbY = ry;
    const glow = 0.55 + Math.sin(t * 4) * 0.25;
    const bGrad = ctx.createRadialGradient(bulbX, bulbY, 4, bulbX, bulbY, 34);
    bGrad.addColorStop(0, `rgba(253, 224, 71, ${glow})`);
    bGrad.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = bGrad;
    ctx.beginPath();
    ctx.arc(bulbX, bulbY, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(bulbX, bulbY, 12, 0, Math.PI * 2);
    ctx.fill();

    // Moving electrons along perimeter
    const perim = 2 * (rw + rh);
    for (let i = 0; i < 12; i++) {
      const d = ((t * 95 + (i * perim) / 12) % perim);
      let ex = rx, ey = ry;
      if (d < rw) { ex = rx + d; ey = ry; }
      else if (d < rw + rh) { ex = rx + rw; ey = ry + (d - rw); }
      else if (d < 2 * rw + rh) { ex = rx + rw - (d - rw - rh); ey = ry + rh; }
      else { ex = rx; ey = ry + rh - (d - 2 * rw - rh); }
      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(ex, ey, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (category === 'chemistry_reaction') {
    // Animated Laboratory Beaker + Color-Changing Solution + Rising Bubbles
    const bkW = 140;
    const bkH = 160;
    const bkX = cx - bkW / 2;
    const bkY = cy - bkH / 2 + 15;
    const phase = Math.sin(t * 0.8) * 0.5 + 0.5;
    const liqH = bkH * 0.62;
    const liqY = bkY + bkH - liqH;

    ctx.fillStyle = phase > 0.5 ? 'rgba(16, 185, 129, 0.45)' : 'rgba(56, 189, 248, 0.45)';
    ctx.fillRect(bkX + 4, liqY, bkW - 8, liqH - 4);

    // Rising bubbles
    for (let i = 0; i < 12; i++) {
      const bx = bkX + 18 + ((i * 23) % (bkW - 36));
      const by = bkY + bkH - 12 - ((t * (45 + (i % 3) * 20) + i * 19) % (liqH - 12));
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, 4 + (i % 3) * 2, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bkX, bkY);
    ctx.lineTo(bkX, bkY + bkH);
    ctx.lineTo(bkX + bkW, bkY + bkH);
    ctx.lineTo(bkX + bkW, bkY);
    ctx.stroke();
  } else if (category === 'geography_map') {
    // Rotating Globe Grid + Climate / Wind Arcs
    const r = minDim * 0.34;
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.5)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
    for (let i = -2; i <= 2; i++) {
      const latY = cy + (i * r) / 3;
      const latRx = Math.sqrt(Math.max(1, r * r - Math.pow((i * r) / 3, 2)));
      ctx.beginPath();
      ctx.ellipse(cx, latY, latRx, 8, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    const lonOffset = Math.sin(t * 0.9) * r * 0.7;
    ctx.strokeStyle = '#34d399';
    ctx.beginPath();
    ctx.ellipse(cx, cy, Math.abs(lonOffset) + 12, r, 0, 0, Math.PI * 2);
    ctx.stroke();
  } else if (category === 'history_timeline') {
    // Glowing Chronological Timeline with Animated Milestones
    const startX = area.x + 36;
    const endX = area.x + area.w - 36;
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(startX, cy);
    ctx.lineTo(endX, cy);
    ctx.stroke();

    for (let i = 0; i < 4; i++) {
      const mx = startX + ((endX - startX) * i) / 3;
      const pulse = 9 + Math.sin(t * 3 + i) * 3;
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(mx, cy, pulse, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (category === 'physics_molecules') {
    // 3D-shaded bouncing gas molecules with velocity trails
    const count = 16;
    for (let i = 0; i < count; i++) {
      const seed = i * 1.73;
      const px = area.x + 40 + ((Math.sin(t * (0.9 + (i % 4) * 0.25) + seed * 3) * 0.5 + 0.5) * (area.w - 80));
      const py = area.y + 40 + ((Math.cos(t * (1.1 + (i % 3) * 0.3) + seed * 5) * 0.5 + 0.5) * (area.h - 80));
      const r = 10 + (i % 3) * 5;
      const grad = ctx.createRadialGradient(px - r * 0.3, py - r * 0.3, r * 0.1, px, py, r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.4, i % 2 === 0 ? accent : '#f472b6');
      grad.addColorStop(1, 'rgba(15, 23, 42, 0.2)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (category === 'chemistry_atom') {
    // 3D orbiting electrons around glowing nucleus
    const nucGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, 28);
    nucGrad.addColorStop(0, '#fde047');
    nucGrad.addColorStop(0.5, '#f97316');
    nucGrad.addColorStop(1, 'rgba(249,115,22,0)');
    ctx.fillStyle = nucGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, 28, 0, Math.PI * 2);
    ctx.fill();

    for (let ring = 0; ring < 3; ring++) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((ring * Math.PI) / 3 + t * 0.25);
      const rx = minDim * 0.36;
      const ry = minDim * 0.14;
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();

      const angle = t * (2.2 + ring * 0.6) + ring * 2;
      const ex = Math.cos(angle) * rx;
      const ey = Math.sin(angle) * ry;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(ex, ey, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (category === 'biology_cell') {
    // Rotating DNA double helix
    const steps = 18;
    const span = area.w * 0.7;
    const startX = cx - span / 2;
    for (let i = 0; i < steps; i++) {
      const p = i / (steps - 1);
      const x = startX + p * span;
      const phase = p * Math.PI * 3 + t * 2.2;
      const y1 = cy + Math.sin(phase) * (minDim * 0.18);
      const y2 = cy - Math.sin(phase) * (minDim * 0.18);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, y1);
      ctx.lineTo(x, y2);
      ctx.stroke();

      ctx.fillStyle = '#34d399';
      ctx.beginPath();
      ctx.arc(x, y1, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(x, y2, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (category === 'math_geometry') {
    // Coordinate grid + animated sine wave + rotating 3D cube projection
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(area.x + 20, cy);
    ctx.lineTo(area.x + area.w - 20, cy);
    ctx.moveTo(cx, area.y + 20);
    ctx.lineTo(cx, area.y + area.h - 20);
    ctx.stroke();

    ctx.strokeStyle = accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let px = 0; px <= area.w - 60; px += 6) {
      const x = area.x + 30 + px;
      const y = cy - Math.sin(px * 0.025 - t * 2.5) * (minDim * 0.22);
      if (px === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  } else {
    // Physics energy / geography / history / infographic glowing wave & particles
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2.5;
    for (let w = 0; w < 3; w++) {
      ctx.globalAlpha = 0.25 + w * 0.2;
      ctx.beginPath();
      for (let px = 0; px <= area.w - 40; px += 8) {
        const x = area.x + 20 + px;
        const y = cy + Math.sin(px * 0.02 + t * (1.5 + w * 0.4) + w) * (minDim * 0.14);
        if (px === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

/**
 * Draw a single frame of a VideoLessonScript onto a canvas
 */
export function drawVideoLessonFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  script: VideoLessonScript,
  meta: { subject: string; grade: string },
  scene: VideoScene,
  sceneIndex: number,
  sceneProgress: number, // 0..1
  elapsedTotalSec: number,
  svgImg: HTMLImageElement | null
) {
  const accent = scene.accentColor || '#38bdf8';
  const isVertical = height > width;

  // 1. Rich gradient background based on visualStyle
  const bg = ctx.createLinearGradient(0, 0, width, height);
  if (script.visualStyle === 'cinematic_explainer') {
    bg.addColorStop(0, '#090d16');
    bg.addColorStop(1, '#1e1b4b');
  } else if (script.visualStyle === 'infographic_animation') {
    bg.addColorStop(0, '#0f172a');
    bg.addColorStop(1, '#0f766e');
  } else if (script.visualStyle === 'realistic_teacher') {
    bg.addColorStop(0, '#132a13');
    bg.addColorStop(1, '#0f172a');
  } else {
    bg.addColorStop(0, '#0b132b');
    bg.addColorStop(0.55, '#1c2541');
    bg.addColorStop(1, '#0f172a');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle grid pattern
  ctx.strokeStyle = 'rgba(255,255,255,0.04)';
  ctx.lineWidth = 1;
  for (let x = 0; x < width; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // 2. Top Header Bar
  const pad = Math.round(width * 0.04);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fillRect(0, 0, width, 64);

  ctx.fillStyle = accent;
  ctx.font = 'bold 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(`ATROQ AI STUDIO • ${meta.subject.toUpperCase()} (${meta.grade})`, pad, 40);

  const fmtTime = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
  };
  const timeLabel = `${fmtTime(elapsedTotalSec)} / ${fmtTime(script.durationSeconds)}`;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'bold 18px system-ui, -apple-system, sans-serif';
  const labelW = ctx.measureText(timeLabel).width;
  ctx.fillText(timeLabel, width - pad - labelW, 40);

  // Progress bar at top
  const totalProgress = Math.min(1, elapsedTotalSec / Math.max(1, script.durationSeconds));
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 62, width, 4);
  ctx.fillStyle = accent;
  ctx.fillRect(0, 62, width * totalProgress, 4);

  // 3. Layout regions (Text Panel + Visual Stage)
  const stageArea = isVertical
    ? { x: pad, y: 90, w: width - pad * 2, h: Math.round(height * 0.36) }
    : { x: Math.round(width * 0.48), y: 90, w: Math.round(width * 0.48), h: height - 230 };

  const textArea = isVertical
    ? { x: pad, y: stageArea.y + stageArea.h + 24, w: width - pad * 2, h: Math.round(height * 0.34) }
    : { x: pad, y: 100, w: Math.round(width * 0.41), h: height - 240 };

  // Visual stage glass container
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(stageArea.x, stageArea.y, stageArea.w, stageArea.h, 24);
  ctx.fill();
  ctx.stroke();

  // Animated background inside stage
  drawSubjectAnimation(
    ctx,
    scene.visualCategory || 'physics_molecules',
    elapsedTotalSec,
    stageArea,
    accent
  );

  // Composite AI SVG Illustration if available with smooth cross-fade
  const edgeFade = Math.min(
    1,
    sceneProgress * 6,
    (1 - sceneProgress) * 8 + 0.25
  );
  if (svgImg) {
    const floatY = Math.sin(elapsedTotalSec * 2) * 6;
    const scale = Math.min((stageArea.w - 32) / svgImg.width, (stageArea.h - 32) / svgImg.height);
    const dw = svgImg.width * scale;
    const dh = svgImg.height * scale;
    const dx = stageArea.x + (stageArea.w - dw) / 2;
    const dy = stageArea.y + (stageArea.h - dh) / 2 + floatY;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, edgeFade));
    ctx.drawImage(svgImg, dx, dy, dw, dh);
    ctx.restore();
  }

  // 4. Left / Middle Text Content (Title, Bullet Points, Formula)
  const fadeAlpha = Math.max(0, Math.min(1, edgeFade));
  ctx.save();
  ctx.globalAlpha = fadeAlpha;

  ctx.fillStyle = '#ffffff';
  ctx.font = `800 ${isVertical ? 30 : 32}px system-ui, -apple-system, sans-serif`;
  const titleLines = wrapCanvasText(ctx, scene.onScreenTitle || scene.title, textArea.w);
  let curY = textArea.y + 34;
  for (const line of titleLines.slice(0, 3)) {
    ctx.fillText(line, textArea.x, curY);
    curY += 38;
  }

  curY += 12;

  // Formula badge
  if (scene.formula && scene.formula.trim()) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(textArea.x, curY, textArea.w, 54, 14);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.font = 'bold 24px Cambria, Georgia, serif';
    ctx.fillText(scene.formula, textArea.x + 16, curY + 35);
    curY += 74;
  }

  // Bullet points
  const bullets = Array.isArray(scene.bulletPoints) ? scene.bulletPoints : [];
  ctx.font = `600 ${isVertical ? 20 : 21}px system-ui, -apple-system, sans-serif`;
  for (let bIdx = 0; bIdx < bullets.length; bIdx++) {
    if (sceneProgress < bIdx * 0.15) continue;
    const bLines = wrapCanvasText(ctx, `• ${bullets[bIdx]}`, textArea.w - 12);
    ctx.fillStyle = '#e2e8f0';
    for (const bl of bLines) {
      if (curY > textArea.y + textArea.h - 20) break;
      ctx.fillText(bl, textArea.x + 4, curY);
      curY += 28;
    }
    curY += 8;
  }
  ctx.restore();

  // 5. Azerbaijani Subtitles Bar at bottom
  const subText = scene.subtitle || scene.narration || '';
  if (subText) {
    ctx.font = `600 ${isVertical ? 22 : 22}px system-ui, -apple-system, sans-serif`;
    const subLines = wrapCanvasText(ctx, subText, width - pad * 3).slice(0, 3);
    const boxH = subLines.length * 30 + 26;
    const boxY = height - boxH - 22;

    ctx.fillStyle = 'rgba(2, 6, 23, 0.84)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(pad, boxY, width - pad * 2, boxH, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    subLines.forEach((line, i) => {
      ctx.fillText(line, width / 2, boxY + 34 + i * 30);
    });
    ctx.textAlign = 'left';
  }
}

/**
 * Render the full multi-scene video with synchronized audio into a real downloadable Blob (.mp4 / .webm)
 */
export async function renderVideoLessonFile(
  script: VideoLessonScript,
  meta: { subject: string; grade: string },
  onProgress?: (percent: number, message: string) => void
): Promise<{ blob: Blob; mimeType: string; extension: string }> {
  const { width, height } = getCanvasDimensions(script.aspectRatio);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  // Attach canvas invisibly to DOM so Chromium captureStream() never drops frames
  canvas.style.position = 'fixed';
  canvas.style.left = '-9999px';
  canvas.style.top = '0px';
  canvas.style.width = '2px';
  canvas.style.height = '2px';
  canvas.style.opacity = '0.01';
  canvas.style.pointerEvents = 'none';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.remove();
    throw new Error('Canvas 2D konteksti yaradıla bilmədi.');
  }

  onProgress?.(5, 'Səhnə vizualları və səslər hazırlanır...');

  // Preload SVG images
  const svgImages: (HTMLImageElement | null)[] = await Promise.all(
    script.scenes.map((s) => (s.svgCode ? svgToImage(s.svgCode) : Promise.resolve(null)))
  );

  // Setup Web Audio mixing if voiceOption !== 'silent'
  const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
  const audioCtx = new AudioCtx();
  if (audioCtx.state === 'suspended') {
    await audioCtx.resume().catch(() => {});
  }
  const dest = audioCtx.createMediaStreamDestination();

  // Keep-alive ultra-quiet oscillator so MediaRecorder audio track stays continuous
  const keepAliveOsc = audioCtx.createOscillator();
  const keepAliveGain = audioCtx.createGain();
  keepAliveGain.gain.value = 0.00001;
  keepAliveOsc.connect(keepAliveGain);
  keepAliveGain.connect(dest);
  keepAliveOsc.start();

  // Decode scene audio buffers and adjust scene durations if audio is slightly longer
  const decodedBuffers: (AudioBuffer | null)[] = [];
  for (let i = 0; i < script.scenes.length; i++) {
    const s = script.scenes[i];
    if (script.voiceOption !== 'silent' && s.audioDataUrl) {
      try {
        const res = await fetch(s.audioDataUrl);
        const arrBuf = await res.arrayBuffer();
        const audioBuf = await audioCtx.decodeAudioData(arrBuf);
        decodedBuffers.push(audioBuf);
      } catch {
        decodedBuffers.push(null);
      }
    } else {
      decodedBuffers.push(null);
    }
  }

  // Combine canvas stream + audio stream
  const canvasStream = canvas.captureStream(24);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks()
  ]);

  const preferredMimes = [
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9,opus',
    'video/webm',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4'
  ];
  const selectedMime = preferredMimes.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
  const extension = selectedMime.includes('webm') ? 'webm' : 'mp4';

  const recorder = new MediaRecorder(combinedStream, {
    mimeType: selectedMime,
    videoBitsPerSecond: 1_200_000
  });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  // Compute timeline per segment: lock strictly to actual audio duration when voiceover is enabled (0 silent gaps!)
  const timeline: { start: number; end: number; scene: VideoScene; idx: number }[] = [];
  let cursor = 0;
  for (let i = 0; i < script.scenes.length; i++) {
    const s = script.scenes[i];
    const buf = decodedBuffers[i];
    const dur = buf ? Math.max(2.5, buf.duration + 0.15) : Math.max(4, s.durationSec || 8);
    timeline.push({ start: cursor, end: cursor + dur, scene: s, idx: i });
    cursor += dur;
  }
  const totalDur = Math.max(1, cursor);

  return new Promise((resolve, reject) => {
    let intervalId: number | null = null;
    const cleanup = () => {
      if (intervalId !== null) window.clearInterval(intervalId);
      try { keepAliveOsc.stop(); } catch {}
      audioCtx.close().catch(() => {});
      canvas.remove();
    };

    recorder.onerror = (err) => {
      cleanup();
      reject(err);
    };
    recorder.onstop = () => {
      cleanup();
      const blob = new Blob(chunks, { type: selectedMime });
      resolve({ blob, mimeType: selectedMime, extension });
    };

    // Draw initial frame before starting recorder so frame 0 is never black
    if (timeline[0]) {
      drawVideoLessonFrame(
        ctx,
        width,
        height,
        { ...script, durationSeconds: totalDur },
        meta,
        timeline[0].scene,
        0,
        0.02,
        0,
        svgImages[0]
      );
    }

    recorder.start(500);

    // Schedule each scene's audio at its exact start offset
    const startAudioTime = audioCtx.currentTime + 0.08;
    timeline.forEach((item) => {
      const buf = decodedBuffers[item.idx];
      if (buf) {
        const src = audioCtx.createBufferSource();
        src.buffer = buf;
        src.connect(dest);
        src.start(startAudioTime + item.start);
      }
    });

    const startWall = performance.now();
    intervalId = window.setInterval(() => {
      const elapsedSec = (performance.now() - startWall) / 1000;
      if (elapsedSec >= totalDur) {
        if (intervalId !== null) {
          window.clearInterval(intervalId);
          intervalId = null;
        }
        onProgress?.(98, 'Video faylı yekunlaşdırılır...');
        if (recorder.state === 'recording') {
          recorder.stop();
        }
        return;
      }

      const active =
        timeline.find((t) => elapsedSec >= t.start && elapsedSec < t.end) ||
        timeline[timeline.length - 1];
      const sceneProg = Math.min(
        1,
        Math.max(0, (elapsedSec - active.start) / Math.max(0.1, active.end - active.start))
      );

      drawVideoLessonFrame(
        ctx,
        width,
        height,
        { ...script, durationSeconds: totalDur },
        meta,
        active.scene,
        active.idx,
        sceneProg,
        elapsedSec,
        svgImages[active.idx]
      );

      const pct = Math.min(95, Math.round(10 + (elapsedSec / totalDur) * 85));
      onProgress?.(pct, `Vahid video faylı yığılır (${pct}%)`);
    }, 1000 / 24);
  });
}
