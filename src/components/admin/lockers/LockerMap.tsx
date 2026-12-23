import { useEffect, useRef, useState } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Locker } from '../../../types/locker';
import { Layers, Crosshair, AlertTriangle, Compass } from 'lucide-react';

interface LockerMapProps {
    lockers: Locker[];
    selectedLockerId?: number | null;
    onSelectLocker?: (locker: Locker) => void;
    className?: string;
}

// MapLibre uses [lng, lat]
const DEFAULT_CENTER: [number, number] = [105.8458, 21.0049];
const DEFAULT_ZOOM = 15.5;

const RASTER_STYLE: maplibregl.StyleSpecification = {
    version: 8,
    sources: {
        'campus-roads': {
            type: 'raster',
            tiles: [
                'https://mt0.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                'https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                'https://mt2.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
                'https://mt3.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
            ],
            tileSize: 256,
            attribution: '&copy; Google Maps',
        },
    },
    layers: [
        {
            id: 'campus-roads-layer',
            type: 'raster',
            source: 'campus-roads',
            minzoom: 0,
            maxzoom: 20,
        },
    ],
};

export const LockerMap = ({ lockers, selectedLockerId, onSelectLocker, className = '' }: LockerMapProps) => {
    const mapContainerRef = useRef<HTMLDivElement | null>(null);
    const mapInstanceRef = useRef<maplibregl.Map | null>(null);
    const markersRef = useRef<Map<number, maplibregl.Marker>>(new Map());
    const userMarkersRef = useRef<Set<maplibregl.Marker>>(new Set());
    const userMarkerRef = useRef<maplibregl.Marker | null>(null);
    const [statusFilter, setStatusFilter] = useState<string>('ALL');
    const [isLocating, setIsLocating] = useState<boolean>(false);
    const [is3DTilt, setIs3DTilt] = useState<boolean>(true);

    useEffect(() => {
        if (!mapContainerRef.current) return;

        const map = new maplibregl.Map({
            container: mapContainerRef.current,
            style: RASTER_STYLE,
            center: DEFAULT_CENTER,
            zoom: DEFAULT_ZOOM,
            pitch: 45,
            bearing: -12,
            attributionControl: false,
        });

        map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
        map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right');

        mapInstanceRef.current = map;
        const markers = markersRef.current;
        const userMarkers = userMarkersRef.current;

        return () => {
            markers.forEach((m) => m.remove());
            markers.clear();
            userMarkers.forEach((marker) => marker.remove());
            userMarkers.clear();
            userMarkerRef.current = null;
            map.remove();
            mapInstanceRef.current = null;
        };
    }, []);

    const createMarkerElement = (locker: Locker, isSelected: boolean) => {
        let badgeColor = '#10b981';
        if (locker.status === 'MAINTENANCE') {
            badgeColor = '#f59e0b';
        } else if (locker.status === 'INACTIVE' || locker.status === 'OFFLINE') {
            badgeColor = '#ef4444';
        }

        const size = isSelected ? 48 : 40;
        const total = locker.totalCompartments || 0;
        const available = locker.availableCompartments || 0;

        const el = document.createElement('div');
        el.style.width = `${size}px`;
        el.style.height = `${size + 6}px`;
        el.style.cursor = 'pointer';
        el.innerHTML = `
            <div style="position: relative; width: ${size}px; height: ${size}px; display: flex; align-items: center; justify-content: center;">
                ${isSelected ? `<div style="position: absolute; inset: -6px; border-radius: 9999px; background-color: rgba(16, 185, 129, 0.35); animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;"></div>` : ''}
                <div style="
                    width: 100%; height: 100%; border-radius: 12px;
                    background: white; border: 2.5px solid ${badgeColor};
                    box-shadow: 0 6px 16px rgba(15, 23, 42, 0.25);
                    display: flex; flex-direction: column; align-items: center; justify-content: center;
                    position: relative; transition: transform 0.2s;
                ">
                    ${locker.mqttOnline ? `<span title="MQTT Online" style="position: absolute; top: -4px; right: -4px; width: 10px; height: 10px; border-radius: 9999px; background: #10b981; border: 2px solid white;"></span>` : ''}
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="${badgeColor}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                        <rect width="18" height="18" x="3" y="3" rx="2"/><path d="M7 8h10"/><path d="M7 12h10"/><path d="M7 16h10"/>
                    </svg>
                    <span style="font-size: 9px; font-weight: 800; color: #1e293b; margin-top: 1px; font-family: monospace;">
                        ${available}/${total}
                    </span>
                </div>
                <div style="
                    position: absolute; bottom: -5px; left: 50%; transform: translateX(-50%);
                    width: 0; height: 0;
                    border-left: 5px solid transparent;
                    border-right: 5px solid transparent;
                    border-top: 6px solid ${badgeColor};
                "></div>
            </div>
        `;
        return el;
    };

    useEffect(() => {
        const map = mapInstanceRef.current;
        if (!map) return;

        markersRef.current.forEach((marker) => marker.remove());
        markersRef.current.clear();

        const filteredLockers = lockers.filter((l) => {
            if (statusFilter === 'ALL') return true;
            return l.status === statusFilter;
        });

        const lockersWithCoords = filteredLockers.filter(
            (l) => l.latitude != null && l.longitude != null && !isNaN(l.latitude) && !isNaN(l.longitude)
        );

        const bounds = new maplibregl.LngLatBounds();

        lockersWithCoords.forEach((locker) => {
            const lngLat: [number, number] = [locker.longitude!, locker.latitude!];
            bounds.extend(lngLat);

            const isSelected = locker.id === selectedLockerId;
            const el = createMarkerElement(locker, isSelected);

            const statusBadgeColor =
                locker.status === 'ACTIVE'
                    ? 'background-color: #ecfdf5; color: #047857; border: 1px solid #a7f3d0;'
                    : locker.status === 'MAINTENANCE'
                    ? 'background-color: #fffbeb; color: #b45309; border: 1px solid #fde68a;'
                    : 'background-color: #fef2f2; color: #b91c1c; border: 1px solid #fecaca;';

            const statusLabel =
                locker.status === 'ACTIVE'
                    ? 'Hoạt động'
                    : locker.status === 'MAINTENANCE'
                    ? 'Đang bảo trì'
                    : 'Ngừng hoạt động';

            const totalComp = locker.totalCompartments || 0;
            const availComp = locker.availableCompartments || 0;
            const percentAvail = totalComp > 0 ? Math.round((availComp / totalComp) * 100) : 0;

            const popupContent = document.createElement('div');
            popupContent.style.cssText = 'font-family: inherit; width: 230px; padding: 2px;';

            const header = document.createElement('div');
            header.style.cssText = 'display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;';
            const code = document.createElement('span');
            code.style.cssText = 'font-size: 11px; font-weight: 700; color: #0f172a; text-transform: uppercase; letter-spacing: 0.05em;';
            code.textContent = locker.code;
            const status = document.createElement('span');
            status.style.cssText = `font-size: 10px; font-weight: 700; padding: 2px 6px; border-radius: 4px; ${statusBadgeColor}`;
            status.textContent = statusLabel;
            header.append(code, status);
            popupContent.append(header);

            const name = document.createElement('h4');
            name.style.cssText = 'font-size: 14px; font-weight: 700; color: #0f172a; margin: 0 0 4px 0; line-height: 1.3;';
            name.textContent = locker.name;
            popupContent.append(name);

            const location = document.createElement('p');
            location.style.cssText = 'font-size: 11px; color: #64748b; margin: 0 0 10px 0; line-height: 1.4;';
            location.textContent = locker.location;
            popupContent.append(location);

            const capacity = document.createElement('div');
            capacity.style.cssText = 'background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px 8px; margin-bottom: 10px;';
            const capacityText = document.createElement('div');
            capacityText.style.cssText = 'display: flex; justify-content: space-between; font-size: 11px; font-weight: 600; color: #334155; margin-bottom: 4px;';
            const capacityLabel = document.createElement('span');
            capacityLabel.textContent = 'Sức chứa ngăn trống:';
            const capacityValue = document.createElement('span');
            capacityValue.style.cssText = 'color: #059669; font-weight: 700;';
            capacityValue.textContent = `${availComp}/${totalComp}`;
            capacityText.append(capacityLabel, capacityValue);
            const progress = document.createElement('div');
            progress.style.cssText = 'width: 100%; height: 6px; background-color: #e2e8f0; border-radius: 9999px; overflow: hidden;';
            const progressFill = document.createElement('div');
            progressFill.style.cssText = `width: ${percentAvail}%; height: 100%; background-color: #10b981; border-radius: 9999px;`;
            progress.append(progressFill);
            capacity.append(capacityText, progress);
            popupContent.append(capacity);

            const detailsLink = document.createElement('a');
            detailsLink.href = `/admin/lockers/${locker.id}`;
            detailsLink.style.cssText = 'display: flex; align-items: center; justify-content: center; gap: 4px; width: 100%; background-color: #059669; color: white; font-size: 11px; font-weight: 700; padding: 6px 0; border-radius: 6px; text-decoration: none;';
            detailsLink.textContent = 'Xem chi tiết & Quản lý ngăn →';
            popupContent.append(detailsLink);

            const popup = new maplibregl.Popup({ offset: 36, maxWidth: '260px' }).setDOMContent(popupContent);

            const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
                .setLngLat(lngLat)
                .setPopup(popup)
                .addTo(map);

            el.addEventListener('click', () => {
                onSelectLocker?.(locker);
            });

            markersRef.current.set(locker.id, marker);
        });

        if (lockersWithCoords.length === 1) {
            const only = lockersWithCoords[0];
            map.flyTo({ center: [only.longitude!, only.latitude!], zoom: 16.5, duration: 700 });
        } else if (lockersWithCoords.length > 1) {
            map.fitBounds(bounds, { padding: 55, maxZoom: 17, duration: 700 });
        }
    }, [lockers, statusFilter, selectedLockerId, onSelectLocker]);

    useEffect(() => {
        if (!selectedLockerId || !mapInstanceRef.current) return;
        const marker = markersRef.current.get(selectedLockerId);
        if (marker) {
            mapInstanceRef.current.flyTo({ center: marker.getLngLat(), zoom: 17, duration: 800 });
            if (!marker.getPopup()?.isOpen()) {
                marker.togglePopup();
            }
        }
    }, [selectedLockerId]);

    const handleToggleTilt = () => {
        const next = !is3DTilt;
        setIs3DTilt(next);
        mapInstanceRef.current?.easeTo({
            pitch: next ? 45 : 0,
            bearing: next ? -12 : 0,
            duration: 600,
        });
    };

    const handleLocateMe = () => {
        if (!navigator.geolocation) {
            alert('Trình duyệt của bạn không hỗ trợ định vị GPS.');
            return;
        }
        setIsLocating(true);
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const lngLat: [number, number] = [pos.coords.longitude, pos.coords.latitude];
                setIsLocating(false);
                if (mapInstanceRef.current) {
                    mapInstanceRef.current.flyTo({ center: lngLat, zoom: 17, duration: 1000 });
                    if (userMarkerRef.current) {
                        userMarkerRef.current.remove();
                        userMarkersRef.current.delete(userMarkerRef.current);
                    }
                    const dot = document.createElement('div');
                    dot.style.width = '16px';
                    dot.style.height = '16px';
                    dot.style.borderRadius = '9999px';
                    dot.style.backgroundColor = '#3b82f6';
                    dot.style.border = '3px solid white';
                    dot.style.boxShadow = '0 0 0 4px rgba(59,130,246,0.3)';
                    const userPopupContent = document.createElement('div');
                    userPopupContent.style.cssText = 'font-size: 11px; font-weight: 700;';
                    userPopupContent.textContent = 'Vị trí của bạn';
                    const userMarker = new maplibregl.Marker({ element: dot })
                        .setLngLat(lngLat)
                        .setPopup(new maplibregl.Popup({ offset: 12 }).setDOMContent(userPopupContent))
                        .addTo(mapInstanceRef.current);
                    userMarkerRef.current = userMarker;
                    userMarkersRef.current.add(userMarker);
                    userMarkerRef.current.togglePopup();
                }
            },
            () => {
                setIsLocating(false);
                alert('Không thể xác định vị trí hiện tại. Vui lòng cho phép quyền truy cập GPS.');
            },
            { enableHighAccuracy: true, timeout: 8000 }
        );
    };

    const handleResetView = () => {
        const map = mapInstanceRef.current;
        if (!map) return;
        const valid = lockers.filter((l) => l.latitude != null && l.longitude != null);
        if (valid.length > 1) {
            const bounds = new maplibregl.LngLatBounds();
            valid.forEach((l) => bounds.extend([l.longitude!, l.latitude!]));
            map.fitBounds(bounds, { padding: 55, maxZoom: 17, duration: 700 });
        } else if (valid.length === 1) {
            map.flyTo({ center: [valid[0].longitude!, valid[0].latitude!], zoom: 16.5, duration: 700 });
        } else {
            map.flyTo({ center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM, pitch: is3DTilt ? 45 : 0, bearing: is3DTilt ? -12 : 0 });
        }
    };

    return (
        <div className={`relative w-full h-[540px] rounded-xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100 ${className}`}>
            {/* Top Overlay Controls */}
            <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-2">
                <div className="bg-white/95 backdrop-blur-xs p-1 rounded-lg border border-slate-200/80 shadow-xs flex items-center gap-1 text-xs font-semibold">
                    <button
                        type="button"
                        onClick={() => setStatusFilter('ALL')}
                        className={`px-2.5 py-1 rounded-md transition ${
                            statusFilter === 'ALL' ? 'bg-slate-900 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                        Tất cả ({lockers.length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setStatusFilter('ACTIVE')}
                        className={`px-2.5 py-1 rounded-md transition flex items-center gap-1 ${
                            statusFilter === 'ACTIVE' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                        Hoạt động ({lockers.filter((l) => l.status === 'ACTIVE').length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setStatusFilter('MAINTENANCE')}
                        className={`px-2.5 py-1 rounded-md transition flex items-center gap-1 ${
                            statusFilter === 'MAINTENANCE' ? 'bg-amber-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-300"></span>
                        Bảo trì ({lockers.filter((l) => l.status === 'MAINTENANCE').length})
                    </button>
                    <button
                        type="button"
                        onClick={() => setStatusFilter('INACTIVE')}
                        className={`px-2.5 py-1 rounded-md transition flex items-center gap-1 ${
                            statusFilter === 'INACTIVE' ? 'bg-rose-600 text-white shadow-2xs' : 'text-slate-600 hover:bg-slate-100'
                        }`}
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-rose-300"></span>
                        Ngừng ({lockers.filter((l) => l.status === 'INACTIVE' || l.status === 'OFFLINE').length})
                    </button>
                </div>

                <button
                    type="button"
                    onClick={handleResetView}
                    className="bg-white/95 backdrop-blur-xs px-2.5 py-1.5 rounded-lg border border-slate-200/80 shadow-xs text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 transition"
                    title="Căn vừa màn hình toàn bộ các trạm tủ"
                >
                    <Layers size={14} className="text-emerald-600" />
                    <span>Toàn cảnh</span>
                </button>

                <button
                    type="button"
                    onClick={handleToggleTilt}
                    className={`backdrop-blur-xs px-2.5 py-1.5 rounded-lg border shadow-xs text-xs font-semibold flex items-center gap-1.5 transition ${
                        is3DTilt
                            ? 'bg-slate-900 text-white border-slate-800'
                            : 'bg-white/95 text-slate-700 border-slate-200/80 hover:bg-slate-50'
                    }`}
                    title="Chuyển góc nhìn nghiêng 3D / phẳng 2D"
                >
                    <Compass size={14} />
                    <span>{is3DTilt ? 'Góc 3D' : 'Góc 2D'}</span>
                </button>

                {(() => {
                    const withoutGpsCount = lockers.filter((l) => l.latitude == null || l.longitude == null).length;
                    if (withoutGpsCount === 0) return null;
                    return (
                        <div className="bg-amber-50/95 backdrop-blur-xs px-2.5 py-1.5 rounded-lg border border-amber-300/80 shadow-xs text-xs font-semibold text-amber-800 flex items-center gap-1.5">
                            <AlertTriangle size={13} className="text-amber-600 shrink-0" />
                            <span>{withoutGpsCount} tủ chưa có GPS</span>
                        </div>
                    );
                })()}
            </div>

            <button
                type="button"
                onClick={handleLocateMe}
                disabled={isLocating}
                className="absolute top-3 right-3 z-10 bg-white/95 backdrop-blur-xs p-2 rounded-lg border border-slate-200/80 shadow-xs text-slate-700 hover:bg-slate-50 hover:text-blue-600 transition flex items-center gap-1.5 text-xs font-semibold"
                title="Định vị vị trí của tôi"
            >
                <Crosshair size={16} className={isLocating ? 'animate-spin text-blue-600' : 'text-blue-500'} />
                <span className="hidden sm:inline">{isLocating ? 'Đang dò vị trí...' : 'Vị trí của tôi'}</span>
            </button>

            <div ref={mapContainerRef} className="w-full h-full" />

            <div className="absolute bottom-3 left-3 z-10 bg-white/90 backdrop-blur-xs px-3 py-2 rounded-lg border border-slate-200 shadow-2xs text-[11px] text-slate-600 flex items-center gap-3">
                <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
                    <span>Hoạt động</span>
                </div>
                <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                    <span>Bảo trì</span>
                </div>
                <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
                    <span>Ngừng/Lỗi</span>
                </div>
            </div>
        </div>
    );
};
