import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import type { Product } from '../../types/marketplace';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface CurvedGallery3DProps {
  products: Product[];
  onClose: () => void;
  onOpenProduct: (product: Product) => void;
}

interface Pose {
  th: number;
  r: number;
  yaw: number;
  y: number;
  pitch: number;
}

interface GalleryItem {
  mesh: THREE.Mesh;
  group: THREE.Group;
  angle: number;
  wall: 'outer' | 'inner';
  product: Product;
}

const R = 18;
const RIN = 12.2;
const H = 6.2;
const PW = 1.36;
const PH = (PW * 763) / 567;
const PY = 1.95;
const OUTER_COUNT = 36;
const INNER_COUNT = 24;
const STEP = (Math.PI * 2) / OUTER_COUNT;

const SMALL_QUERY =
  '(max-width: 819px), (orientation: portrait) and (max-width: 1100px), (orientation: landscape) and (max-height: 500px)';

const formatPrice = (product: Product): string => {
  if (product.listingType === 'RENT' && product.rentPricePerDay) {
    return `${Number(product.rentPricePerDay).toLocaleString('vi-VN')}đ/ngày`;
  }
  return `${Number(product.price || 0).toLocaleString('vi-VN')}đ`;
};

const formatTypeBadge = (product: Product): string => {
  if (product.listingType === 'RENT') return 'CHO THUÊ';
  if (product.listingType === 'BOTH') return 'BÁN & THUÊ';
  return 'MUA BÁN';
};

const easeOutQuad = (t: number) => 1 - (1 - t) * (1 - t);
const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);
const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);
const easeOutExpo = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));

const shortAngleDelta = (from: number, to: number) => {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
};

const createVerticalGradientTexture = (stops: Array<[number, string]>) => {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const createFloorTexture = () => {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#18161C';
  ctx.fillRect(0, 0, 1024, 1024);
  const g = ctx.createRadialGradient(512, 512, (512 * RIN) / R, 512, 512, 512);
  g.addColorStop(0, '#16141A');
  g.addColorStop(0.55, '#1F1D24');
  g.addColorStop(1, '#18161C');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(512, 512, 512, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const createHaloTexture = () => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.save();
  ctx.translate(128, 186);
  ctx.scale(1, 1.3);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 128);
  g.addColorStop(0, 'rgba(255,196,120,0.95)');
  g.addColorStop(0.32, 'rgba(255,196,120,0.59)');
  g.addColorStop(0.66, 'rgba(255,196,120,0.19)');
  g.addColorStop(1, 'rgba(255,196,120,0)');
  ctx.fillStyle = g;
  ctx.fillRect(-128, -220, 256, 440);
  ctx.restore();

  // Vertical fade mask so light pours down from above the frame
  ctx.globalCompositeOperation = 'destination-in';
  const m = ctx.createLinearGradient(0, 0, 0, 512);
  m.addColorStop(0, 'rgba(255,255,255,1)');
  m.addColorStop(0.4, 'rgba(255,255,255,1)');
  m.addColorStop(0.7, 'rgba(255,255,255,0.16)');
  m.addColorStop(0.9, 'rgba(255,255,255,0)');
  m.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = m;
  ctx.fillRect(0, 0, 256, 512);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const createShadowTexture = () => {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 32, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.52)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const truncateText = (
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
) => {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let s = text;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > maxWidth) {
    s = s.slice(0, -1);
  }
  return `${s}…`;
};

const createLabelTexture = (product: Product) => {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 260;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 640, 260);

  const seller = product.owner?.fullName || 'CampusHub Seller';
  const title = product.title || 'Sản phẩm';
  const meta = `${formatPrice(product)} · ${formatTypeBadge(product)}`;

  ctx.fillStyle = '#F2ECE2';
  ctx.font = '500 50px "Newsreader", Georgia, serif';
  ctx.fillText(truncateText(ctx, seller, 580), 30, 82);

  ctx.font = 'italic 400 48px "Newsreader", Georgia, serif';
  ctx.fillText(truncateText(ctx, title, 580), 30, 150);

  ctx.fillStyle = 'rgba(242,236,226,0.72)';
  ctx.font = '400 28px "DM Mono", "JetBrains Mono", monospace';
  ctx.fillText(truncateText(ctx, meta, 580), 30, 214);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const createFallbackArtworkTexture = (product: Product, index: number) => {
  const c = document.createElement('canvas');
  c.width = 567;
  c.height = 763;
  const ctx = c.getContext('2d')!;
  const palettes = [
    ['#3D3442', '#1F1B24', '#F3B562'],
    ['#2E3B3E', '#182124', '#E6B980'],
    ['#43343A', '#21191D', '#E8C59B'],
    ['#343947', '#1C1E26', '#F3B562'],
  ];
  const [top, bottom, accent] = palettes[index % palettes.length];
  const g = ctx.createLinearGradient(0, 0, 0, 763);
  g.addColorStop(0, top);
  g.addColorStop(1, bottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 567, 763);

  ctx.strokeStyle = 'rgba(242,236,226,0.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, 495, 691);

  ctx.fillStyle = accent;
  ctx.font = '500 22px "DM Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(formatTypeBadge(product), 283, 280);

  ctx.fillStyle = '#F2ECE2';
  ctx.font = 'italic 500 44px "Newsreader", Georgia, serif';
  ctx.fillText(truncateText(ctx, product.title || 'CampusHub', 430), 283, 380);

  ctx.fillStyle = 'rgba(242,236,226,0.75)';
  ctx.font = '500 28px "DM Mono", monospace';
  ctx.fillText(formatPrice(product), 283, 455);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

const createProductTexture = (
  product: Product,
  index: number,
  maxAniso: number,
  disposables: THREE.Texture[],
  requestRender: () => void,
  signal: AbortSignal
): THREE.Texture => {
  const fallback = createFallbackArtworkTexture(product, index);
  fallback.anisotropy = maxAniso;
  disposables.push(fallback);

  if (!product.imageUrl) return fallback;

  const img = new Image();
  img.crossOrigin = 'anonymous';
  const targetRatio = PW / PH;

  img.onload = () => {
    if (signal.aborted) return;
    const c = document.createElement('canvas');
    c.width = 567;
    c.height = 763;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const iw = img.naturalWidth || 1;
    const ih = img.naturalHeight || 1;
    const imgRatio = iw / ih;
    let sx = 0;
    let sy = 0;
    let sw = iw;
    let sh = ih;

    if (imgRatio > targetRatio) {
      sw = ih * targetRatio;
      sx = (iw - sw) / 2;
    } else {
      sh = iw / targetRatio;
      sy = (ih - sh) / 2;
    }

    ctx.fillStyle = '#1F1D24';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, c.width, c.height);

    fallback.image = c;
    fallback.needsUpdate = true;
    requestRender();
  };
  img.src = product.imageUrl;
  return fallback;
};

const createCurvedHaloGeometry = (wallRadius: number, sign: 1 | -1) => {
  const geo = new THREE.PlaneGeometry(PW * 1.75, PH * 1.6, 32, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const clamped = Math.min(Math.abs(x), wallRadius - 0.01);
    const zCurve = sign * (wallRadius - Math.sqrt(wallRadius * wallRadius - clamped * clamped));
    pos.setZ(i, zCurve);
  }
  pos.needsUpdate = true;
  return geo;
};

export const CurvedGallery3D = ({
  products,
  onClose,
  onOpenProduct,
}: CurvedGallery3DProps) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pillRef = useRef<HTMLDivElement | null>(null);
  const [focusedProduct, setFocusedProduct] = useState<Product | null>(null);
  const [veilVisible, setVeilVisible] = useState(true);
  const [entered, setEntered] = useState(false);

  const actionsRef = useRef<{
    step: (dir: 1 | -1) => void;
    unfocus: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const lifecycle = new AbortController();
    let rafId: number | undefined;
    function requestRender() {
      if (!lifecycle.signal.aborted && rafId === undefined) rafId = requestAnimationFrame(animate);
    }
    const displayProducts = products;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const smallMql = window.matchMedia(SMALL_QUERY);
    let isSmallPortrait = () => smallMql.matches && window.innerHeight > window.innerWidth;
    const getWalkOffset = () => (isSmallPortrait() ? 0.14 + 0.9 * STEP : 0.14);

    const getWalkPose = (): Pose =>
      isSmallPortrait()
        ? { th: getWalkOffset(), r: 15.4, yaw: -0.42, y: 1.9, pitch: -0.1 }
        : { th: getWalkOffset(), r: 15.6, yaw: -0.3, y: 1.92, pitch: -0.12 };

    const getFocusPose = (item: GalleryItem): Pose => {
      const dist = isSmallPortrait() ? 5.2 : 4.26;
      const yOff = isSmallPortrait() ? 1.05 : 0.52;
      if (item.wall === 'outer') {
        return { th: item.angle, r: R - dist, yaw: Math.PI / 2, y: PY - yOff, pitch: 0 };
      }
      return { th: item.angle, r: RIN + dist, yaw: -Math.PI / 2, y: PY - yOff, pitch: 0 };
    };

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#26232C');
    scene.fog = new THREE.Fog('#26232C', 10, 46);

    const camera = new THREE.PerspectiveCamera(
      window.innerWidth >= window.innerHeight ? 56 : 70,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.05,
      100
    );

    const texturesToDispose: THREE.Texture[] = [];
    const geometriesToDispose: THREE.BufferGeometry[] = [];
    const materialsToDispose: THREE.Material[] = [];

    // Outer wall
    const outerTex = createVerticalGradientTexture([
      [0, '#1C1A21'],
      [0.2, '#2A2730'],
      [0.6, '#2A2730'],
      [0.86, '#25222B'],
      [1, '#18161C'],
    ]);
    const outerGeo = new THREE.CylinderGeometry(R, R, H, 160, 1, true);
    const outerMat = new THREE.MeshBasicMaterial({ map: outerTex, side: THREE.BackSide });
    const outerWall = new THREE.Mesh(outerGeo, outerMat);
    outerWall.position.y = H / 2;
    scene.add(outerWall);

    // Inner pillar
    const innerTex = createVerticalGradientTexture([
      [0, '#1E1C23'],
      [0.3, '#2E2B35'],
      [0.8, '#2A2730'],
      [1, '#1A181F'],
    ]);
    const innerGeo = new THREE.CylinderGeometry(RIN, RIN, H, 120, 1, true);
    const innerMat = new THREE.MeshBasicMaterial({ map: innerTex, side: THREE.FrontSide });
    const innerWall = new THREE.Mesh(innerGeo, innerMat);
    innerWall.position.y = H / 2;
    scene.add(innerWall);

    // Floor & Ceiling
    const floorTex = createFloorTexture();
    const floorGeo = new THREE.CircleGeometry(R, 160);
    const floorMat = new THREE.MeshBasicMaterial({ map: floorTex });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);

    const ceilGeo = new THREE.CircleGeometry(R, 160);
    const ceilMat = new THREE.MeshBasicMaterial({ color: '#211E26', side: THREE.BackSide });
    const ceil = new THREE.Mesh(ceilGeo, ceilMat);
    ceil.rotation.x = -Math.PI / 2;
    ceil.position.y = H;
    scene.add(ceil);

    texturesToDispose.push(outerTex, innerTex, floorTex);
    geometriesToDispose.push(outerGeo, innerGeo, floorGeo, ceilGeo);
    materialsToDispose.push(outerMat, innerMat, floorMat, ceilMat);

    // Shared frame resources
    const haloTex = createHaloTexture();
    const shadowTex = createShadowTexture();
    const outerHaloGeo = createCurvedHaloGeometry(17.98, 1);
    const innerHaloGeo = createCurvedHaloGeometry(12.22, -1);
    const shadowGeo = new THREE.PlaneGeometry(PW * 1.25, PH * 1.18);
    const frameGeo = new THREE.BoxGeometry(PW + 0.07, PH + 0.07, 0.06);
    const printGeo = new THREE.PlaneGeometry(PW, PH);
    const labelGeo = new THREE.PlaneGeometry(0.92, (0.92 * 260) / 640);

    const haloMat = new THREE.MeshBasicMaterial({
      map: haloTex,
      transparent: true,
      depthWrite: false,
      fog: true,
    });
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      fog: true,
    });
    const frameMat = new THREE.MeshBasicMaterial({ color: '#B8893E' });

    texturesToDispose.push(haloTex, shadowTex);
    geometriesToDispose.push(outerHaloGeo, innerHaloGeo, shadowGeo, frameGeo, printGeo, labelGeo);
    materialsToDispose.push(haloMat, shadowMat, frameMat);

    // Build product textures & labels once per unique product
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const productMats = displayProducts.map((p, idx) => {
      const tex = createProductTexture(p, idx, maxAniso, texturesToDispose, requestRender, lifecycle.signal);
      const mat = new THREE.MeshBasicMaterial({ map: tex });
      materialsToDispose.push(mat);
      return mat;
    });
    const labelMats = displayProducts.map((p) => {
      const tex = createLabelTexture(p);
      texturesToDispose.push(tex);
      const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, fog: true });
      materialsToDispose.push(mat);
      return mat;
    });

    const items: GalleryItem[] = [];
    const pickables: THREE.Mesh[] = [];

    const addFrame = (angle: number, wall: 'outer' | 'inner', productIdx: number) => {
      const group = new THREE.Group();
      const radius = wall === 'outer' ? 17.98 : 12.22;
      group.position.set(radius * Math.cos(angle), 0, radius * Math.sin(angle));
      if (wall === 'outer') {
        group.lookAt(0, 0, 0);
      } else {
        group.lookAt(group.position.x * 2, 0, group.position.z * 2);
      }

      const halo = new THREE.Mesh(wall === 'outer' ? outerHaloGeo : innerHaloGeo, haloMat);
      halo.position.set(0, PY + 0.276 * PH, 0.005);
      group.add(halo);

      const shadow = new THREE.Mesh(shadowGeo, shadowMat);
      shadow.position.set(0.05, PY - 0.06, 0.01);
      group.add(shadow);

      const frame = new THREE.Mesh(frameGeo, frameMat);
      frame.position.set(0, PY, 0.045);
      group.add(frame);

      const printMesh = new THREE.Mesh(printGeo, productMats[productIdx]);
      printMesh.position.set(0, PY, 0.077);
      group.add(printMesh);

      const label = new THREE.Mesh(labelGeo, labelMats[productIdx]);
      label.position.set(-PW / 2 + 0.46, PY - PH / 2 - 0.42, 0.02);
      group.add(label);

      const item: GalleryItem = {
        mesh: printMesh,
        group,
        angle,
        wall,
        product: displayProducts[productIdx],
      };
      printMesh.userData.galleryItem = item;
      items.push(item);
      pickables.push(printMesh);
      scene.add(group);
    };

    for (let s = 0; s < OUTER_COUNT; s++) {
      addFrame(s * STEP, 'outer', s % displayProducts.length);
    }
    for (let k = 0; k < INNER_COUNT; k++) {
      addFrame((k + 0.5) * ((Math.PI * 2) / INNER_COUNT), 'inner', (k + 4) % displayProducts.length);
    }

    // State
    const baseWalk = getWalkPose();
    let currentPose: Pose = reducedMotion
      ? { ...baseWalk }
      : { ...baseWalk, th: baseWalk.th + 0.16, r: baseWalk.r - 0.35 };
    let targetTh = baseWalk.th;
    let focusedItem: GalleryItem | null = null;
    let introActive = !reducedMotion;
    let introStart = performance.now();
    let glide: {
      from: Pose;
      to: Pose;
      start: number;
      duration: number;
      isUnfocus: boolean;
    } | null = null;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let dragging = false;
    let dragMoved = false;
    let downX = 0;
    let downY = 0;
    let downTh = 0;
    let hoveredItem: GalleryItem | null = null;

    const applyPose = (p: Pose) => {
      const cx = p.r * Math.cos(p.th);
      const cz = p.r * Math.sin(p.th);
      camera.position.set(cx, p.y, cz);
      const tx = Math.sin(p.th);
      const tz = -Math.cos(p.th);
      const nx = Math.cos(p.th);
      const nz = Math.sin(p.th);
      const dx = Math.cos(p.yaw) * tx + Math.sin(p.yaw) * nx;
      const dz = Math.cos(p.yaw) * tz + Math.sin(p.yaw) * nz;
      camera.lookAt(cx + dx, p.y + p.pitch, cz + dz);
    };

    const startGlideTo = (item: GalleryItem) => {
      const rawTarget = getFocusPose(item);
      const shortTh = currentPose.th + shortAngleDelta(currentPose.th, rawTarget.th);
      requestRender();
      glide = {
        from: { ...currentPose },
        to: { ...rawTarget, th: shortTh },
        start: performance.now(),
        duration: reducedMotion ? 0 : 950,
        isUnfocus: false,
      };
      introActive = false;
      focusedItem = item;
      setFocusedProduct(item.product);
    };

    const stepBack = () => {
      if (!focusedItem) return;
      const wp = getWalkPose();
      const walkTh = currentPose.th + getWalkOffset();
      targetTh = walkTh;
      requestRender();
      glide = {
        from: { ...currentPose },
        to: { ...wp, th: walkTh },
        start: performance.now(),
        duration: reducedMotion ? 0 : 950,
        isUnfocus: true,
      };
      focusedItem = null;
      setFocusedProduct(null);
      if (pillRef.current) pillRef.current.style.opacity = '0';
    };

    const stepSlot = (dir: 1 | -1) => {
      if (focusedItem) {
        stepBack();
        return;
      }
      const dOff = getWalkOffset();
      requestRender();
      targetTh = (Math.round((targetTh - dOff) / STEP) - dir) * STEP + dOff;
      if (reducedMotion) {
        currentPose.th = targetTh;
      }
    };

    actionsRef.current = { step: stepSlot, unfocus: stepBack };

    const pickAt = (clientX: number, clientY: number): GalleryItem | null => {
      pointer.x = (clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(clientY / window.innerHeight) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pickables, false);
      return hits.length > 0 ? (hits[0].object.userData.galleryItem as GalleryItem) : null;
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      if (focusedItem) {
        stepBack();
        return;
      }
      const mult = e.deltaMode === 1 ? 33 : 1;
      requestRender();
      targetTh -= e.deltaY * mult * 0.0016;
      introActive = false;
      if (reducedMotion) currentPose.th = targetTh;
    };

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      dragMoved = false;
      downX = e.clientX;
      downY = e.clientY;
      downTh = targetTh;
      renderer.domElement.setPointerCapture(e.pointerId);
      renderer.domElement.style.cursor = 'grabbing';
    };

    const onPointerMove = (e: PointerEvent) => {
      if (dragging) {
        const dx = e.clientX - downX;
        const dy = e.clientY - downY;
        if (Math.hypot(dx, dy) > 6) {
          dragMoved = true;
          if (focusedItem) {
            stepBack();
            downTh = currentPose.th + getWalkOffset();
          }
          introActive = false;
          const speed = smallMql.matches ? 0.0042 : 0.0022;
          requestRender();
          targetTh = downTh + (Math.abs(dx) > Math.abs(dy) ? dx : dy) * speed;
          if (reducedMotion) currentPose.th = targetTh;
        }
        return;
      }

      const hit = pickAt(e.clientX, e.clientY);
      hoveredItem = hit;
      renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';

      if (pillRef.current) {
        if (focusedItem && hit === focusedItem && !smallMql.matches) {
          pillRef.current.style.opacity = '1';
          pillRef.current.style.left = `${e.clientX}px`;
          pillRef.current.style.top = `${e.clientY}px`;
        } else if (!smallMql.matches) {
          pillRef.current.style.opacity = '0';
        }
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      dragging = false;
      renderer.domElement.style.cursor = hoveredItem ? 'pointer' : 'grab';
      try {
        renderer.domElement.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      if (dragMoved) return;

      const hit = pickAt(e.clientX, e.clientY);
      if (hit) {
        if (focusedItem === hit) {
          if (hit.product.id > 0) onOpenProduct(hit.product);
        } else {
          startGlideTo(hit);
        }
      } else if (focusedItem) {
        stepBack();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (focusedItem) stepBack();
        else onClose();
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
        stepSlot(1);
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
        stepSlot(-1);
      }
    };

    const onResize = () => {
      requestRender();
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      camera.fov = w >= h ? 56 : 70;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const canvas = renderer.domElement;
    canvas.style.touchAction = 'none';
    canvas.style.cursor = 'grab';
    canvas.addEventListener('wheel', onWheel, { passive: false });
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    // Start entrance
    let revealTimer: number | null = null;
    let revealed = false;
    const startEntrance = () => {
      if (revealed || lifecycle.signal.aborted) return;
      revealed = true;
      requestRender();
      setVeilVisible(false);
      setEntered(true);
      introStart = performance.now();
    };
    document.fonts?.ready.then(startEntrance);
    revealTimer = window.setTimeout(startEntrance, document.fonts ? 900 : 0);

    // Animation loop
    let lastTime = performance.now();
    function animate(now: number) {
      rafId = undefined;
      const dt = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;

      if (glide) {
        const t = glide.duration === 0 ? 1 : Math.min((now - glide.start) / glide.duration, 1);
        const eTh = easeOutQuart(t);
        const eYaw = easeOutQuad(t);
        const eOther = easeOutCubic(t);
        currentPose = {
          th: glide.from.th + (glide.to.th - glide.from.th) * eTh,
          r: glide.from.r + (glide.to.r - glide.from.r) * eOther,
          yaw: glide.from.yaw + (glide.to.yaw - glide.from.yaw) * eYaw,
          y: glide.from.y + (glide.to.y - glide.from.y) * eOther,
          pitch: glide.from.pitch + (glide.to.pitch - glide.from.pitch) * eOther,
        };
        if (t >= 1) {
          if (glide.isUnfocus) targetTh = currentPose.th;
          glide = null;
        }
      } else if (introActive) {
        const t = Math.min((now - introStart) / 1400, 1);
        const e = easeOutExpo(t);
        const wp = getWalkPose();
        currentPose = {
          ...wp,
          th: wp.th + 0.16 * (1 - e),
          r: wp.r - 0.35 * (1 - e),
        };
        if (t >= 1) {
          introActive = false;
          targetTh = wp.th;
        }
      } else if (!focusedItem) {
        const wp = getWalkPose();
        const factor = reducedMotion ? 1 : 1 - Math.exp(-dt / 0.36);
        currentPose.th += (targetTh - currentPose.th) * factor;
        currentPose.r += (wp.r - currentPose.r) * Math.min(1, dt * 6);
        currentPose.yaw += (wp.yaw - currentPose.yaw) * Math.min(1, dt * 6);
        currentPose.y += (wp.y - currentPose.y) * Math.min(1, dt * 6);
        currentPose.pitch += (wp.pitch - currentPose.pitch) * Math.min(1, dt * 6);
        const delta = Math.max(
          Math.abs(targetTh - currentPose.th), Math.abs(wp.r - currentPose.r),
          Math.abs(wp.yaw - currentPose.yaw), Math.abs(wp.y - currentPose.y),
          Math.abs(wp.pitch - currentPose.pitch)
        );
        if (delta > 0.00001) requestRender();
      }

      applyPose(currentPose);
      renderer.render(scene, camera);
      if (introActive || glide) requestRender();
    }
    requestRender();

    return () => {
      lifecycle.abort();
      if (rafId !== undefined) cancelAnimationFrame(rafId);
      if (revealTimer) window.clearTimeout(revealTimer);
      canvas.removeEventListener('wheel', onWheel);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);

      geometriesToDispose.forEach((g) => g.dispose());
      materialsToDispose.forEach((m) => m.dispose());
      texturesToDispose.forEach((t) => t.dispose());
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, [products, onClose, onOpenProduct]);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2C2933] text-[#F2ECE2] overflow-hidden select-none"
      role="dialog"
      aria-label="CampusHub 3D Gallery"
    >
      {/* WebGL mount */}
      <div ref={mountRef} className="absolute inset-0" />

      {/* Load veil */}
      <div
        className={`absolute inset-0 bg-[#2C2933] pointer-events-none transition-opacity duration-[900ms] ease-out ${
          veilVisible ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Minimal top nav */}
      <header className="fixed top-0 left-0 right-0 z-30 h-14 px-5 sm:px-7 flex items-center justify-between pointer-events-none">
        <div
          className={`flex items-center gap-3 pointer-events-auto transition-opacity duration-700 ${
            entered ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <button
            type="button"
            onClick={onClose}
            className="text-[20px] font-medium tracking-[-0.01em] text-[#F2ECE2] hover:opacity-80 transition cursor-pointer"
            style={{ fontFamily: '"Newsreader", Georgia, serif' }}
          >
            CampusHub
          </button>
          <span
            className="hidden sm:inline text-[11px] uppercase tracking-[0.14em] text-[#F2ECE2]/60"
            style={{ fontFamily: '"DM Mono", "JetBrains Mono", monospace' }}
          >
            3D Gallery
          </span>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="pointer-events-auto px-3.5 py-1.5 rounded-full border border-[#F2ECE2]/35 text-[11px] uppercase tracking-[0.12em] text-[#F2ECE2] hover:bg-[#F2ECE2] hover:text-[#1F1D24] transition cursor-pointer"
          style={{ fontFamily: '"DM Mono", "JetBrains Mono", monospace' }}
        >
          Đóng ✕
        </button>
      </header>

      {/* Left arrows */}
      <div className="fixed left-4 bottom-6 sm:bottom-auto sm:left-7 sm:top-[28vh] z-20 flex sm:flex-col gap-2.5">
        <button
          type="button"
          aria-label="Sản phẩm trước"
          onClick={() => actionsRef.current?.step(-1)}
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-[1.5px] border-[#F2ECE2] flex items-center justify-center text-[#F2ECE2] hover:bg-[#F2ECE2] hover:text-[#2C2933] transition-colors duration-200 cursor-pointer"
        >
          <ArrowLeft size={18} />
        </button>
        <button
          type="button"
          aria-label="Sản phẩm tiếp theo"
          onClick={() => actionsRef.current?.step(1)}
          className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-[1.5px] border-[#F2ECE2] flex items-center justify-center text-[#F2ECE2] hover:bg-[#F2ECE2] hover:text-[#2C2933] transition-colors duration-200 cursor-pointer"
        >
          <ArrowRight size={18} />
        </button>
      </div>

      {/* Hint text */}
      <div
        className="fixed top-16 left-4 right-4 sm:top-auto sm:left-auto sm:right-7 sm:bottom-[158px] z-20 text-left sm:text-right pointer-events-none uppercase tracking-[0.12em] leading-[1.65] text-[11px] text-[#F2ECE2]/80"
        style={{ fontFamily: '"DM Mono", "JetBrains Mono", monospace' }}
      >
        <div className="overflow-hidden">
          <div
            className={`transition-transform duration-[1000ms] ease-[cubic-bezier(.2,.7,.2,1)] ${
              entered ? 'translate-y-0' : 'translate-y-[105%]'
            }`}
          >
            {focusedProduct ? 'Nhấn vào sản phẩm để xem chi tiết' : 'Cuộn hoặc kéo để dạo hành lang'}
          </div>
        </div>
        <div className="overflow-hidden">
          <div
            className={`transition-transform duration-[1000ms] delay-75 ease-[cubic-bezier(.2,.7,.2,1)] ${
              entered ? 'translate-y-0' : 'translate-y-[105%]'
            }`}
          >
            {focusedProduct ? 'Nhấn Esc hoặc vùng trống để lùi lại' : 'Nhấn vào khung tranh để xem gần'}
          </div>
        </div>
      </div>

      {/* GALLERY | LIST toggle */}
      <div
        className="fixed bottom-7 right-4 sm:right-7 sm:bottom-[104px] z-20 flex items-center gap-0.5 p-0.5 rounded-full border border-[#F2ECE2]/35 bg-[#2C2933]/65 backdrop-blur-sm"
        style={{ fontFamily: '"DM Mono", "JetBrains Mono", monospace' }}
      >
        <button
          type="button"
          className="min-h-[26px] px-3.5 rounded-full bg-[#F2ECE2] text-[#1F1D24] text-[11px] uppercase tracking-[0.12em] font-medium cursor-default"
        >
          Gallery
        </button>
        <button
          type="button"
          onClick={onClose}
          className="min-h-[26px] px-3.5 rounded-full text-[#F2ECE2]/80 hover:text-[#F2ECE2] text-[11px] uppercase tracking-[0.12em] transition cursor-pointer"
        >
          Lưới
        </button>
      </div>

      {/* Bottom caption headline */}
      <div className="fixed left-4 bottom-24 sm:left-7 sm:bottom-7 z-20 pointer-events-none">
        <div className="overflow-hidden mb-2">
          <p
            className={`text-[11px] uppercase tracking-[0.14em] text-[#F2ECE2]/75 transition-transform duration-[1000ms] delay-100 ease-[cubic-bezier(.2,.7,.2,1)] ${
              entered ? 'translate-y-0' : 'translate-y-[105%]'
            }`}
            style={{ fontFamily: '"DM Mono", "JetBrains Mono", monospace' }}
          >
            {focusedProduct ? 'ĐANG XEM GẦN' : 'BẠN ĐANG DẠO QUANH'}
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-end gap-2 sm:gap-6">
          <div className="overflow-hidden">
            <h1
              className={`text-[clamp(52px,11vw,128px)] leading-[0.84] font-semibold uppercase tracking-[0.005em] text-[#F2ECE2] origin-bottom-left transition-transform duration-[1000ms] delay-150 ease-[cubic-bezier(.2,.7,.2,1)] ${
                entered ? 'translate-y-0' : 'translate-y-[105%]'
              }`}
              style={{ fontFamily: '"Oswald", "Arial Narrow", sans-serif' }}
            >
              CAMPUS HALL
            </h1>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="pointer-events-auto self-start sm:self-end sm:mb-2 text-[11px] uppercase tracking-[0.12em] text-[#F2ECE2] border-b border-[#F2ECE2] pb-0.5 hover:opacity-75 transition cursor-pointer"
            style={{ fontFamily: '"DM Mono", "JetBrains Mono", monospace' }}
          >
            Xem dạng lưới →
          </button>
        </div>
      </div>

      {/* Hover / focused pill */}
      <div
        ref={pillRef}
        className="fixed z-30 pointer-events-none -translate-x-1/2 -translate-y-1/2 px-3.5 py-1.5 rounded-full bg-[#F2ECE2] text-[#1F1D24] text-[11px] uppercase tracking-[0.14em] font-medium opacity-0 transition-opacity duration-150 whitespace-nowrap"
        style={{ fontFamily: '"DM Mono", "JetBrains Mono", monospace' }}
      >
        Mở sản phẩm
      </div>

      {/* Mobile focused action button */}
      {focusedProduct && focusedProduct.id > 0 && (
        <button
          type="button"
          onClick={() => onOpenProduct(focusedProduct)}
          className="sm:hidden fixed left-1/2 top-[56%] -translate-x-1/2 -translate-y-1/2 z-30 px-4 py-2 rounded-full bg-[#F2ECE2] text-[#1F1D24] text-[11px] uppercase tracking-[0.14em] font-medium shadow-lg cursor-pointer"
          style={{ fontFamily: '"DM Mono", "JetBrains Mono", monospace' }}
        >
          Mở sản phẩm →
        </button>
      )}
    </div>
  );
};
