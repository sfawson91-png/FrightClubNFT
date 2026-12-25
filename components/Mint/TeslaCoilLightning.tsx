import { useEffect, useRef } from 'react';

/**
 * Tunable look-and-feel for the Mint page Tesla coil effect.
 * Coil anchors are pixel coordinates on the 1456×816 lab wallpaper.
 */
export const TESLA_COIL_FX = {
  idleDarknessOpacity: 0.75, // matches homepage `.overlay.overlay-home`
  litDarknessOpacity: 0.1,
  sparkIntervalMs: { min: 1200, max: 3400 },
  firstSparkDelayMs: { min: 450, max: 900 },
  flashDurationMs: 1000,
  flicker: {
    firstPeakMs: 46,
    dipMs: 92,
    secondPeakMs: 148,
    holdUntilMs: 230,
  },
  fadePower: 1.65,
  boltRegenMs: 48,
  boltDisplacePx: 72,
  boltMinDisplacePx: 4.5,
  branchCount: { min: 1, max: 3 },
  boltCoreColor: 'rgba(236, 255, 214, 1)',
  boltGlowColor: 'rgba(168, 255, 72, 0.95)',
  boltHaloColor: 'rgba(86, 220, 58, 0.55)',
  boltCoreWidth: 1.7,
  boltGlowWidth: 4.4,
  boltHaloWidth: 11,
  bloomRadiusPx: 118,
  edgeBloomRadiusPx: 190,
  bloomInnerColor: 'rgba(232, 255, 196, 0.95)',
  bloomMidColor: 'rgba(132, 255, 64, 0.55)',
  bloomOuterColor: 'rgba(36, 170, 42, 0)',
  glowIntensity: 1,
  flashTintOpacity: 0.85,
  coils: {
    imageWidth: 1456,
    imageHeight: 816,
    // Electrode tips on the 1456×816 wallpaper.
    frontLeft: { x: 628, y: 228 },
    backLeft: { x: 776, y: 290 },
    backRight: { x: 1138, y: 280 },
    frontRight: { x: 1240, y: 142 },
    // Where the painted lightning leaves the top of the artwork.
    skyFrontLeft: { x: 322, y: 6 },
    skyBackLeft: { x: 736, y: 6 },
    skyBackRight: { x: 1117, y: 6 },
    skyFrontRight: { x: 1266, y: 6 },
  },
  coilViewportMarginPx: 18,
  edgeStripPx: 28,
  edgeFadePx: 64,
  maxDevicePixelRatio: 2,
} as const;

const COIL_TIPS = [
  TESLA_COIL_FX.coils.frontLeft,
  TESLA_COIL_FX.coils.backLeft,
  TESLA_COIL_FX.coils.backRight,
  TESLA_COIL_FX.coils.frontRight,
] as const;

const SKY_EXITS = [
  TESLA_COIL_FX.coils.skyFrontLeft,
  TESLA_COIL_FX.coils.skyBackLeft,
  TESLA_COIL_FX.coils.skyBackRight,
  TESLA_COIL_FX.coils.skyFrontRight,
] as const;

type Point = { x: number; y: number };

export type LabFrame = {
  scale: number;
  offsetX: number;
  offsetY: number;
  displayW: number;
  displayH: number;
  letterboxed: boolean;
  cssSize: string;
  cssPosition: string;
};

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function randomBetween(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function mapImagePoint(frame: LabFrame, point: Point): Point {
  return {
    x: frame.offsetX + point.x * frame.scale,
    y: frame.offsetY + point.y * frame.scale,
  };
}

function panAxis(
  viewport: number,
  display: number,
  scale: number,
  anchors: number[],
  margin: number
): { offset: number; ok: boolean } {
  const minOffset = Math.min(0, viewport - display);
  const maxOffset = 0;
  const center = (viewport - display) / 2;
  let lo = minOffset;
  let hi = maxOffset;

  for (const anchor of anchors) {
    lo = Math.max(lo, margin - anchor * scale);
    hi = Math.min(hi, viewport - margin - anchor * scale);
  }

  if (lo <= hi) {
    return { offset: clamp(center, lo, hi), ok: true };
  }

  return { offset: clamp(center, minOffset, maxOffset), ok: false };
}

export function computeLabFrame(viewportW: number, viewportH: number): LabFrame {
  const { imageWidth, imageHeight } = TESLA_COIL_FX.coils;
  const margin = TESLA_COIL_FX.coilViewportMarginPx;
  const coverScale = Math.max(viewportW / imageWidth, viewportH / imageHeight);
  const coverW = imageWidth * coverScale;
  const coverH = imageHeight * coverScale;
  const tipXs = COIL_TIPS.map((tip) => tip.x);
  const minOffsetX = Math.min(0, viewportW - coverW);
  const maxOffsetX = 0;

  // Pin the crop to the bottom so the operating bed stays in frame on desktop.
  const offsetY = Math.min(0, viewportH - coverH);

  const tipPan = panAxis(viewportW, coverW, coverScale, tipXs, margin);
  let offsetX = tipPan.offset;
  if (!tipPan.ok) {
    const coilMidX = ((Math.min(...tipXs) + Math.max(...tipXs)) / 2) * coverScale;
    offsetX = clamp(viewportW / 2 - coilMidX, minOffsetX, maxOffsetX);
  }

  return {
    scale: coverScale,
    offsetX,
    offsetY,
    displayW: coverW,
    displayH: coverH,
    letterboxed: false,
    cssSize: 'cover',
    cssPosition: `${offsetX}px ${offsetY}px`,
  };
}

function drawLabScene(canvas: HTMLCanvasElement, image: HTMLImageElement, frame: LabFrame) {
  const ctx = canvas.getContext('2d');
  if (!ctx || !image.naturalWidth) return;

  const dpr = Math.min(window.devicePixelRatio || 1, TESLA_COIL_FX.maxDevicePixelRatio);
  const width = window.innerWidth;
  const height = window.innerHeight;
  canvas.width = Math.max(1, Math.round(width * dpr));
  canvas.height = Math.max(1, Math.round(height * dpr));
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#020806';
  ctx.fillRect(0, 0, width, height);

  const fade = TESLA_COIL_FX.edgeFadePx;
  const strip = TESLA_COIL_FX.edgeStripPx;
  const imgW = image.naturalWidth;
  const imgH = image.naturalHeight;
  const topGap = Math.max(0, frame.offsetY);
  const bottomGap = Math.max(0, height - frame.offsetY - frame.displayH);
  const leftGap = Math.max(0, frame.offsetX);
  const rightGap = Math.max(0, width - frame.offsetX - frame.displayW);

  const sampleEdge = (sx: number, sy: number, sw: number, sh: number) => {
    const sample = document.createElement('canvas');
    sample.width = 32;
    sample.height = 1;
    const sampleCtx = sample.getContext('2d');
    if (!sampleCtx) return { r: 4, g: 16, b: 14 };
    sampleCtx.drawImage(image, sx, sy, sw, sh, 0, 0, 32, 1);
    const pixels = sampleCtx.getImageData(0, 0, 32, 1).data;
    let r = 0;
    let g = 0;
    let b = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      r += pixels[i];
      g += pixels[i + 1];
      b += pixels[i + 2];
    }
    const count = pixels.length / 4;
    return { r: r / count, g: g / count, b: b / count };
  };

  const rgba = (color: { r: number; g: number; b: number }, shade: number) =>
    `rgb(${Math.round(color.r * shade)}, ${Math.round(color.g * shade)}, ${Math.round(color.b * shade)})`;

  if (topGap > 0.5) {
    const color = sampleEdge(0, 0, imgW, strip);
    const gradient = ctx.createLinearGradient(0, 0, 0, topGap + fade);
    gradient.addColorStop(0, rgba(color, 0.42));
    gradient.addColorStop(1, rgba(color, 1));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, topGap + fade);
  }
  if (bottomGap > 0.5) {
    const color = sampleEdge(0, imgH - strip, imgW, strip);
    const start = frame.offsetY + frame.displayH - fade;
    const gradient = ctx.createLinearGradient(0, start, 0, height);
    gradient.addColorStop(0, rgba(color, 1));
    gradient.addColorStop(1, rgba(color, 0.38));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, start, width, height - start);
  }
  if (leftGap > 0.5) {
    const color = sampleEdge(0, 0, strip, imgH);
    const gradient = ctx.createLinearGradient(0, 0, leftGap + fade, 0);
    gradient.addColorStop(0, rgba(color, 0.42));
    gradient.addColorStop(1, rgba(color, 1));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, leftGap + fade, height);
  }
  if (rightGap > 0.5) {
    const color = sampleEdge(imgW - strip, 0, strip, imgH);
    const start = frame.offsetX + frame.displayW - fade;
    const gradient = ctx.createLinearGradient(start, 0, width, 0);
    gradient.addColorStop(0, rgba(color, 1));
    gradient.addColorStop(1, rgba(color, 0.38));
    ctx.fillStyle = gradient;
    ctx.fillRect(start, 0, width - start, height);
  }

  const sharp = document.createElement('canvas');
  sharp.width = canvas.width;
  sharp.height = canvas.height;
  const sharpCtx = sharp.getContext('2d');
  if (!sharpCtx) return;
  sharpCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  sharpCtx.drawImage(image, frame.offsetX, frame.offsetY, frame.displayW, frame.displayH);

  if (frame.letterboxed) {
    sharpCtx.globalCompositeOperation = 'destination-in';
    if (topGap > 0.5 || bottomGap > 0.5) {
      const top = frame.offsetY;
      const bottom = frame.offsetY + frame.displayH;
      const span = Math.max(1, bottom - top);
      const fadeStop = Math.min(0.45, fade / span);
      const vertical = sharpCtx.createLinearGradient(0, top, 0, bottom);
      vertical.addColorStop(0, topGap > 0.5 ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)');
      vertical.addColorStop(fadeStop, 'rgba(0,0,0,1)');
      vertical.addColorStop(1 - fadeStop, 'rgba(0,0,0,1)');
      vertical.addColorStop(1, bottomGap > 0.5 ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)');
      sharpCtx.fillStyle = vertical;
      sharpCtx.fillRect(0, 0, width, height);
    }
    if (leftGap > 0.5 || rightGap > 0.5) {
      const left = frame.offsetX;
      const right = frame.offsetX + frame.displayW;
      const span = Math.max(1, right - left);
      const fadeStop = Math.min(0.45, fade / span);
      const horizontal = sharpCtx.createLinearGradient(left, 0, right, 0);
      horizontal.addColorStop(0, leftGap > 0.5 ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)');
      horizontal.addColorStop(fadeStop, 'rgba(0,0,0,1)');
      horizontal.addColorStop(1 - fadeStop, 'rgba(0,0,0,1)');
      horizontal.addColorStop(1, rightGap > 0.5 ? 'rgba(0,0,0,0)' : 'rgba(0,0,0,1)');
      sharpCtx.fillStyle = horizontal;
      sharpCtx.fillRect(0, 0, width, height);
    }
  }

  ctx.drawImage(sharp, 0, 0, width, height);
}

function midpointDisplace(
  start: Point,
  end: Point,
  displace: number,
  minDisplace: number
): Point[] {
  const points: Point[] = [start, end];
  let current = displace;

  while (current > minDisplace) {
    const next: Point[] = [];
    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i];
      const b = points[i + 1];
      next.push(a);
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = Math.hypot(dx, dy) || 1;
      const offset = (Math.random() * 2 - 1) * current;
      next.push({
        x: mx + (-dy / length) * offset,
        y: my + (dx / length) * offset,
      });
    }
    next.push(points[points.length - 1]);
    points.splice(0, points.length, ...next);
    current *= 0.52;
  }

  return points;
}

function buildBranches(spine: Point[], viewportSpan: number): Point[][] {
  const branches: Point[][] = [];
  const count = Math.round(
    randomBetween(TESLA_COIL_FX.branchCount.min, TESLA_COIL_FX.branchCount.max)
  );

  for (let i = 0; i < count; i += 1) {
    const idx = Math.max(1, Math.min(spine.length - 2, Math.floor(randomBetween(1, spine.length - 1))));
    const origin = spine[idx];
    const prev = spine[idx - 1];
    const next = spine[idx + 1] ?? origin;
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const length = Math.hypot(tx, ty) || 1;
    const side = Math.random() < 0.5 ? -1 : 1;
    const reach = randomBetween(viewportSpan * 0.04, viewportSpan * 0.11);
    const end = {
      x: origin.x + (-ty / length) * side * reach + (tx / length) * reach * 0.35,
      y: origin.y + (tx / length) * side * reach + (ty / length) * reach * 0.35,
    };
    branches.push(
      midpointDisplace(
        origin,
        end,
        TESLA_COIL_FX.boltDisplacePx * 0.38,
        TESLA_COIL_FX.boltMinDisplacePx
      )
    );
  }

  return branches;
}

function strokeBolt(
  ctx: CanvasRenderingContext2D,
  points: Point[],
  width: number,
  color: string,
  intensity: number
) {
  if (points.length < 2) return;
  ctx.beginPath();
  ctx.moveTo(points[0].x, points[0].y);
  for (let i = 1; i < points.length; i += 1) {
    ctx.lineTo(points[i].x, points[i].y);
  }
  ctx.strokeStyle = color;
  ctx.globalAlpha = intensity;
  ctx.lineWidth = width;
  ctx.lineJoin = 'miter';
  ctx.miterLimit = 2.4;
  ctx.lineCap = 'round';
  ctx.shadowColor = color;
  ctx.shadowBlur = Math.max(6, width * 1.8);
  ctx.stroke();
  ctx.shadowBlur = 0;
}

function drawBloom(
  ctx: CanvasRenderingContext2D,
  point: Point,
  radius: number,
  intensity: number
) {
  const gradient = ctx.createRadialGradient(point.x, point.y, 0, point.x, point.y, radius);
  gradient.addColorStop(0, TESLA_COIL_FX.bloomInnerColor);
  gradient.addColorStop(0.28, TESLA_COIL_FX.bloomMidColor);
  gradient.addColorStop(1, TESLA_COIL_FX.bloomOuterColor);
  ctx.globalAlpha = intensity * TESLA_COIL_FX.glowIntensity;
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function flashIntensity(elapsedMs: number) {
  const duration = TESLA_COIL_FX.flashDurationMs;
  if (elapsedMs <= 0 || elapsedMs >= duration) return 0;

  const { firstPeakMs, dipMs, secondPeakMs, holdUntilMs } = TESLA_COIL_FX.flicker;

  if (elapsedMs < firstPeakMs) {
    return elapsedMs / firstPeakMs;
  }
  if (elapsedMs < dipMs) {
    const t = (elapsedMs - firstPeakMs) / (dipMs - firstPeakMs);
    return 1 - t * 0.72;
  }
  if (elapsedMs < secondPeakMs) {
    const t = (elapsedMs - dipMs) / (secondPeakMs - dipMs);
    return 0.28 + t * 0.72;
  }
  if (elapsedMs < holdUntilMs) {
    return 1;
  }

  const fadeT = (elapsedMs - holdUntilMs) / (duration - holdUntilMs);
  return Math.pow(1 - fadeT, TESLA_COIL_FX.fadePower);
}

export default function TeslaCoilLightning() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<HTMLCanvasElement | null>(null);
  const darknessRef = useRef<HTMLDivElement | null>(null);
  const flashRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const scene = sceneRef.current;
    const darkness = darknessRef.current;
    const flash = flashRef.current;
    if (!canvas || !scene || !darkness || !flash) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    let frame = computeLabFrame(window.innerWidth, window.innerHeight);
    let rafId = 0;
    let running = true;
    let sparkStartedAt = 0;
    let nextSparkAt = 0;
    let lastBoltAt = 0;
    let spines: Point[][] = [];
    let branches: Point[][] = [];
    const labImage = new Image();
    labImage.decoding = 'async';

    const setDarkness = (opacity: number) => {
      darkness.style.opacity = String(opacity);
    };

    const setFlash = (intensity: number) => {
      flash.style.opacity = String(intensity * TESLA_COIL_FX.flashTintOpacity);
    };

    const resizeCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, TESLA_COIL_FX.maxDevicePixelRatio);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      frame = computeLabFrame(width, height);
      drawLabScene(scene, labImage, frame);
    };

    const rebuildBolts = () => {
      const tips = COIL_TIPS.map((tip) => mapImagePoint(frame, tip));
      const skies = SKY_EXITS.map((sky) => mapImagePoint(frame, sky));
      const nextSpines: Point[][] = [];

      tips.forEach((tip, index) => {
        const sky = skies[index];
        const span = Math.hypot(sky.x - tip.x, sky.y - tip.y);
        nextSpines.push(
          midpointDisplace(
            tip,
            sky,
            Math.max(TESLA_COIL_FX.boltDisplacePx * 0.72, span * 0.1),
            TESLA_COIL_FX.boltMinDisplacePx
          )
        );
      });

      for (let i = 0; i < tips.length - 1; i += 1) {
        const start = tips[i];
        const end = tips[i + 1];
        const span = Math.hypot(end.x - start.x, end.y - start.y);
        nextSpines.push(
          midpointDisplace(
            start,
            end,
            Math.max(TESLA_COIL_FX.boltDisplacePx, span * 0.12),
            TESLA_COIL_FX.boltMinDisplacePx
          )
        );
      }

      spines = nextSpines;
      branches = nextSpines.flatMap((spine) => {
        const span = Math.hypot(
          spine[spine.length - 1].x - spine[0].x,
          spine[spine.length - 1].y - spine[0].y
        );
        return buildBranches(spine, span);
      });
    };

    const clearCanvas = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    };

    const drawSpark = (intensity: number) => {
      clearCanvas();
      if (intensity <= 0.01) return;

      const tips = COIL_TIPS.map((tip) => mapImagePoint(frame, tip));
      const glow = intensity * TESLA_COIL_FX.glowIntensity;
      const bloomRadius = TESLA_COIL_FX.bloomRadiusPx * (0.72 + intensity * 0.4);
      const edgeBloom = (point: Point) =>
        point.x < 56 ||
        point.y < 56 ||
        point.x > window.innerWidth - 56 ||
        point.y > window.innerHeight - 56;

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      tips.forEach((tip) => {
        const radius = edgeBloom(tip)
          ? Math.max(bloomRadius, TESLA_COIL_FX.edgeBloomRadiusPx * (0.72 + intensity * 0.4))
          : bloomRadius;
        drawBloom(ctx, tip, radius, glow);
      });

      const paint = (points: Point[], scale = 1) => {
        strokeBolt(ctx, points, TESLA_COIL_FX.boltHaloWidth * scale, TESLA_COIL_FX.boltHaloColor, glow * 0.7);
        strokeBolt(ctx, points, TESLA_COIL_FX.boltGlowWidth * scale, TESLA_COIL_FX.boltGlowColor, glow);
        strokeBolt(ctx, points, TESLA_COIL_FX.boltCoreWidth * scale, TESLA_COIL_FX.boltCoreColor, Math.min(1, glow + 0.1));
      };

      spines.forEach((spine) => paint(spine));
      branches.forEach((branch) => paint(branch, 0.62));
      ctx.restore();
      ctx.globalAlpha = 1;
    };

    const scheduleNextSpark = (now: number, first: boolean) => {
      const range = first ? TESLA_COIL_FX.firstSparkDelayMs : TESLA_COIL_FX.sparkIntervalMs;
      nextSparkAt = now + randomBetween(range.min, range.max);
    };

    const tick = (now: number) => {
      if (!running) return;

      if (reducedMotion) {
        setDarkness(TESLA_COIL_FX.idleDarknessOpacity);
        setFlash(0);
        clearCanvas();
        rafId = window.requestAnimationFrame(tick);
        return;
      }

      if (!sparkStartedAt && now >= nextSparkAt) {
        sparkStartedAt = now;
        lastBoltAt = 0;
        rebuildBolts();
      }

      if (sparkStartedAt) {
        const elapsed = now - sparkStartedAt;
        const intensity = flashIntensity(elapsed);
        if (now - lastBoltAt >= TESLA_COIL_FX.boltRegenMs && intensity > 0.08) {
          rebuildBolts();
          lastBoltAt = now;
        }
        const darknessOpacity =
          TESLA_COIL_FX.idleDarknessOpacity -
          intensity * (TESLA_COIL_FX.idleDarknessOpacity - TESLA_COIL_FX.litDarknessOpacity);
        setDarkness(darknessOpacity);
        setFlash(intensity);
        drawSpark(intensity);

        if (elapsed >= TESLA_COIL_FX.flashDurationMs) {
          sparkStartedAt = 0;
          setDarkness(TESLA_COIL_FX.idleDarknessOpacity);
          setFlash(0);
          clearCanvas();
          scheduleNextSpark(now, false);
        }
      } else {
        setDarkness(TESLA_COIL_FX.idleDarknessOpacity);
        setFlash(0);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const onMotionChange = () => {
      reducedMotion = motionQuery.matches;
      sparkStartedAt = 0;
      setDarkness(TESLA_COIL_FX.idleDarknessOpacity);
      setFlash(0);
      clearCanvas();
      if (!reducedMotion) {
        scheduleNextSpark(performance.now(), true);
      }
    };

    const onVisibility = () => {
      if (document.hidden) {
        sparkStartedAt = 0;
        setDarkness(TESLA_COIL_FX.idleDarknessOpacity);
        setFlash(0);
        clearCanvas();
      } else if (!reducedMotion) {
        scheduleNextSpark(performance.now(), true);
      }
    };

    const onLabImage = () => {
      drawLabScene(scene, labImage, frame);
    };
    labImage.onload = onLabImage;
    labImage.onerror = () => {
      if (!labImage.src.endsWith('.jpg')) {
        labImage.src = '/frankenstein-lab-bg.jpg';
      }
    };
    labImage.src = '/frankenstein-lab-bg.webp';

    resizeCanvas();
    setDarkness(TESLA_COIL_FX.idleDarknessOpacity);
    setFlash(0);
    scheduleNextSpark(performance.now(), true);

    window.addEventListener('resize', resizeCanvas);
    window.visualViewport?.addEventListener('resize', resizeCanvas);
    motionQuery.addEventListener('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibility);
    rafId = window.requestAnimationFrame(tick);

    return () => {
      running = false;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      window.visualViewport?.removeEventListener('resize', resizeCanvas);
      motionQuery.removeEventListener('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibility);
      labImage.onload = null;
      labImage.onerror = null;
    };
  }, []);

  return (
    <div className="tesla-coil-fx" aria-hidden="true">
      <canvas ref={sceneRef} className="lab-scene-canvas" />
      <div
        ref={darknessRef}
        className="tesla-coil-darkness"
        style={{ opacity: TESLA_COIL_FX.idleDarknessOpacity }}
      />
      <div ref={flashRef} className="tesla-coil-flash" />
      <canvas ref={canvasRef} className="tesla-coil-canvas" />
    </div>
  );
}
