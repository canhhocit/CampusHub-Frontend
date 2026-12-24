import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RotateCcw, Box, Wifi, WifiOff, DoorClosed } from 'lucide-react';
import type { SimCompartment } from '../../types/locker/simulation';

interface SmartLocker3DProps {
  stationName: string;
  compartments: SimCompartment[];
  openCompartmentCode?: string | null;
  selectedCode?: string | null;
  highlightedCode?: string | null;
  sensorHasItem?: boolean;
  sensorWarning?: boolean;
  mqttOnline?: boolean;
  alertCodes?: string[];
  heightClassName?: string;
  onSelectCompartment?: (comp: SimCompartment) => void;
  onDoorCloseAttempt?: () => void;
}

interface DoorNode {
  code: string;
  pivot: THREE.Group;
  doorMesh: THREE.Mesh;
  ledMat: THREE.MeshStandardMaterial;
  frameMat: THREE.MeshStandardMaterial;
  parcelGroup: THREE.Group;
  targetAngle: number;
  currentAngle: number;
}

const EMPTY_ALERT_CODES: string[] = [];

function createLabelTexture(text: string, subText?: string, bg = '#1e293b', fg = '#f8fafc'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, canvas.width - 8, canvas.height - 8);

    ctx.fillStyle = fg;
    ctx.font = 'bold 54px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, canvas.width / 2, subText ? 48 : 64);

    if (subText) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '600 22px system-ui, sans-serif';
      ctx.fillText(subText, canvas.width / 2, 94);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function getLedHex(status: SimCompartment['status'], isOpen: boolean, isWarning: boolean): number {
  if (isOpen) return isWarning ? 0xf43f5e : 0x34d399;
  switch (status) {
    case 'AVAILABLE':
      return 0x10b981;
    case 'RESERVED':
      return 0x38bdf8;
    case 'OCCUPIED':
      return 0xf59e0b;
    default:
      return 0xef4444;
  }
}

export const SmartLocker3D = ({
  stationName,
  compartments,
  openCompartmentCode,
  selectedCode,
  highlightedCode,
  sensorHasItem = false,
  sensorWarning = false,
  mqttOnline,
  alertCodes = EMPTY_ALERT_CODES,
  heightClassName = 'h-[420px] sm:h-[480px]',
  onSelectCompartment,
  onDoorCloseAttempt,
}: SmartLocker3DProps) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const doorNodesRef = useRef<Map<string, DoorNode>>(new Map());
  const controlsRef = useRef<OrbitControls | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const defaultCamPosRef = useRef<THREE.Vector3>(new THREE.Vector3(0.4, 0.4, 5.2));
  const compsRef = useRef<SimCompartment[]>(compartments);
  const openCodeRef = useRef<string | null | undefined>(openCompartmentCode);
  const selectedCodeRef = useRef<string | null | undefined>(selectedCode);
  const highlightedCodeRef = useRef<string | null | undefined>(highlightedCode);
  const sensorItemRef = useRef<boolean>(sensorHasItem);
  const sensorWarnRef = useRef<boolean>(sensorWarning);
  const alertCodesRef = useRef<string[]>(alertCodes);
  const onSelectRef = useRef(onSelectCompartment);
  const invalidateRef = useRef<(() => void) | null>(null);

  const [hoveredCode, setHoveredCode] = useState<string | null>(null);

  useEffect(() => {
    compsRef.current = compartments;
    openCodeRef.current = openCompartmentCode;
    selectedCodeRef.current = selectedCode;
    highlightedCodeRef.current = highlightedCode;
    sensorItemRef.current = sensorHasItem;
    sensorWarnRef.current = sensorWarning;
    alertCodesRef.current = alertCodes;
    onSelectRef.current = onSelectCompartment;
    invalidateRef.current?.();
  }, [
    alertCodes,
    compartments,
    highlightedCode,
    onSelectCompartment,
    openCompartmentCode,
    selectedCode,
    sensorHasItem,
    sensorWarning,
  ]);

  const resetCamera = () => {
    if (cameraRef.current && controlsRef.current) {
      cameraRef.current.position.copy(defaultCamPosRef.current);
      controlsRef.current.target.set(0, 0, 0);
      controlsRef.current.update();
    }
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1120);
    scene.fog = new THREE.Fog(0x0b1120, 9, 18);

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 440;
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 50);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.6;
    controls.maxDistance = 9.0;
    controls.maxPolarAngle = Math.PI * 0.56;
    controls.minPolarAngle = Math.PI * 0.22;
    controlsRef.current = controls;

    // Studio Lighting
    scene.add(new THREE.AmbientLight(0xdbeafe, 0.85));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
    keyLight.position.set(4, 6, 5);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-4, 3, -3);
    scene.add(rimLight);

    // Floor Grid & Platform
    const floorGeo = new THREE.PlaneGeometry(24, 24);
    const floorMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.1 });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const grid = new THREE.GridHelper(14, 28, 0x1e293b, 0x1e293b);
    grid.position.y = 0.004;
    scene.add(grid);

    // Build Locker Cabinet Group
    const cabinetGroup = new THREE.Group();
    scene.add(cabinetGroup);

    const list = compsRef.current.length > 0
      ? compsRef.current
      : ([{ id: 1, code: 'A1', size: 'M', status: 'AVAILABLE' }] as SimCompartment[]);

    const cols = list.length <= 5 ? 3 : 4;
    const rows = Math.ceil(list.length / cols);
    const cellW = 0.88;
    const cellH = 0.72;
    const cellD = 0.76;
    const gap = 0.06;
    const padX = 0.14;
    const padY = 0.16;

    const totalW = cols * cellW + (cols - 1) * gap + padX * 2;
    const totalH = rows * cellH + (rows - 1) * gap + padY * 2 + 0.34; // + header sign
    const plinthH = 0.12;

    floor.position.y = -totalH / 2 - plinthH;
    grid.position.y = floor.position.y + 0.004;

    const camDist = Math.max(4.4, Math.max(totalW * 1.15, totalH * 1.25));
    defaultCamPosRef.current.set(0.35, 0.25, camDist);
    camera.position.copy(defaultCamPosRef.current);
    controls.target.set(0, 0, 0);
    controls.update();

    const disposables: Array<{ dispose: () => void }> = [floorGeo, floorMat];
    const track = <T extends { dispose: () => void }>(item: T): T => {
      disposables.push(item);
      return item;
    };

    // Outer Steel Shell
    const shellMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.55, roughness: 0.4 }));
    const darkMat = track(new THREE.MeshStandardMaterial({ color: 0x090d16, metalness: 0.3, roughness: 0.7 }));
    const plinthMat = track(new THREE.MeshStandardMaterial({ color: 0x020617, metalness: 0.4, roughness: 0.8 }));

    const backGeo = track(new THREE.BoxGeometry(totalW, totalH, 0.08));
    const backMesh = new THREE.Mesh(backGeo, shellMat);
    backMesh.position.set(0, 0, -cellD / 2 + 0.04);
    backMesh.castShadow = true;
    backMesh.receiveShadow = true;
    cabinetGroup.add(backMesh);

    const sideGeo = track(new THREE.BoxGeometry(padX * 0.9, totalH, cellD));
    const leftWall = new THREE.Mesh(sideGeo, shellMat);
    leftWall.position.set(-totalW / 2 + (padX * 0.9) / 2, 0, 0);
    leftWall.castShadow = true;
    cabinetGroup.add(leftWall);

    const rightWall = new THREE.Mesh(sideGeo, shellMat);
    rightWall.position.set(totalW / 2 - (padX * 0.9) / 2, 0, 0);
    rightWall.castShadow = true;
    cabinetGroup.add(rightWall);

    const topGeo = track(new THREE.BoxGeometry(totalW, 0.12, cellD + 0.04));
    const topCap = new THREE.Mesh(topGeo, shellMat);
    topCap.position.set(0, totalH / 2 - 0.06, 0.02);
    topCap.castShadow = true;
    cabinetGroup.add(topCap);

    const plinthGeo = track(new THREE.BoxGeometry(totalW * 0.96, plinthH, cellD * 0.94));
    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.set(0, -totalH / 2 - plinthH / 2, 0);
    cabinetGroup.add(plinth);

    // Top illuminated brand header
    const headerTex = track(createLabelTexture('CAMPUSHUB', 'SMART LOCKER 3D', '#0f172a', '#34d399'));
    const headerGeo = track(new THREE.PlaneGeometry(Math.min(totalW - 0.3, 2.2), 0.24));
    const headerMat = track(new THREE.MeshBasicMaterial({ map: headerTex }));
    const headerMesh = new THREE.Mesh(headerGeo, headerMat);
    headerMesh.position.set(0, totalH / 2 - 0.22, cellD / 2 + 0.005);
    cabinetGroup.add(headerMesh);

    // Shared compartment geometries
    const cavityGeo = track(new THREE.BoxGeometry(cellW - 0.04, cellH - 0.04, cellD - 0.08));
    const scalePlateGeo = track(new THREE.BoxGeometry(cellW * 0.68, 0.025, cellD * 0.62));
    const scaleMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 }));
    const parcelGeo = track(new THREE.BoxGeometry(cellW * 0.5, cellH * 0.44, cellD * 0.48));
    const parcelMat = track(new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72, metalness: 0.05 }));
    const tapeGeo = track(new THREE.BoxGeometry(cellW * 0.51, 0.04, cellD * 0.14));
    const tapeMat = track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.5 }));
    const doorGeo = track(new THREE.BoxGeometry(cellW - 0.02, cellH - 0.02, 0.04));
    const handleGeo = track(new THREE.BoxGeometry(0.03, 0.16, 0.03));
    const handleMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.2 }));
    const ledGeo = track(new THREE.SphereGeometry(0.028, 12, 12));
    const labelGeo = track(new THREE.PlaneGeometry(0.32, 0.16));
    const frameGeo = track(new THREE.EdgesGeometry(doorGeo));

    const doorNodes = new Map<string, DoorNode>();
    const clickableMeshes: THREE.Object3D[] = [];

    const startX = -((cols - 1) * (cellW + gap)) / 2;
    const startY = totalH / 2 - 0.36 - padY - cellH / 2;

    list.forEach((comp, index) => {
      const r = Math.floor(index / cols);
      const c = index % cols;
      const cx = startX + c * (cellW + gap);
      const cy = startY - r * (cellH + gap);

      // Interior cavity
      const cavity = new THREE.Mesh(cavityGeo, darkMat);
      cavity.position.set(cx, cy, -0.02);
      cabinetGroup.add(cavity);

      // HX711 Load Cell Plate
      const scalePlate = new THREE.Mesh(scalePlateGeo, scaleMat);
      scalePlate.position.set(cx, cy - cellH / 2 + 0.05, 0);
      cabinetGroup.add(scalePlate);

      // Parcel 3D inside
      const parcelGroup = new THREE.Group();
      const parcelBox = new THREE.Mesh(parcelGeo, parcelMat);
      parcelBox.castShadow = true;
      const tapeBox = new THREE.Mesh(tapeGeo, tapeMat);
      tapeBox.position.y = (cellH * 0.44) / 2 - 0.01;
      parcelGroup.add(parcelBox, tapeBox);
      parcelGroup.position.set(cx, cy - cellH / 2 + 0.07 + (cellH * 0.44) / 2, 0.02);
      cabinetGroup.add(parcelGroup);

      // Door Pivot (hinged on left edge)
      const pivot = new THREE.Group();
      pivot.position.set(cx - (cellW - 0.02) / 2, cy, cellD / 2 - 0.01);
      cabinetGroup.add(pivot);

      const doorMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x334155,
          metalness: 0.45,
          roughness: 0.38,
        })
      );
      const doorMesh = new THREE.Mesh(doorGeo, doorMat);
      doorMesh.position.set((cellW - 0.02) / 2, 0, 0);
      doorMesh.castShadow = true;
      doorMesh.receiveShadow = true;
      doorMesh.userData = { code: comp.code };
      pivot.add(doorMesh);
      clickableMeshes.push(doorMesh);

      const frameMat = track(new THREE.LineBasicMaterial({ color: 0x475569 }) as unknown as THREE.MeshStandardMaterial);
      const frameLines = new THREE.LineSegments(frameGeo, frameMat as unknown as THREE.LineBasicMaterial);
      frameLines.position.copy(doorMesh.position);
      pivot.add(frameLines);

      const handle = new THREE.Mesh(handleGeo, handleMat);
      handle.position.set(cellW - 0.09, 0, 0.03);
      pivot.add(handle);

      const ledMat = track(
        new THREE.MeshStandardMaterial({
          color: 0x10b981,
          emissive: 0x10b981,
          emissiveIntensity: 1.5,
          roughness: 0.2,
        })
      );
      const led = new THREE.Mesh(ledGeo, ledMat);
      led.position.set(cellW - 0.11, cellH / 2 - 0.1, 0.025);
      pivot.add(led);

      const labelTex = track(createLabelTexture(comp.code, comp.size ? `SIZE ${comp.size}` : undefined, '#0f172a', '#e2e8f0'));
      const labelMat = track(new THREE.MeshBasicMaterial({ map: labelTex }));
      const labelMesh = new THREE.Mesh(labelGeo, labelMat);
      labelMesh.position.set((cellW - 0.02) / 2 - 0.04, 0.02, 0.022);
      pivot.add(labelMesh);

      doorNodes.set(comp.code, {
        code: comp.code,
        pivot,
        doorMesh,
        ledMat,
        frameMat,
        parcelGroup,
        targetAngle: 0,
        currentAngle: 0,
      });
    });

    doorNodesRef.current = doorNodes;

    // Pointer interaction (Hover & Click)
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (e: PointerEvent) => {
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const hitCode = hits[0].object.userData?.code as string;
        renderer.domElement.style.cursor = 'pointer';
        setHoveredCode(hitCode);
      } else {
        renderer.domElement.style.cursor = 'grab';
        setHoveredCode(null);
      }
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return; // Dragging camera, not clicking
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableMeshes, false);
      if (hits.length > 0) {
        const hitCode = hits[0].object.userData?.code as string;
        const found = compsRef.current.find((c) => c.code === hitCode);
        if (found) onSelectRef.current?.(found);
      }
    };

    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    // ResizeObserver
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          renderer.setSize(w, h, false);
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          requestRender();
        }
      }
    });
    resizeObserver.observe(container);

    let rafId: number | undefined;
    let visible = false;
    function requestRender() {
      if (visible && rafId === undefined) rafId = requestAnimationFrame(animate);
    }
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) requestRender();
    });
    visibility.observe(container);
    invalidateRef.current = requestRender;
    controls.addEventListener('change', requestRender);

    function animate(timeMs: number) {
      rafId = undefined;
      if (!visible) return;
      const blink = Math.sin(timeMs * 0.008) > 0;

      for (const comp of compsRef.current) {
        const node = doorNodes.get(comp.code);
        if (!node) continue;

        const isOpen = openCodeRef.current === comp.code;
        const isSelected = selectedCodeRef.current === comp.code || highlightedCodeRef.current === comp.code;
        const hasAlert = alertCodesRef.current.includes(comp.code) || comp.status === 'ERROR';

        node.targetAngle = isOpen ? -Math.PI * 0.52 : 0;
        if (prefersReducedMotion) {
          node.currentAngle = node.targetAngle;
        } else {
          node.currentAngle += (node.targetAngle - node.currentAngle) * 0.14;
        }
        if (isOpen || hasAlert || Math.abs(node.currentAngle - node.targetAngle) > 0.0001) requestRender();
        else node.currentAngle = node.targetAngle;
        node.pivot.rotation.y = node.currentAngle;

        // Parcel visibility
        node.parcelGroup.visible = isOpen ? sensorItemRef.current : comp.status === 'OCCUPIED';

        // LED & Frame color
        const ledHex = hasAlert ? 0xef4444 : getLedHex(comp.status, isOpen, sensorWarnRef.current);
        node.ledMat.color.setHex(ledHex);
        node.ledMat.emissive.setHex(ledHex);
        node.ledMat.emissiveIntensity = hasAlert ? (blink ? 2.4 : 0.2) : isOpen ? (blink ? 2.2 : 0.7) : 1.4;

        const frameColor = isOpen
          ? sensorWarnRef.current
            ? 0xf43f5e
            : 0x34d399
          : hasAlert
            ? 0xef4444
            : isSelected
              ? 0x38bdf8
              : 0x475569;
        (node.frameMat as unknown as THREE.LineBasicMaterial).color.setHex(frameColor);
      }

      controls.update();
      renderer.render(scene, camera);
    }

    return () => {
      invalidateRef.current = null;
      visibility.disconnect();
      controls.removeEventListener('change', requestRender);
      if (rafId !== undefined) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [compartments.length]);

  const activeComp = compartments.find((c) => c.code === (openCompartmentCode || hoveredCode || selectedCode));

  return (
    <div className="relative rounded-xl border border-slate-800 bg-slate-950 overflow-hidden shadow-lg">
      {/* Top HUD Bar */}
      <div className="absolute top-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-2 bg-slate-900/85 backdrop-blur-md border border-slate-700/80 px-3 py-1.5 rounded-lg pointer-events-auto">
          <Box size={15} className="text-emerald-400" />
          <span className="text-xs font-bold text-white tracking-wide">{stationName}</span>
          {mqttOnline !== undefined && (
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                mqttOnline
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                  : 'bg-slate-700/70 text-slate-300 border border-slate-600'
              }`}
            >
              {mqttOnline ? <Wifi size={10} /> : <WifiOff size={10} />}
              {mqttOnline ? 'MQTT Online' : 'MQTT Offline'}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          {openCompartmentCode && onDoorCloseAttempt && (
            <button
              type="button"
              onClick={onDoorCloseAttempt}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold shadow-md transition ${
                sensorWarning
                  ? 'bg-rose-600 hover:bg-rose-500 text-white'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white'
              }`}
            >
              <DoorClosed size={14} />
              Đóng cửa ngăn {openCompartmentCode}
            </button>
          )}
          <button
            type="button"
            onClick={resetCamera}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900/85 hover:bg-slate-800 text-slate-200 border border-slate-700 text-xs font-semibold backdrop-blur-md transition"
            title="Đặt lại góc nhìn 3D"
          >
            <RotateCcw size={13} />
            Đặt lại góc nhìn
          </button>
        </div>
      </div>

      {/* 3D Canvas Container */}
      <div ref={containerRef} className={`w-full ${heightClassName}`} />

      {/* Bottom Spatial Info Bar */}
      <div className="absolute bottom-3 left-3 right-3 z-10 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
        <div className="bg-slate-900/85 backdrop-blur-md border border-slate-700/80 px-3 py-1.5 rounded-lg text-[11px] text-slate-300">
          {activeComp ? (
            <span>
              Ngăn <strong className="text-white font-mono">{activeComp.code}</strong> • Trạng thái:{' '}
              <strong className="text-emerald-300">{activeComp.status}</strong>
              {activeComp.weightGrams != null && (
                <> • Cân HX711: <strong className="text-amber-300">{(activeComp.weightGrams / 1000).toFixed(2)} kg</strong></>
              )}
            </span>
          ) : (
            <span>Kéo để xoay 360° • Cuộn để phóng to/thu nhỏ • Click vào cửa ngăn để chọn</span>
          )}
        </div>

        <div className="hidden sm:flex items-center gap-3 bg-slate-900/85 backdrop-blur-md border border-slate-700/80 px-3 py-1.5 rounded-lg text-[11px] text-slate-300">
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-400" />Trống</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-400" />Có hàng</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-sky-400" />Giữ chỗ</span>
          <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-rose-500" />Lỗi/Cảnh báo</span>
        </div>
      </div>
    </div>
  );
};
