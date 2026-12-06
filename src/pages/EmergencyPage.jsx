import { useMemo, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  Building2,
  Clock,
  Crosshair,
  Droplets,
  ExternalLink,
  Hospital,
  Info,
  Loader2,
  MapPin,
  Navigation,
  PhoneCall,
  PhoneOff,
  Search,
  ShieldAlert,
  ShieldCheck,
  Stethoscope,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';
import EmergencyBanner112 from '../components/emergency/EmergencyBanner112';
import HospitalMap from '../components/emergency/HospitalMap';
import DonorRequestModal from '../components/emergency/DonorRequestModal';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';

const BLOOD_GROUPS = ['All', 'O-', 'O+', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'];

const FACILITY_FILTERS = [
  { id: 'all', label: 'All Facilities' },
  { id: 'emergency', label: 'Emergency Facilities' },
  { id: 'hospital', label: 'Hospitals' },
  { id: 'clinic', label: 'Clinics' },
];

const VERIFICATION_FILTERS = [
  { id: 'all', label: 'All Sources' },
  { id: 'verified', label: 'Verified Only' },
  { id: 'unverified', label: 'Unverified (Map Data)' },
];

function calcDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return Number((2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
}

function FacilityTypePill({ type }) {
  if (type === 'emergency') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 px-2 py-0.5 text-[10px] font-bold">
        Emergency Facility
      </span>
    );
  }
  if (type === 'clinic') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold">
        <Stethoscope className="h-3 w-3" />
        Clinic
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-teal-50 text-teal-800 border border-teal-200 px-2 py-0.5 text-[10px] font-bold">
      <Building2 className="h-3 w-3" />
      Hospital
    </span>
  );
}

function VerificationPill({ status }) {
  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold">
        <BadgeCheck className="h-3 w-3" />
        Verified Directory
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200 px-2 py-0.5 text-[10px] font-bold">
      <ShieldAlert className="h-3 w-3" />
      Unverified Listing
    </span>
  );
}

export default function EmergencyPage() {
  const { user } = useAuth();
  const { hospitals: directoryFacilities, bloodDonors, donorRequests } = useData();
  const { toast } = useToast();

  // Location & live nearby facility state
  const [countryCode, setCountryCode] = useState('IN');
  const [detectedLocationLabel, setDetectedLocationLabel] = useState('');
  const [userLocation, setUserLocation] = useState(null); // { lat, lon }
  const [locationState, setLocationState] = useState('idle'); // 'idle' | 'locating' | 'granted' | 'denied' | 'unavailable' | 'error'
  const [locationMessage, setLocationMessage] = useState('');
  const [radiusKm, setRadiusKm] = useState(10);
  const [nearbyOsmFacilities, setNearbyOsmFacilities] = useState([]);
  const [liveLookupWarning, setLiveLookupWarning] = useState('');

  // Search & filter state
  const [facilityQuery, setFacilityQuery] = useState('');
  const [facilityTypeFilter, setFacilityTypeFilter] = useState('all');
  const [verificationFilter, setVerificationFilter] = useState('all');
  const [selectedCity, setSelectedCity] = useState('All Cities');
  const [selectedFacility, setSelectedFacility] = useState(directoryFacilities[0] || null);

  // Blood donor filters
  const [bloodGroupFilter, setBloodGroupFilter] = useState('All');
  const [donorCityFilter, setDonorCityFilter] = useState('');
  const [activeDonorForModal, setActiveDonorForModal] = useState(null);

  async function fetchNearbyForCoords(lat, lon, radius = radiusKm) {
    setLiveLookupWarning('');
    try {
      const res = await fetch(
        `/api/nearby-facilities?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(
          lon
        )}&radiusKm=${encodeURIComponent(radius)}`
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Could not query nearby healthcare facilities.');
      }

      if (data.location?.countryCode) {
        setCountryCode(data.location.countryCode);
      }
      if (data.location?.city || data.location?.countryName) {
        setDetectedLocationLabel(
          [data.location.city, data.location.state, data.location.countryName]
            .filter(Boolean)
            .join(', ')
        );
      }

      if (Array.isArray(data.facilities) && data.facilities.length > 0) {
        setNearbyOsmFacilities(data.facilities);
        setSelectedFacility(data.facilities[0]);
        toast.success(
          'Nearby facilities loaded',
          `Found ${data.facilities.length} nearby healthcare listings within ${radius} km.`
        );
      } else {
        setNearbyOsmFacilities([]);
      }

      if (data.warning) {
        setLiveLookupWarning(data.warning);
      }
    } catch (err) {
      setLiveLookupWarning(
        err?.message ||
          'Live nearby map lookup is temporarily unavailable. Reference listings and local emergency numbers remain accessible.'
      );
    }
  }

  function handleFindNearbyLocation(nextRadius = radiusKm) {
    setLocationMessage('');
    setLiveLookupWarning('');

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationState('unavailable');
      setLocationMessage(
        'Location services are not available in this browser. You can select your region above and browse facilities manually by city.'
      );
      return;
    }

    setLocationState('locating');
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const lat = position.coords.latitude;
        const lon = position.coords.longitude;
        setUserLocation({ lat, lon });
        setLocationState('granted');
        setSelectedCity('All Cities');
        await fetchNearbyForCoords(lat, lon, nextRadius);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setLocationState('denied');
          setLocationMessage(
            'Location permission was denied. No problem—you can still select your country above for local emergency numbers and search facilities manually below, or enable location permission in your browser bar anytime.'
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setLocationState('unavailable');
          setLocationMessage(
            'Your device could not determine your current position. Browse facilities manually or select your region above.'
          );
        } else {
          setLocationState('error');
          setLocationMessage(
            'Location request timed out. Please try again or search facilities manually below.'
          );
        }
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 60000 }
    );
  }

  // Merge live nearby OSM listings (when GPS is granted) + curated reference directory
  const allFacilities = useMemo(() => {
    const curatedWithDistance = directoryFacilities.map((f) => ({
      ...f,
      phone: f.phone || f.emergency_phone || null,
      facility_type: f.facility_type || 'hospital',
      verification_status: f.verification_status || 'verified',
      phone_verified: f.phone_verified ?? Boolean(f.phone || f.emergency_phone),
      distance_km: userLocation
        ? calcDistanceKm(userLocation.lat, userLocation.lon, f.latitude, f.longitude)
        : undefined,
    }));

    const combined =
      nearbyOsmFacilities.length > 0
        ? [...nearbyOsmFacilities, ...curatedWithDistance]
        : curatedWithDistance;

    if (userLocation) {
      return [...combined].sort((a, b) => (a.distance_km ?? 99999) - (b.distance_km ?? 99999));
    }
    return combined;
  }, [directoryFacilities, nearbyOsmFacilities, userLocation]);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(allFacilities.map((f) => f.city).filter(Boolean)));
    return ['All Cities', ...unique];
  }, [allFacilities]);

  const filteredFacilities = useMemo(() => {
    const q = facilityQuery.trim().toLowerCase();
    return allFacilities.filter((f) => {
      const typeOk =
        facilityTypeFilter === 'all' ||
        (facilityTypeFilter === 'emergency'
          ? f.facility_type === 'emergency' || f.has_emergency_dept === true
          : f.facility_type === facilityTypeFilter);

      const verOk =
        verificationFilter === 'all' || f.verification_status === verificationFilter;

      const cityOk = selectedCity === 'All Cities' || f.city === selectedCity;

      const queryOk =
        !q ||
        f.name.toLowerCase().includes(q) ||
        (f.city && f.city.toLowerCase().includes(q)) ||
        (f.address && f.address.toLowerCase().includes(q)) ||
        f.specialties?.some((s) => s.toLowerCase().includes(q));

      return typeOk && verOk && cityOk && queryOk;
    });
  }, [allFacilities, facilityTypeFilter, verificationFilter, selectedCity, facilityQuery]);

  const filteredDonors = useMemo(() => {
    const q = donorCityFilter.trim().toLowerCase();
    return bloodDonors.filter((d) => {
      const groupOk = bloodGroupFilter === 'All' || d.blood_group === bloodGroupFilter;
      const cityOk = !q || d.city.toLowerCase().includes(q) || d.area.toLowerCase().includes(q);
      return groupOk && cityOk;
    });
  }, [bloodDonors, bloodGroupFilter, donorCityFilter]);

  function buildGoogleDirectionsUrl(facility) {
    const origin = userLocation ? `&origin=${userLocation.lat},${userLocation.lon}` : '';
    return `https://www.google.com/maps/dir/?api=1${origin}&destination=${facility.latitude},${facility.longitude}`;
  }

  function buildOsmDirectionsUrl(facility) {
    if (userLocation) {
      return `https://www.openstreetmap.org/directions?route=${userLocation.lat}%2C${userLocation.lon}%3B${facility.latitude}%2C${facility.longitude}`;
    }
    return `https://www.openstreetmap.org/directions?to=${facility.latitude}%2C${facility.longitude}`;
  }

  const pageBody = (
    <div className="space-y-8">
      {/* Location-Aware Emergency Contacts Banner + Non-Dispatch Disclaimer */}
      <EmergencyBanner112
        countryCode={countryCode}
        detectedLocationLabel={detectedLocationLabel}
        onCountryChange={(code) => setCountryCode(code)}
      />

      {/* Nearby Healthcare Facilities Finder Section */}
      <section className="space-y-5">
        <div className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-5">
          {/* Header & Location Services Controls */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900 flex items-center gap-2">
                <Hospital className="h-6 w-6 text-teal-600" />
                Nearby Hospitals, Clinics &amp; Emergency Facilities
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Use your current location to discover nearby facilities via OpenStreetMap, or filter curated reference hospitals below.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <select
                value={radiusKm}
                onChange={(e) => {
                  const next = Number(e.target.value);
                  setRadiusKm(next);
                  if (userLocation) {
                    fetchNearbyForCoords(userLocation.lat, userLocation.lon, next);
                  }
                }}
                aria-label="Search radius"
                className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs font-semibold text-navy-900 focus:border-teal-500 focus:outline-none"
              >
                <option value={5}>Within 5 km</option>
                <option value={10}>Within 10 km</option>
                <option value={25}>Within 25 km</option>
              </select>

              <button
                type="button"
                disabled={locationState === 'locating'}
                onClick={() => handleFindNearbyLocation(radiusKm)}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-60 text-white font-bold px-4 py-2.5 text-xs shadow-xs transition-colors"
              >
                {locationState === 'locating' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Finding Nearby...
                  </>
                ) : (
                  <>
                    <Crosshair className="h-4 w-4" />
                    {userLocation ? 'Refresh Nearby Location' : 'Find Nearby Using Location'}
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Graceful Location Permission / Lookup Status Banners */}
          {(locationState === 'denied' || locationState === 'unavailable' || locationState === 'error') && (
            <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-xs text-amber-900">
              <AlertCircle className="h-4.5 w-4.5 text-amber-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Location Access Unavailable — Manual Mode Active</p>
                <p className="leading-relaxed text-amber-800">{locationMessage}</p>
              </div>
            </div>
          )}

          {locationState === 'granted' && (
            <div className="rounded-2xl bg-teal-50 border border-teal-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs text-teal-900">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-teal-700 shrink-0" />
                <span>
                  Showing facilities sorted by distance from your location
                  {detectedLocationLabel ? ` (${detectedLocationLabel})` : ''} •{' '}
                  <strong>{nearbyOsmFacilities.length}</strong> nearby OpenStreetMap listings found within {radiusKm} km.
                </span>
              </div>
              <span className="text-[11px] font-semibold text-teal-800">
                OpenStreetMap listings are labeled Unverified until confirmed directly.
              </span>
            </div>
          )}

          {liveLookupWarning && (
            <div className="rounded-2xl bg-slate-100 border border-slate-200 p-3.5 flex items-start gap-2.5 text-xs text-slate-700">
              <Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
              <span>{liveLookupWarning}</span>
            </div>
          )}

          {/* Filter Controls: Facility Type + Verification + Search + City */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              {FACILITY_FILTERS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFacilityTypeFilter(tab.id)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold border transition-all ${
                    facilityTypeFilter === tab.id
                      ? tab.id === 'emergency'
                        ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                        : 'bg-navy-900 text-white border-navy-900 shadow-xs'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-teal-400'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-56">
                <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={facilityQuery}
                  onChange={(e) => setFacilityQuery(e.target.value)}
                  placeholder="Search name, area, city..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 focus:bg-white pl-9 pr-3 py-2 text-xs focus:border-teal-500 focus:outline-none"
                />
              </div>

              <select
                value={verificationFilter}
                onChange={(e) => setVerificationFilter(e.target.value)}
                aria-label="Filter by verification status"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-teal-500 focus:outline-none"
              >
                {VERIFICATION_FILTERS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>

              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                aria-label="Filter by city"
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-teal-500 focus:outline-none"
              >
                {cities.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Data Integrity Notice */}
          <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-[11px] text-slate-600 flex items-start gap-2">
            <ShieldCheck className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
            <span>
              <strong>Transparency Guarantee:</strong> MediConnect never invents live bed counts, emergency room wait times, or unconfirmed phone numbers. Missing details are explicitly shown as <em>Unavailable</em> or <em>Unverified</em>.
            </span>
          </div>
        </div>

        {/* Facility Cards List + Interactive Map */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Facility Cards */}
          <div className="lg:col-span-5 space-y-3 max-h-[580px] overflow-y-auto pr-1">
            {filteredFacilities.length > 0 ? (
              filteredFacilities.map((facility) => {
                const isSelected = selectedFacility?.id === facility.id;
                const phone = facility.phone || null;

                return (
                  <div
                    key={facility.id}
                    onClick={() => setSelectedFacility(facility)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === 'Enter' && setSelectedFacility(facility)}
                    className={`rounded-2xl p-4 border cursor-pointer transition-all space-y-3 ${
                      isSelected
                        ? 'bg-teal-50/60 border-teal-500 ring-2 ring-teal-500/20 shadow-sm'
                        : 'bg-white border-slate-200 hover:border-teal-300 shadow-2xs'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <FacilityTypePill type={facility.facility_type} />
                        <VerificationPill status={facility.verification_status} />
                      </div>
                      {typeof facility.distance_km === 'number' && (
                        <span className="text-[11px] font-extrabold text-teal-700">
                          {facility.distance_km} km
                        </span>
                      )}
                    </div>

                    <div>
                      <h3 className="text-sm font-bold text-navy-900 leading-snug">
                        {facility.name}
                      </h3>
                      <p className="text-xs text-slate-600 mt-1 flex items-start gap-1.5">
                        <MapPin className="h-3.5 w-3.5 text-teal-600 shrink-0 mt-0.5" />
                        <span>
                          {facility.address || (
                            <span className="italic text-slate-400">
                              Street address unavailable in map listing (use Directions for exact pin)
                            </span>
                          )}
                        </span>
                      </p>
                    </div>

                    {/* Honest Emergency & Availability Metadata */}
                    <div className="text-[11px] text-slate-500 space-y-1">
                      <p>
                        <strong>Emergency Service Status:</strong>{' '}
                        {facility.has_emergency_dept === true ? (
                          <span className="text-rose-700 font-semibold">
                            Emergency care listed (confirm active status directly)
                          </span>
                        ) : facility.has_emergency_dept === false ? (
                          <span>No emergency department listed</span>
                        ) : (
                          <span className="italic text-amber-700">
                            Unverified / unavailable — confirm directly
                          </span>
                        )}
                      </p>
                      <p>
                        <strong>Live Bed / ER Availability:</strong>{' '}
                        <span className="italic">Not available — contact facility directly</span>
                      </p>
                    </div>

                    {/* Actions: One-click Call ONLY where number exists (clearly marked verified vs unverified) + Directions */}
                    <div className="pt-2.5 border-t border-slate-200/70 flex flex-wrap items-center justify-between gap-2">
                      {phone && facility.phone_verified ? (
                        <a
                          href={`tel:${phone}`}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white px-3 py-1.5 text-xs font-bold transition-colors"
                        >
                          <PhoneCall className="h-3.5 w-3.5" />
                          Call {phone}
                        </a>
                      ) : phone ? (
                        <a
                          href={`tel:${phone}`}
                          onClick={(e) => e.stopPropagation()}
                          title="Number from OpenStreetMap community listing — verify before relying"
                          className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 px-3 py-1.5 text-xs font-bold transition-colors"
                        >
                          <PhoneCall className="h-3.5 w-3.5" />
                          {phone} (Unverified)
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 text-slate-500 px-3 py-1.5 text-xs font-semibold">
                          <PhoneOff className="h-3.5 w-3.5" />
                          Phone Unavailable
                        </span>
                      )}

                      <a
                        href={buildGoogleDirectionsUrl(facility)}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 rounded-lg bg-navy-900 hover:bg-navy-800 text-white px-3 py-1.5 text-xs font-semibold transition-colors"
                      >
                        <Navigation className="h-3.5 w-3.5" />
                        Directions
                        <ExternalLink className="h-3 w-3 opacity-75" />
                      </a>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="rounded-2xl bg-white border border-slate-200 p-8 text-center space-y-2">
                <p className="text-sm font-bold text-navy-900">No facilities matched your filters</p>
                <p className="text-xs text-slate-500">
                  Try widening your filter to All Facilities or All Sources, or expand the location search radius.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setFacilityTypeFilter('all');
                    setVerificationFilter('all');
                    setSelectedCity('All Cities');
                    setFacilityQuery('');
                  }}
                  className="mt-1 rounded-xl bg-teal-600 text-white px-4 py-2 text-xs font-semibold"
                >
                  Reset Filters
                </button>
              </div>
            )}
          </div>

          {/* Interactive Map + Selected Facility Full Details */}
          <div className="lg:col-span-7 space-y-4">
            <HospitalMap
              hospitals={filteredFacilities}
              selectedHospital={selectedFacility}
              onSelectHospital={setSelectedFacility}
              userLocation={userLocation}
            />

            {selectedFacility && (
              <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <FacilityTypePill type={selectedFacility.facility_type} />
                      <VerificationPill status={selectedFacility.verification_status} />
                    </div>
                    <h3 className="text-base sm:text-lg font-extrabold text-navy-900">
                      {selectedFacility.name}
                    </h3>
                    <p className="text-xs text-slate-600">
                      {selectedFacility.address || 'Exact street address unavailable — use GPS pin for directions.'}
                    </p>
                  </div>

                  {typeof selectedFacility.distance_km === 'number' && (
                    <span className="rounded-xl bg-teal-50 border border-teal-200 px-3 py-1.5 text-xs font-extrabold text-teal-800 shrink-0">
                      {selectedFacility.distance_km} km away
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 rounded-xl p-3.5 border border-slate-200/70">
                  <div>
                    <p className="font-bold text-navy-900">Contact Number</p>
                    <p className="text-slate-600 mt-0.5">
                      {selectedFacility.phone
                        ? `${selectedFacility.phone} (${
                            selectedFacility.phone_verified
                              ? 'Verified reference number'
                              : 'Unverified OpenStreetMap listing'
                          })`
                        : 'Unavailable — check local directory or dial emergency services'}
                    </p>
                  </div>
                  <div>
                    <p className="font-bold text-navy-900">Opening Hours &amp; Availability</p>
                    <p className="text-slate-600 mt-0.5">
                      {selectedFacility.opening_hours || 'Hours unavailable in listing'} • Live bed/ER status not available.
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <p className="font-bold text-navy-900">Data Source</p>
                    <p className="text-slate-600 mt-0.5">
                      {selectedFacility.source_label || 'Healthcare Directory'} • Coordinates:{' '}
                      {selectedFacility.latitude.toFixed(4)}, {selectedFacility.longitude.toFixed(4)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {selectedFacility.phone && selectedFacility.phone_verified && (
                    <a
                      href={`tel:${selectedFacility.phone}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold px-4 py-2.5 text-xs transition-colors"
                    >
                      <PhoneCall className="h-4 w-4" />
                      Call Verified Number ({selectedFacility.phone})
                    </a>
                  )}
                  <a
                    href={buildGoogleDirectionsUrl(selectedFacility)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold px-4 py-2.5 text-xs transition-colors"
                  >
                    <Navigation className="h-4 w-4" />
                    Google Maps Directions
                    <ExternalLink className="h-3.5 w-3.5 opacity-80" />
                  </a>
                  <a
                    href={buildOsmDirectionsUrl(selectedFacility)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 hover:border-navy-900 text-navy-900 font-bold px-4 py-2.5 text-xs transition-colors"
                  >
                    OpenStreetMap Directions
                    <ExternalLink className="h-3.5 w-3.5 opacity-75" />
                  </a>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Consent-Based Blood Donor Directory (Preserved Existing Feature) */}
      <section className="rounded-3xl bg-white border border-slate-200/90 shadow-xs p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-rose-700">
              <Droplets className="h-4 w-4" />
              Consent-Based Blood Donor Directory
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold text-navy-900">
              Find Compatible Blood Donors Privately
            </h2>
            <p className="text-sm text-slate-600 max-w-2xl">
              To protect donor safety and privacy, personal phone numbers are never publicly listed. Send a hospital request and the donor chooses whether to share contact details.
            </p>
          </div>

          <div className="relative sm:w-64">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={donorCityFilter}
              onChange={(e) => setDonorCityFilter(e.target.value)}
              placeholder="Filter donor city or area..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 py-2 text-sm focus:bg-white focus:border-teal-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {BLOOD_GROUPS.map((bg) => (
            <button
              key={bg}
              type="button"
              onClick={() => setBloodGroupFilter(bg)}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold border transition-all ${
                bloodGroupFilter === bg
                  ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-rose-300 hover:text-rose-700'
              }`}
            >
              {bg === 'All' ? 'All Blood Groups' : bg}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDonors.map((donor) => (
            <div
              key={donor.id}
              className="rounded-2xl border border-slate-200 bg-slate-50/50 hover:bg-white hover:shadow-md p-4 transition-all flex flex-col justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <span className="h-12 w-12 rounded-2xl bg-rose-600 text-white font-extrabold text-base flex items-center justify-center shadow-xs shrink-0">
                  {donor.blood_group}
                </span>
                <div>
                  <div className="flex items-center gap-1">
                    <h3 className="text-sm font-bold text-navy-900">{donor.display_alias}</h3>
                    {donor.verified_donor && (
                      <BadgeCheck className="h-4 w-4 text-teal-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {donor.city} • {donor.area}
                  </p>
                </div>
              </div>

              <div className="space-y-1 text-xs text-slate-500">
                <p className="flex items-center gap-1.5">
                  <Clock className="h-3.5 w-3.5 text-teal-600" />
                  Last donated {donor.last_donated_months_ago} months ago
                </p>
                <p className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-teal-600" />
                  Consent required before contact reveal
                </p>
              </div>

              <button
                type="button"
                onClick={() => setActiveDonorForModal(donor)}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-semibold py-2.5 text-xs transition-colors"
              >
                <Droplets className="h-3.5 w-3.5 text-rose-400" />
                Request Contact (Consent-Based)
              </button>
            </div>
          ))}
        </div>

        {donorRequests.length > 0 && (
          <div className="pt-4 border-t border-slate-200 space-y-3">
            <h3 className="text-sm font-bold text-navy-900">Your Recent Donor Consent Requests</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {donorRequests.slice(0, 4).map((req) => (
                <div
                  key={req.id}
                  className="rounded-xl bg-amber-50/70 border border-amber-200 p-3.5 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-navy-900">
                      {req.blood_group} • {req.donor_alias} ({req.city})
                    </p>
                    <p className="text-slate-600 mt-0.5">
                      Hospital: {req.hospital_name} • Urgency: <strong>{req.urgency}</strong>
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-100 text-amber-800 border border-amber-300 px-2.5 py-0.5 font-bold">
                    Pending Consent
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <DonorRequestModal
        donor={activeDonorForModal}
        onClose={() => setActiveDonorForModal(null)}
      />
    </div>
  );

  if (user) {
    return <AppLayout>{pageBody}</AppLayout>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {pageBody}
      </main>
      <Footer />
    </div>
  );
}
