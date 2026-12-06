import { useEffect, useRef } from 'react';
import L from 'leaflet';

function escapeHtml(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createFacilityMarkerIcon(facility, isSelected) {
  const type = facility.facility_type || 'hospital';
  const bg = isSelected
    ? '#be123c'
    : type === 'emergency'
      ? '#e11d48'
      : type === 'clinic'
        ? '#1e3a5f'
        : '#0d9488';

  const ring = isSelected
    ? 'rgba(190, 18, 60, 0.30)'
    : type === 'emergency'
      ? 'rgba(225, 29, 72, 0.22)'
      : 'rgba(13, 148, 136, 0.22)';

  const symbol = type === 'emergency' ? '+' : type === 'clinic' ? 'C' : 'H';
  const size = isSelected ? 38 : 31;

  return L.divIcon({
    className: 'mediconnect-facility-marker',
    html: `
      <div style="
        width:${size}px;
        height:${size}px;
        border-radius:9999px;
        background:${bg};
        border:3px solid #ffffff;
        box-shadow:0 0 0 5px ${ring}, 0 6px 14px rgba(11,31,58,0.28);
        display:flex;
        align-items:center;
        justify-content:center;
        color:#ffffff;
        font-weight:800;
        font-size:${isSelected ? 16 : 13}px;
        line-height:1;
      ">${symbol}</div>
    `,
    iconSize: [size, size],
    iconAnchor: [size / 2, size / 2],
    popupAnchor: [0, -size / 2],
  });
}

function createUserLocationIcon() {
  return L.divIcon({
    className: 'mediconnect-user-location',
    html: `
      <div style="
        width:18px;
        height:18px;
        border-radius:9999px;
        background:#2563eb;
        border:3px solid #ffffff;
        box-shadow:0 0 0 8px rgba(37, 99, 235, 0.28);
      "></div>
    `,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });
}

export default function HospitalMap({
  hospitals,
  selectedHospital,
  onSelectHospital,
  userLocation = null,
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markersRef = useRef({});
  const userMarkerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter = userLocation
      ? [userLocation.lat, userLocation.lon]
      : selectedHospital
        ? [selectedHospital.latitude, selectedHospital.longitude]
        : [20.5937, 78.9629];

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: userLocation ? 12 : selectedHospital ? 11 : 5,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    mapRef.current = map;
    const resizeTimer = setTimeout(() => {
      if (mapRef.current === map && containerRef.current) {
        try {
          map.invalidateSize();
        } catch {
          // Ignore if map was already torn down during fast route transitions
        }
      }
    }, 250);

    return () => {
      clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markersRef.current = {};
      userMarkerRef.current = null;
    };
  }, []);

  // Update User GPS Marker
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
      userMarkerRef.current = null;
    }

    if (userLocation) {
      userMarkerRef.current = L.marker([userLocation.lat, userLocation.lon], {
        icon: createUserLocationIcon(),
        zIndexOffset: 500,
      })
        .addTo(map)
        .bindPopup('<div style="font-size:12px;font-weight:700;color:#1d4ed8;">Your Current Location</div>');
    }
  }, [userLocation]);

  // Update Facility Markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};

    hospitals.forEach((h) => {
      const isSelected = selectedHospital?.id === h.id;
      const phone = h.phone || h.emergency_phone || null;
      const isVerified = h.verification_status === 'verified';

      const originParam = userLocation ? `&origin=${userLocation.lat},${userLocation.lon}` : '';
      const directionsUrl = `https://www.google.com/maps/dir/?api=1${originParam}&destination=${h.latitude},${h.longitude}`;

      const badgeHtml = isVerified
        ? '<span style="background:#ecfdf5;color:#047857;border:1px solid #a7f3d0;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:700;">Verified</span>'
        : '<span style="background:#fffbeb;color:#b45309;border:1px solid #fde68a;padding:1px 6px;border-radius:999px;font-size:10px;font-weight:700;">Unverified Listing</span>';

      const phoneHtml =
        phone && h.phone_verified
          ? `<a href="tel:${escapeHtml(phone)}" style="background:#e11d48;color:#fff;font-weight:700;font-size:11px;padding:4px 9px;border-radius:8px;text-decoration:none;">Call ${escapeHtml(phone)}</a>`
          : phone
            ? `<a href="tel:${escapeHtml(phone)}" style="background:#d97706;color:#fff;font-weight:700;font-size:11px;padding:4px 9px;border-radius:8px;text-decoration:none;">Call (Unverified)</a>`
            : '<span style="background:#f1f5f9;color:#64748b;font-size:10px;font-weight:600;padding:4px 8px;border-radius:8px;">Phone unavailable</span>';

      const popupHtml = `
        <div style="min-width:225px;padding:4px 2px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:4px;">
            ${badgeHtml}
            ${typeof h.distance_km === 'number'
          ? `<span style="font-size:10px;font-weight:700;color:#0f766e;">${h.distance_km} km away</span>`
          : ''
        }
          </div>
          <div style="font-weight:700;color:#0B1F3A;font-size:13px;line-height:1.3;">${escapeHtml(h.name)}</div>
          <div style="color:#475569;font-size:11px;margin-top:4px;">${escapeHtml(
          h.address || 'Address unavailable in map listing'
        )}</div>
          <div style="margin-top:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
            ${phoneHtml}
            <a href="${directionsUrl}" target="_blank" rel="noreferrer" style="background:#0B1F3A;color:#fff;font-weight:600;font-size:11px;padding:4px 9px;border-radius:8px;text-decoration:none;">
              Directions ↗
            </a>
          </div>
        </div>
      `;

      const marker = L.marker([h.latitude, h.longitude], {
        icon: createFacilityMarkerIcon(h, isSelected),
      })
        .addTo(map)
        .bindPopup(popupHtml);

      marker.on('click', () => {
        onSelectHospital?.(h);
      });

      markersRef.current[h.id] = marker;
    });

    if (selectedHospital && markersRef.current[selectedHospital.id]) {
      map.flyTo([selectedHospital.latitude, selectedHospital.longitude], 13, {
        duration: 0.85,
      });
      markersRef.current[selectedHospital.id].openPopup();
    } else if (userLocation) {
      const points = [[userLocation.lat, userLocation.lon], ...hospitals.map((h) => [h.latitude, h.longitude])];
      if (points.length > 1) {
        map.fitBounds(L.latLngBounds(points), { padding: [45, 45], maxZoom: 13 });
      } else {
        map.flyTo([userLocation.lat, userLocation.lon], 13, { duration: 0.8 });
      }
    } else if (hospitals.length > 0) {
      const bounds = L.latLngBounds(hospitals.map((h) => [h.latitude, h.longitude]));
      map.fitBounds(bounds, { padding: [40, 40], maxZoom: 12 });
    }
  }, [hospitals, selectedHospital, onSelectHospital, userLocation]);

  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-200 shadow-xs bg-slate-100">
      <div ref={containerRef} className="w-full h-[380px] sm:h-[470px]" />

      {/* Clean Map Legend */}
      <div className="absolute bottom-3 left-3 z-[400] rounded-xl bg-white/95 backdrop-blur-xs border border-slate-200 px-3 py-2 text-[11px] font-semibold text-navy-900 shadow-sm flex flex-wrap items-center gap-3 pointer-events-none">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-rose-600 inline-block" /> Emergency (+)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-teal-600 inline-block" /> Hospital (H)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-3 w-3 rounded-full bg-navy-800 inline-block" /> Clinic (C)
        </span>
        {userLocation && (
          <span className="inline-flex items-center gap-1.5 text-blue-700">
            <span className="h-3 w-3 rounded-full bg-blue-600 inline-block" /> You
          </span>
        )}
      </div>
    </div>
  );
}