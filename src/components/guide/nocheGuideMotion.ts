export interface PieceDef {
  id: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
  u0: number;
  u1: number;
  /** Render/z order: higher draws on top (outer pieces first visible in the gap). */
  z: number;
  /** Mirror-sampled overhang beyond image edge for outer pieces (0.09 = 9%). */
  mirrorLeft?: number;
  mirrorRight?: number;
  /** Fixed center piece never slides horizontally. */
  isCenter?: boolean;
}

/**
 * Eight full-height vertical slices of the CampusHub courtyard image.
 * Cut positions carefully avoid bisecting any blade sign:
 * LOCKER (8.5–18.2%) inside A, LIBRARY (28.5–33.5%) inside B,
 * center archway in E, CAFE (64–69.5%) inside G, STUDY (81.5–92%) inside H.
 */
export const PIECE_DEFS: PieceDef[] = [
  { id: 'E', u0: 0.405, u1: 0.595, z: 0, isCenter: true },
  { id: 'D', u0: 0.375, u1: 0.405, z: 1 },
  { id: 'F', u0: 0.595, u1: 0.625, z: 1 },
  { id: 'C', u0: 0.345, u1: 0.375, z: 2 },
  { id: 'G', u0: 0.625, u1: 0.755, z: 2 },
  { id: 'B', u0: 0.205, u1: 0.345, z: 3 },
  { id: 'A', u0: 0, u1: 0.205, z: 4, mirrorLeft: 0.09 },
  { id: 'H', u0: 0.755, u1: 1, z: 4, mirrorRight: 0.09 },
];

export const STREET_ASPECT = 1.506;
export const FACADE_ASPECT = 1.5;
export const STREET_MIN_HEIGHT_MULT = 1.26;
export const INTRO_HOLD_SEC = 0.4;
export const INTRO_DONE_SEC = 1.17;
export const SPRING_OMEGA = 9;
export const FRAME_FPS = 30;
export const FACADE_GAP_RATIO = 8.5 / 664;
export const WINDOW_MARGIN_RATIO = 8 / 664;
export const LEDGE_FINAL_TOP = 0.799;
export const LEDGE_HEIGHT_RATIO = 1 - LEDGE_FINAL_TOP + 0.03;

/** Facade outward offset per 1/30 s (in fractions of viewport width W). */
export const FACADE_S_TABLE: readonly number[] = [
  0, 0, 1, 2, 3, 6, 10, 15, 22, 30, 40, 51, 64, 79, 95, 112, 129, 148, 166.5,
  185, 203.5, 222, 240.5, 259, 277.5, 296, 314.5, 333, 351.5,
].map((v) => v / 664);

/** Piece fan-out progress per 1/30 s (lands at T ≈ 1.17 s). */
export const PIECE_P_TABLE: readonly number[] = [
  0, 0.005, 0.012, 0.019, 0.021, 0.03, 0.043, 0.061, 0.082, 0.109, 0.141, 0.176,
  0.216, 0.261, 0.308, 0.358, 0.41, 0.464, 0.518, 0.573, 0.626, 0.678, 0.727,
  0.773, 0.814, 0.852, 0.885, 0.915, 0.938, 0.958, 0.972, 0.983, 0.992, 0.996,
  0.999, 1,
];

/** Night crossfade amount from reel frame 113 onward (30 fps). */
export const NIGHT_TABLE: readonly number[] = [
  0, 0.02, 0.04, 0.05, 0.07, 0.09, 0.11, 0.14, 0.18, 0.21, 0.26, 0.3, 0.36, 0.41,
  0.48, 0.54, 0.6, 0.67, 0.74, 0.79, 0.85, 0.91, 0.98, 1,
];

/** Camera tilt pan curve from reel frame 116 onward (normalized 0..1). */
export const PAN_TABLE: readonly number[] = [
  0, 0.25, 0.5, 1.25, 2.5, 4.25, 6.5, 9.5, 13.25, 17.5, 22.5, 28.25, 34.25,
  40.75, 47.75, 55.25, 62.75, 70.5, 78.5, 86.5, 94.25, 101.5, 108.5, 114.75,
  120.75, 125.75, 130.25, 133.75, 136.5, 138.5, 139.5, 139.75,
].map((v) => v / 139.75);

/** Ledge band top (fraction of H) from reel frame 137 onward. */
export const LEDGE_TOP_TABLE: readonly number[] = [
  1.02, 0.978, 0.95, 0.921, 0.895, 0.871, 0.851, 0.834, 0.818, 0.807, 0.801,
  0.799,
];

/** Linearly interpolate a 30 fps lookup table at a frame offset relative to startFrame. */
export function sampleLUT(
  table: readonly number[],
  frame: number,
  startFrame = 0
): number {
  const idx = frame - startFrame;
  if (idx <= 0) return table[0];
  const last = table.length - 1;
  if (idx >= last) return table[last];
  const i0 = Math.floor(idx);
  const t = idx - i0;
  return table[i0] + (table[i0 + 1] - table[i0]) * t;
}

export interface HeroLayout {
  w: number;
  h: number;
  pw: number;
  ph: number;
  px: number;
  fw: number;
  fh: number;
  gap: number;
  ledgeHeight: number;
  titleFontSize: number;
  titleTop: number;
}

export function computeHeroLayout(w: number, h: number): HeroLayout {
  const ph = Math.max(w / STREET_ASPECT, STREET_MIN_HEIGHT_MULT * h);
  const pw = STREET_ASPECT * ph;
  const px = (w - pw) / 2;

  const fw = Math.max(w, h * FACADE_ASPECT);
  const fh = fw / FACADE_ASPECT;
  const gap = FACADE_GAP_RATIO * w;

  const ledgeHeight = LEDGE_HEIGHT_RATIO * h;
  const titleFontSize = Math.min(0.112 * h, 0.095 * w);
  const titleTop = (1 - LEDGE_FINAL_TOP) * h * 0.56 - titleFontSize / 2;

  return { w, h, pw, ph, px, fw, fh, gap, ledgeHeight, titleFontSize, titleTop };
}

export interface PieceRuntime {
  def: PieceDef;
  /** Horizontal pixel travel distance toward center on frame 0 (signed: +x for left, -x for right). */
  travelSigned: number;
  /** Lead time in seconds so inner pieces begin fanning out slightly earlier. */
  leadSec: number;
  /** Final screen center ratio (for CSS/2D fallback rise calculation). */
  centerFrac: number;
}

export function computePieceRuntimes(layout: HeroLayout): PieceRuntime[] {
  const { w, pw, px } = layout;
  return PIECE_DEFS.map((def) => {
    const x0 = px + def.u0 * pw;
    const x1 = px + def.u1 * pw;
    const vis0 = Math.max(0, Math.min(w, x0));
    const vis1 = Math.max(0, Math.min(w, x1));
    const centerPx = (vis0 + vis1) / 2;
    const c = w > 0 ? centerPx / w : 0.5;

    if (def.isCenter) {
      return { def, travelSigned: 0, leadSec: 0, centerFrac: c };
    }

    const travelMag = 0.93 * Math.abs(c - 0.5) * w;
    const dir = c < 0.5 ? 1 : -1;
    const leadSec = Math.max(0, 0.25 * (0.41 - travelMag / Math.max(1, w)));
    return {
      def,
      travelSigned: dir * travelMag,
      leadSec,
      centerFrac: c,
    };
  });
}

/** Smooth parabolic rise curve r(d) matching Noche Viva's camera tilt. */
export function computeRise(d: number): number {
  return Math.min(0.32, 0.022 + 1.02 * Math.pow(Math.abs(d), 1.5));
}
