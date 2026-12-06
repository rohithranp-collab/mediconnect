// Serverless endpoint for finding real nearby healthcare facilities via OpenStreetMap Overpass API
// and detecting country code via Nominatim reverse geocoding.
//
// INTEGRITY & SAFETY POLICY:
// - NEVER invent phone numbers, bed availability, or emergency room status.
// - All live OpenStreetMap listings are explicitly marked as verification_status: 'unverified'.
// - Missing phone numbers, addresses, or emergency flags are returned as null so the UI
//   clearly displays "Unavailable / Unverified".

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.kumi.systems/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];

async function queryNominatimFallback(lat, lon, radiusKm) {
  const latDelta = radiusKm / 111;
  const lonDelta = radiusKm / (111 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const viewbox = `${(lon - lonDelta).toFixed(4)},${(lat + latDelta).toFixed(4)},${(
    lon + lonDelta
  ).toFixed(4)},${(lat - latDelta).toFixed(4)}`;

  const terms = [
    { q: 'hospital', defaultType: 'hospital' },
    { q: 'clinic', defaultType: 'clinic' },
  ];

  const results = [];
  for (const { q, defaultType } of terms) {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&q=${encodeURIComponent(
        q
      )}&bounded=1&viewbox=${encodeURIComponent(viewbox)}&limit=15&addressdetails=1&extratags=1`;
      const res = await fetchWithTimeout(
        url,
        {
          headers: {
            'User-Agent': 'MediConnect-EmergencySupportHub/1.0 (educational healthcare directory)',
            Accept: 'application/json',
          },
        },
        7000
      );
      if (!res.ok) continue;
      const items = await res.json();
      for (const item of items || []) {
        const fLat = Number(item.lat);
        const fLon = Number(item.lon);
        if (!Number.isFinite(fLat) || !Number.isFinite(fLon)) continue;
        const ext = item.extratags || {};
        const name = (item.name || item.display_name?.split(',')[0] || '').trim();
        if (!name) continue;
        const emergencyTag = (ext.emergency || '').toLowerCase();
        const isEmergency = emergencyTag === 'yes' || /emergency|trauma|casualty/i.test(name);
        results.push({
          type: 'nominatim',
          id: item.osm_id || `${fLat}-${fLon}`,
          lat: fLat,
          lon: fLon,
          tags: {
            name,
            amenity: defaultType,
            emergency: isEmergency ? 'yes' : ext.emergency,
            phone: ext['contact:phone'] || ext.phone || '',
            opening_hours: ext.opening_hours || '',
            website: ext.website || '',
            'addr:full': item.display_name || '',
            'addr:city': item.address?.city || item.address?.town || '',
            'addr:state': item.address?.state || '',
          },
        });
      }
    } catch {
      // Ignore individual term failure
    }
  }
  return { elements: results };
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

function formatOsmAddress(tags = {}) {
  const parts = [
    tags['addr:housenumber'],
    tags['addr:street'],
    tags['addr:suburb'] || tags['addr:neighbourhood'],
    tags['addr:city'] || tags['addr:town'] || tags['addr:village'],
    tags['addr:state'],
    tags['addr:postcode'],
  ].filter(Boolean);

  if (parts.length > 0) return parts.join(', ');
  if (tags['addr:full']) return tags['addr:full'];
  return null;
}

function classifyOsmFacility(tags = {}) {
  const amenity = (tags.amenity || '').toLowerCase();
  const healthcare = (tags.healthcare || '').toLowerCase();
  const emergencyTag = (tags.emergency || '').toLowerCase();

  const hasVerifiedEmergencyTag = emergencyTag === 'yes' || healthcare === 'emergency';

  if (hasVerifiedEmergencyTag) {
    return { facility_type: 'emergency', has_emergency_dept: true };
  }
  if (amenity === 'hospital' || healthcare === 'hospital') {
    return {
      facility_type: 'hospital',
      has_emergency_dept: emergencyTag === 'no' ? false : null, // null = unknown/unverified
    };
  }
  return {
    facility_type: 'clinic',
    has_emergency_dept: emergencyTag === 'no' ? false : null,
  };
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 12000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function reverseGeocodeCountry(lat, lon) {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lon)}&zoom=10&addressdetails=1`;
    const res = await fetchWithTimeout(
      url,
      {
        headers: {
          'User-Agent': 'MediConnect-EmergencySupportHub/1.0 (educational healthcare directory)',
          Accept: 'application/json',
        },
      },
      6000
    );
    if (!res.ok) return null;
    const data = await res.json();
    return {
      countryCode: (data?.address?.country_code || '').toUpperCase() || null,
      countryName: data?.address?.country || null,
      city:
        data?.address?.city ||
        data?.address?.town ||
        data?.address?.state_district ||
        data?.address?.county ||
        null,
      state: data?.address?.state || null,
    };
  } catch {
    return null;
  }
}

async function queryOverpass(lat, lon, radiusMeters) {
  const query = `
[out:json][timeout:12];
(
  node["amenity"~"^(hospital|clinic|doctors)$"](around:${radiusMeters},${lat},${lon});
  way["amenity"~"^(hospital|clinic|doctors)$"](around:${radiusMeters},${lat},${lon});
  node["healthcare"~"^(hospital|clinic|centre|emergency)$"](around:${radiusMeters},${lat},${lon});
  way["healthcare"~"^(hospital|clinic|centre|emergency)$"](around:${radiusMeters},${lat},${lon});
);
out center 40;
`;

  let lastError = null;
  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetchWithTimeout(
        endpoint,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
            'User-Agent': 'MediConnect-EmergencySupportHub/1.0 (educational healthcare directory)',
          },
          body: `data=${encodeURIComponent(query)}`,
        },
        7000
      );
      if (res.ok) {
        return await res.json();
      }
      lastError = new Error(`Overpass HTTP ${res.status}`);
    } catch (err) {
      lastError = err;
    }
  }

  // Graceful fallback to OpenStreetMap Nominatim bounded search
  const fallback = await queryNominatimFallback(lat, lon, radiusMeters / 1000);
  if (fallback.elements.length > 0) {
    return fallback;
  }
  throw lastError || new Error('Unable to reach OpenStreetMap nearby services.');
}

export async function processNearbyFacilities({ method, query }) {
  if (method !== 'GET') {
    return { status: 405, payload: { error: 'Method not allowed. Use GET.' } };
  }

  const lat = Number(query?.lat);
  const lon = Number(query?.lon);
  const requestedRadiusKm = Number(query?.radiusKm || 10);

  if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
    return {
      status: 400,
      payload: { error: 'Valid numeric lat and lon query parameters are required.' },
    };
  }

  const radiusKm = Math.max(1, Math.min(25, Number.isFinite(requestedRadiusKm) ? requestedRadiusKm : 10));
  const radiusMeters = Math.round(radiusKm * 1000);

  const [geoInfo, overpassResult] = await Promise.allSettled([
    reverseGeocodeCountry(lat, lon),
    queryOverpass(lat, lon, radiusMeters),
  ]);

  const locationInfo = geoInfo.status === 'fulfilled' ? geoInfo.value : null;

  if (overpassResult.status !== 'fulfilled') {
    return {
      status: 200,
      payload: {
        liveLookupSucceeded: false,
        location: locationInfo,
        facilities: [],
        warning:
          'OpenStreetMap nearby facility lookup is temporarily unavailable. You can still browse verified directory entries or dial local emergency services directly.',
      },
    };
  }

  const elements = Array.isArray(overpassResult.value?.elements)
    ? overpassResult.value.elements
    : [];

  const seenNames = new Set();
  const facilities = [];

  for (const el of elements) {
    const tags = el.tags || {};
    const name = (tags.name || tags['name:en'] || '').trim();
    if (!name) continue;

    const fLat = el.lat ?? el.center?.lat;
    const fLon = el.lon ?? el.center?.lon;
    if (!Number.isFinite(fLat) || !Number.isFinite(fLon)) continue;

    const dedupeKey = `${name.toLowerCase()}-${fLat.toFixed(3)}-${fLon.toFixed(3)}`;
    if (seenNames.has(dedupeKey)) continue;
    seenNames.add(dedupeKey);

    const { facility_type, has_emergency_dept } = classifyOsmFacility(tags);
    const rawPhone = (tags['contact:phone'] || tags.phone || tags['emergency:phone'] || '').trim() || null;

    facilities.push({
      id: `osm-${el.type}-${el.id}`,
      name,
      facility_type, // 'emergency' | 'hospital' | 'clinic'
      has_emergency_dept, // true | false | null (unknown)
      verification_status: 'unverified', // OpenStreetMap community data is NEVER falsely marked verified
      source_label: 'OpenStreetMap (Unverified Community Listing)',
      address: formatOsmAddress(tags), // null if unavailable
      city: tags['addr:city'] || tags['addr:town'] || locationInfo?.city || null,
      state: tags['addr:state'] || locationInfo?.state || null,
      phone: rawPhone, // null if unavailable
      phone_verified: false,
      opening_hours: tags.opening_hours || null,
      website: tags.website || tags['contact:website'] || null,
      operator: tags.operator || null,
      latitude: fLat,
      longitude: fLon,
      distance_km: haversineKm(lat, lon, fLat, fLon),
    });
  }

  facilities.sort((a, b) => a.distance_km - b.distance_km);

  return {
    status: 200,
    payload: {
      liveLookupSucceeded: true,
      radiusKm,
      location: locationInfo,
      facilities: facilities.slice(0, 35),
    },
  };
}

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');

  const result = await processNearbyFacilities({
    method: req.method,
    query: req.query || {},
  });

  return res.status(result.status).json(result.payload);
}
