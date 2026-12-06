import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BriefcaseMedical,
  Building2,
  CalendarCheck,
  CalendarClock,
  MapPin,
  Search,
  ShieldCheck,
  Stethoscope,
  Video,
} from 'lucide-react';
import AppLayout from '../components/layout/AppLayout';
import PublicNavbar from '../components/layout/PublicNavbar';
import Footer from '../components/layout/Footer';
import VerificationBadge from '../components/common/VerificationBadge';
import EmptyState from '../components/common/EmptyState';
import { CardSkeleton } from '../components/common/SkeletonLoader';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';

export default function DoctorsPage() {
  const { user } = useAuth();
  const { doctors, getDoctorSlotsWithStatus, dataLoading } = useData();

  const [query, setQuery] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('All Specialties');
  const [cityFilter, setCityFilter] = useState('All Locations');
  const [availabilityFilter, setAvailabilityFilter] = useState('all'); // 'all' | 'available' | 'verified'

  const specialties = useMemo(() => {
    const unique = Array.from(new Set(doctors.map((d) => d.specialization).filter(Boolean)));
    return ['All Specialties', ...unique];
  }, [doctors]);

  const cities = useMemo(() => {
    const unique = Array.from(new Set(doctors.map((d) => d.city).filter(Boolean)));
    return ['All Locations', ...unique];
  }, [doctors]);

  const enrichedDoctors = useMemo(() => {
    return doctors.map((doc) => {
      const slots = getDoctorSlotsWithStatus(doc.id);
      const openSlots = slots.filter((s) => !s.isBooked);
      return {
        ...doc,
        openSlots,
        totalSlots: slots.length,
      };
    });
  }, [doctors, getDoctorSlotsWithStatus]);

  const filteredDoctors = useMemo(() => {
    const q = query.trim().toLowerCase();
    return enrichedDoctors.filter((doc) => {
      const specOk =
        specialtyFilter === 'All Specialties' || doc.specialization === specialtyFilter;
      const cityOk = cityFilter === 'All Locations' || doc.city === cityFilter;
      const availOk =
        availabilityFilter === 'all' ||
        (availabilityFilter === 'available' && doc.openSlots.length > 0) ||
        (availabilityFilter === 'verified' && doc.verification_status === 'verified');
      const queryOk =
        !q ||
        doc.full_name.toLowerCase().includes(q) ||
        doc.specialization.toLowerCase().includes(q) ||
        (doc.hospital && doc.hospital.toLowerCase().includes(q)) ||
        (doc.city && doc.city.toLowerCase().includes(q));

      return specOk && cityOk && availOk && queryOk;
    });
  }, [enrichedDoctors, query, specialtyFilter, cityFilter, availabilityFilter]);

  const content = (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-teal-700">
            <Stethoscope className="h-4 w-4" />
            Doctor Connectivity &amp; Booking
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-navy-900 mt-1">
            Find Doctors &amp; Request Appointments
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Search verified clinicians by name, specialization, location, and published slot availability.
          </p>
        </div>

        <Link
          to="/appointments"
          className="inline-flex items-center gap-2 rounded-xl bg-navy-900 hover:bg-navy-800 text-white font-bold px-4 py-2.5 text-xs shadow-xs self-start transition-colors"
        >
          <CalendarCheck className="h-4 w-4 text-teal-400" />
          My Appointments &amp; Schedule
        </Link>
      </div>

      {/* Search & Filters Card */}
      <div className="rounded-2xl bg-white border border-slate-200/90 shadow-xs p-4 sm:p-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="doctor-search-input"
              type="search"
              aria-label="Search doctors by name, specialty, or hospital"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search doctor name, specialty, or hospital..."
              className="w-full rounded-xl bg-slate-50 border border-slate-200 focus:bg-white focus:border-teal-500 pl-10 pr-4 py-2.5 text-sm focus:outline-none"
            />
          </div>

          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            aria-label="Filter by specialization"
            className="md:col-span-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none"
          >
            {specialties.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="Filter by location"
            className="md:col-span-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none"
          >
            {cities.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={availabilityFilter}
            onChange={(e) => setAvailabilityFilter(e.target.value)}
            aria-label="Filter by availability"
            className="md:col-span-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-teal-500 focus:outline-none"
          >
            <option value="all">All Availability</option>
            <option value="available">Has Open Slots</option>
            <option value="verified">Verified Only</option>
          </select>
        </div>

        <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2 text-[11px] text-slate-600 flex items-start gap-2">
          <ShieldCheck className="h-4 w-4 text-teal-600 shrink-0 mt-0.5" />
          <span>
            <strong>Credential &amp; Slot Honesty:</strong> MediConnect displays only verified credentials and published appointment slots. Doctors who have not yet published slots or completed review are clearly marked.
          </span>
        </div>
      </div>

      {/* Doctor Cards Grid */}
      {dataLoading ? (
        <CardSkeleton count={6} />
      ) : filteredDoctors.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredDoctors.map((doc) => {
            const nextSlot = doc.openSlots[0];
            return (
              <article
                key={doc.id}
                className="rounded-2xl bg-white border border-slate-200/90 shadow-xs hover:shadow-md hover:border-teal-300 p-5 flex flex-col justify-between gap-4 transition-all"
              >
                <div className="space-y-3.5">
                  {/* Top Row */}
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`h-13 w-13 rounded-2xl ${
                        doc.avatar_color || 'bg-teal-600'
                      } text-white font-extrabold text-sm flex items-center justify-center shrink-0`}
                    >
                      {doc.avatar_initials || doc.full_name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h2 className="text-base font-extrabold text-navy-900 truncate">
                          {doc.full_name}
                        </h2>
                      </div>
                      <p className="text-xs font-bold text-teal-700">{doc.specialization}</p>
                      <VerificationBadge status={doc.verification_status} />
                    </div>
                  </div>

                  {/* Details */}
                  <div className="space-y-1.5 text-xs text-slate-600">
                    <p className="font-medium text-slate-700">{doc.qualifications}</p>
                    <p className="flex items-center gap-1.5">
                      <BriefcaseMedical className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                      {doc.experience_verified && typeof doc.experience_years === 'number' ? (
                        <span>{doc.experience_years} years clinical experience (Verified)</span>
                      ) : (
                        <span className="italic text-slate-400">Experience not yet verified</span>
                      )}
                    </p>
                    <p className="flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                      <span className="truncate">{doc.hospital}</span>
                    </p>
                    <p className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-teal-600 shrink-0" />
                      <span>{doc.city}</span>
                    </p>
                  </div>

                  {/* Verified Consultation Modes */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {doc.consultation_verified && doc.consultation_details?.modes?.length > 0 ? (
                      doc.consultation_details.modes.map((m) => (
                        <span
                          key={m}
                          className="inline-flex items-center gap-1 rounded-full bg-slate-100 text-navy-900 px-2.5 py-0.5 text-[11px] font-semibold"
                        >
                          {m === 'Teleconsultation' && <Video className="h-3 w-3 text-teal-600" />}
                          {m}
                        </span>
                      ))
                    ) : (
                      <span className="text-[11px] italic text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2.5 py-0.5">
                        Consultation details unverified
                      </span>
                    )}
                  </div>
                </div>

                {/* Slot Summary & CTA */}
                <div className="pt-3.5 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
                      <CalendarClock className="h-4 w-4 text-teal-600" />
                      {nextSlot ? (
                        <span>
                          Next: <strong className="text-navy-900">{nextSlot.date}</strong> • {nextSlot.time}
                        </span>
                      ) : (
                        <span className="italic text-slate-400">No published slots available</span>
                      )}
                    </span>
                    {doc.openSlots.length > 0 && (
                      <span className="rounded-full bg-teal-50 text-teal-800 border border-teal-200 px-2 py-0.5 text-[10px] font-bold">
                        {doc.openSlots.length} open
                      </span>
                    )}
                  </div>

                  <Link
                    to={`/doctors/${doc.id}`}
                    className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold py-2.5 text-xs transition-colors"
                  >
                    View Profile &amp; Book
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Stethoscope}
          title="No doctors matched your filters"
          description="Try clearing your search keyword or switching location and availability filters to explore all clinicians."
          actionLabel="Reset Filters"
          onAction={() => {
            setQuery('');
            setSpecialtyFilter('All Specialties');
            setCityFilter('All Locations');
            setAvailabilityFilter('all');
          }}
        />
      )}
    </div>
  );

  if (user) {
    return <AppLayout>{content}</AppLayout>;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <PublicNavbar />
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {content}
      </main>
      <Footer />
    </div>
  );
}
