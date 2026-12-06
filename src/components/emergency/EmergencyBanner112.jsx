import { AlertTriangle, Ambulance, Globe, PhoneCall } from 'lucide-react';
import {
  EMERGENCY_NUMBERS_BY_COUNTRY,
  getEmergencyContactsForCountry,
} from '../../data/emergencyNumbers';

export default function EmergencyBanner112({
  countryCode = 'IN',
  detectedLocationLabel = '',
  onCountryChange,
}) {
  const emergencyInfo = getEmergencyContactsForCountry(countryCode);
  const countryOptions = Object.values(EMERGENCY_NUMBERS_BY_COUNTRY);

  return (
    <section className="rounded-3xl bg-gradient-to-r from-rose-700 via-rose-600 to-red-700 text-white p-6 sm:p-7 shadow-lg border border-rose-500/40 space-y-5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-bold tracking-wide">
              <Ambulance className="h-3.5 w-3.5" />
              EMERGENCY SUPPORT HUB • {emergencyInfo.countryName.toUpperCase()}
            </span>
            {detectedLocationLabel && (
              <span className="inline-flex items-center gap-1 rounded-full bg-black/20 border border-white/20 px-2.5 py-1 text-[11px] font-semibold text-rose-50">
                Location: {detectedLocationLabel}
              </span>
            )}
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            Medical Emergency? Call{' '}
            <span className="underline decoration-white/60">{emergencyInfo.primaryNumber}</span>{' '}
            Directly
          </h1>
          <p className="text-sm text-rose-100 leading-relaxed">
            {emergencyInfo.primaryLabel}. Select your country/region if traveling, or use the interactive map below to locate nearby hospitals, clinics, and emergency facilities with turn-by-turn directions.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-stretch sm:items-center gap-3 shrink-0">
          <a
            href={`tel:${emergencyInfo.primaryNumber}`}
            className="inline-flex items-center justify-center gap-2.5 rounded-2xl bg-white text-rose-700 hover:bg-rose-50 font-extrabold px-6 py-4 text-lg shadow-md transition-colors"
          >
            <PhoneCall className="h-5 w-5" />
            Call {emergencyInfo.primaryNumber} Now
          </a>

          <div className="rounded-2xl bg-rose-950/40 border border-white/20 px-4 py-3 text-xs space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Globe className="h-3.5 w-3.5 text-rose-200 shrink-0" />
              <label htmlFor="emergency-country-select" className="font-bold text-white">
                Region:
              </label>
              <select
                id="emergency-country-select"
                value={EMERGENCY_NUMBERS_BY_COUNTRY[countryCode] ? countryCode : 'OTHER'}
                onChange={(e) => onCountryChange?.(e.target.value)}
                className="bg-rose-900/90 text-white border border-white/25 rounded-lg px-2 py-0.5 text-xs font-semibold focus:outline-none"
              >
                {countryOptions.map((c) => (
                  <option key={c.countryCode} value={c.countryCode}>
                    {c.countryName} ({c.primaryNumber})
                  </option>
                ))}
              </select>
            </div>
            {emergencyInfo.additionalNumbers?.length > 0 && (
              <div className="text-rose-100 space-y-0.5">
                {emergencyInfo.additionalNumbers.map((item) => (
                  <p key={item.number}>
                    Dial{' '}
                    <a href={`tel:${item.number}`} className="font-bold text-white underline">
                      {item.number}
                    </a>{' '}
                    — {item.label}
                  </p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Explicit Non-Dispatch Disclaimer */}
      <div className="rounded-2xl bg-rose-950/45 border border-white/20 px-4 py-3 flex items-start gap-2.5 text-xs text-rose-100">
        <AlertTriangle className="h-4 w-4 text-amber-300 shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          <strong className="text-white">Important Notice:</strong> MediConnect is an informational Emergency Support directory—
          <strong className="text-white">not an emergency dispatch service</strong>. MediConnect cannot dispatch ambulances, contact doctors, or guarantee live hospital bed availability. Always call your local emergency number directly in life-threatening situations.
        </p>
      </div>
    </section>
  );
}
