-- ============================================================================
-- MediConnect — Complete PostgreSQL Schema, Relationships, Triggers & RLS
-- Covers all core models:
--   1. Users (profiles)
--   2. Doctors (doctor_profiles)
--   3. Doctor Verification (doctor_verifications)
--   4. Hospitals (hospitals)
--   5. Emergency Facility Information (emergency_facilities, emergency_regional_contacts)
--   6. Appointments (doctor_availability_slots, appointments)
--   7. Chat Conversations (chat_conversations, chat_messages)
--   8. Admin Activity Logs (admin_activity_logs)
--   + Community (posts, post_likes, post_comments, follows), Resources, Blood Donors
-- ============================================================================

create extension if not exists "pgcrypto";

-- Helper: check if the current authenticated user is an admin
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- ----------------------------------------------------------------------------
-- 1. USERS (profiles extending auth.users)
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) >= 2),
  email text not null unique,
  role text not null check (role in ('doctor', 'nurse', 'student', 'hospital', 'admin')),
  specialization text default '',
  qualifications text default '',
  institution text default '',
  city text default '',
  license_number text default '',
  bio text default '',
  avatar_url text default '',
  verification_status text not null default 'pending'
    check (verification_status in ('pending', 'under_review', 'verified', 'rejected')),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_profiles_role on public.profiles (role);
create index if not exists idx_profiles_city on public.profiles (city);
create index if not exists idx_profiles_verification on public.profiles (verification_status);

-- SECURITY: Prevent users from self-assigning 'verified' status or self-escalating 'role' (e.g. to 'admin').
create or replace function public.protect_profile_verification()
returns trigger
language plpgsql
security definer
as $$
begin
  if current_setting('request.jwt.claim.role', true) is distinct from 'service_role'
     and not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Account role cannot be self-modified. Contact an administrator.';
    end if;
    if new.verification_status is distinct from old.verification_status then
      -- End users may only transition from 'pending' -> 'under_review' when submitting credentials
      if not (old.verification_status = 'pending' and new.verification_status = 'under_review') then
        raise exception 'Verification status can only be approved by MediConnect clinical reviewers.';
      end if;
    end if;
    if new.verified_at is distinct from old.verified_at then
      raise exception 'verified_at cannot be modified by end users.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_protect_profile_verification on public.profiles;
create trigger trg_protect_profile_verification
before update on public.profiles
for each row
execute function public.protect_profile_verification();

-- Automatically create profile row on signup (NEVER allows self-signup as 'admin'; always starts 'pending')
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  requested_role text;
begin
  requested_role := coalesce(new.raw_user_meta_data->>'role', 'student');
  if requested_role not in ('doctor', 'nurse', 'student', 'hospital') then
    requested_role := 'student';
  end if;

  insert into public.profiles (
    id, full_name, email, role, specialization, qualifications, institution, city, verification_status
  )
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(new.email, '@', 1)),
    new.email,
    requested_role,
    coalesce(new.raw_user_meta_data->>'specialization', ''),
    coalesce(new.raw_user_meta_data->>'qualifications', ''),
    coalesce(new.raw_user_meta_data->>'institution', ''),
    coalesce(new.raw_user_meta_data->>'city', ''),
    'pending'
  );

  if requested_role = 'doctor' then
    insert into public.doctor_profiles (
      profile_id, hospital_name, specialization, qualifications, experience_verified, consultation_verified
    )
    values (
      new.id,
      coalesce(new.raw_user_meta_data->>'institution', ''),
      coalesce(nullif(new.raw_user_meta_data->>'specialization', ''), 'General Medicine'),
      coalesce(new.raw_user_meta_data->>'qualifications', ''),
      false,
      false
    )
    on conflict (profile_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row
execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- 2. HOSPITALS
-- ----------------------------------------------------------------------------
create table if not exists public.hospitals (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  facility_type text not null default 'hospital'
    check (facility_type in ('hospital', 'clinic', 'emergency')),
  city text not null,
  state text not null default '',
  country_code text not null default 'IN',
  address text,
  phone text,
  phone_verified boolean not null default false,
  has_emergency_dept boolean, -- NULL = unverified/unknown (never invented)
  opening_hours text,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  specialties text[] not null default '{}',
  verification_status text not null default 'unverified'
    check (verification_status in ('verified', 'unverified')),
  source_label text not null default 'Reference Directory',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_hospitals_city on public.hospitals (city);
create index if not exists idx_hospitals_type on public.hospitals (facility_type);
create index if not exists idx_hospitals_verification on public.hospitals (verification_status);

-- ----------------------------------------------------------------------------
-- 3. DOCTORS (doctor_profiles — 1:1 relational extension of profiles)
-- ----------------------------------------------------------------------------
create table if not exists public.doctor_profiles (
  profile_id uuid primary key references public.profiles (id) on delete cascade,
  hospital_id uuid references public.hospitals (id) on delete set null,
  hospital_name text not null default '',
  specialization text not null default 'General Medicine',
  qualifications text not null default '',
  experience_years int check (experience_years is null or (experience_years >= 0 and experience_years <= 75)),
  experience_verified boolean not null default false,
  consultation_verified boolean not null default false,
  consultation_modes text[] not null default '{}',
  clinic_wing text default '',
  consultation_duration_minutes int check (consultation_duration_minutes is null or consultation_duration_minutes between 5 and 120),
  languages text[] not null default '{}',
  consultation_notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_doctor_profiles_spec on public.doctor_profiles (specialization);
create index if not exists idx_doctor_profiles_hospital on public.doctor_profiles (hospital_id);

-- Prevent doctors from self-verifying experience_verified or consultation_verified
create or replace function public.protect_doctor_profile_flags()
returns trigger
language plpgsql
security definer
as $$
begin
  if current_setting('request.jwt.claim.role', true) is distinct from 'service_role'
     and not public.is_admin() then
    if new.experience_verified is distinct from old.experience_verified
       or new.consultation_verified is distinct from old.consultation_verified then
      raise exception 'Only clinical administrators can mark doctor credentials or consultation details as verified.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_protect_doctor_profile_flags on public.doctor_profiles;
create trigger trg_protect_doctor_profile_flags
before update on public.doctor_profiles
for each row
execute function public.protect_doctor_profile_flags();

-- ----------------------------------------------------------------------------
-- 4. DOCTOR VERIFICATION WORKFLOW (doctor_verifications)
-- ----------------------------------------------------------------------------
create table if not exists public.doctor_verifications (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.profiles (id) on delete cascade,
  license_number text not null check (char_length(trim(license_number)) >= 3),
  issuing_council text not null default 'NMC / State Medical Council',
  institution_name text not null check (char_length(trim(institution_name)) >= 2),
  document_storage_path text,
  status text not null default 'under_review'
    check (status in ('pending', 'under_review', 'approved', 'rejected')),
  reviewed_by uuid references public.profiles (id) on delete set null,
  review_notes text default '',
  submitted_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create index if not exists idx_doc_verif_doctor on public.doctor_verifications (doctor_id);
create index if not exists idx_doc_verif_status on public.doctor_verifications (status);

-- ----------------------------------------------------------------------------
-- 5. EMERGENCY FACILITY INFORMATION & REGIONAL CONTACTS
-- ----------------------------------------------------------------------------
create table if not exists public.emergency_facilities (
  id uuid primary key default gen_random_uuid(),
  hospital_id uuid references public.hospitals (id) on delete set null,
  name text not null,
  facility_type text not null check (facility_type in ('emergency', 'hospital', 'clinic')),
  address text,
  city text,
  state text,
  country_code text not null default 'IN',
  phone text,
  phone_verified boolean not null default false,
  has_emergency_dept boolean, -- NULL = unverified/unknown
  opening_hours text,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  verification_status text not null default 'unverified'
    check (verification_status in ('verified', 'unverified')),
  source_label text not null default 'OpenStreetMap Community Data',
  last_verified_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists idx_emergency_fac_country_city on public.emergency_facilities (country_code, city);
create index if not exists idx_emergency_fac_type on public.emergency_facilities (facility_type);

create table if not exists public.emergency_regional_contacts (
  country_code text primary key,
  country_name text not null,
  primary_number text not null,
  primary_label text not null,
  additional_numbers jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 6. APPOINTMENTS & DOCTOR AVAILABILITY SLOTS
-- ----------------------------------------------------------------------------
create table if not exists public.doctor_availability_slots (
  id uuid primary key default gen_random_uuid(),
  doctor_id uuid not null references public.profiles (id) on delete cascade,
  slot_date date not null,
  slot_time text not null,
  consultation_mode text not null default 'In-Person'
    check (consultation_mode in ('In-Person', 'Teleconsultation')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (doctor_id, slot_date, slot_time)
);

create index if not exists idx_slots_doctor_date on public.doctor_availability_slots (doctor_id, slot_date);

create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  confirmation_code text not null unique,
  doctor_id uuid not null references public.profiles (id) on delete cascade,
  requester_id uuid not null references public.profiles (id) on delete cascade,
  requester_name text not null,
  slot_date date not null,
  slot_time text not null,
  consultation_mode text not null default 'In-Person'
    check (consultation_mode in ('In-Person', 'Teleconsultation')),
  visit_reason text not null check (char_length(trim(visit_reason)) between 5 and 500),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'cancelled', 'completed')),
  doctor_notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (doctor_id <> requester_id)
);

create index if not exists idx_appointments_doctor on public.appointments (doctor_id, status);
create index if not exists idx_appointments_requester on public.appointments (requester_id, status);

-- HARD DOUBLE-BOOKING PREVENTION: only one Pending/Confirmed booking per doctor slot
create unique index if not exists uniq_active_doctor_slot
  on public.appointments (doctor_id, slot_date, slot_time)
  where status in ('pending', 'confirmed');

create or replace function public.enforce_appointment_permissions()
returns trigger
language plpgsql
security definer
as $$
declare
  actor_id uuid := auth.uid();
  actor_role text;
begin
  if current_setting('request.jwt.claim.role', true) = 'service_role' then
    new.updated_at := now();
    return new;
  end if;

  select role into actor_role from public.profiles where id = actor_id;

  if actor_id = old.doctor_id and actor_role = 'doctor' then
    if old.status in ('cancelled', 'completed') then
      raise exception 'Cannot modify an already closed appointment.';
    end if;
    if new.status = 'completed' and old.status <> 'confirmed' then
      raise exception 'Appointment must be confirmed before marking completed.';
    end if;
    new.updated_at := now();
    return new;
  elsif actor_id = old.requester_id then
    if new.status <> 'cancelled' or old.status not in ('pending', 'confirmed') then
      raise exception 'Only the assigned doctor can confirm or complete appointments.';
    end if;
    new.updated_at := now();
    return new;
  else
    raise exception 'Not authorized to modify this appointment.';
  end if;
end;
$$;

drop trigger if exists trg_enforce_appointment_permissions on public.appointments;
create trigger trg_enforce_appointment_permissions
before update on public.appointments
for each row
execute function public.enforce_appointment_permissions();

-- ----------------------------------------------------------------------------
-- 7. AI CHAT CONVERSATIONS & MESSAGES (Owner-Only Privacy Protected)
-- ----------------------------------------------------------------------------
create table if not exists public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null default 'New Conversation' check (char_length(title) <= 120),
  language text not null default 'en' check (language in ('en', 'hi', 'kn')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_chat_conv_user on public.chat_conversations (user_id, updated_at desc);

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 8000),
  input_type text not null default 'text' check (input_type in ('text', 'voice', 'voice-note')),
  urgency text check (urgency in ('routine', 'prompt', 'emergency')),
  urgency_reason text,
  recommended_professionals text[] not null default '{}',
  sources jsonb not null default '[]'::jsonb,
  trusted_links jsonb not null default '[]'::jsonb,
  follow_up_questions text[] not null default '{}',
  ai_mode text check (ai_mode in ('live', 'demo')),
  ai_provider text,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_msg_conv on public.chat_messages (conversation_id, created_at asc);

-- ----------------------------------------------------------------------------
-- 8. ADMIN ACTIVITY LOGS (Immutable Append-Only Audit Trail)
-- ----------------------------------------------------------------------------
create table if not exists public.admin_activity_logs (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles (id) on delete restrict,
  action_type text not null check (char_length(trim(action_type)) >= 3),
  target_table text not null,
  target_id text not null,
  summary text not null,
  metadata jsonb not null default '{}'::jsonb,
  ip_address text,
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_logs_created on public.admin_activity_logs (created_at desc);
create index if not exists idx_admin_logs_admin on public.admin_activity_logs (admin_id);

-- ----------------------------------------------------------------------------
-- 9. COMMUNITY POSTS, LIKES, COMMENTS, FOLLOWS, RESOURCES & BLOOD DONORS
-- ----------------------------------------------------------------------------
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(content) between 3 and 5000),
  specialty text not null default 'General Medicine',
  attachment_url text,
  attachment_type text check (attachment_type in ('image', 'pdf', null)),
  attachment_name text,
  is_fictional_case boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.post_likes (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  author_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 1500),
  created_at timestamptz not null default now()
);

create table if not exists public.follows (
  follower_id uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  category text not null check (category in ('Educational Document', 'Research Paper', 'Medical Presentation')),
  specialty text not null,
  author_name text not null,
  institution text not null,
  file_url text,
  read_time text default '8 min read',
  published_year int default 2025,
  created_at timestamptz not null default now()
);

create table if not exists public.resource_bookmarks (
  user_id uuid not null references public.profiles (id) on delete cascade,
  resource_id uuid not null references public.resources (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, resource_id)
);

create table if not exists public.blood_donors (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete set null,
  display_alias text not null,
  blood_group text not null check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  city text not null,
  area text not null,
  last_donated_months_ago int default 6,
  consent_active boolean not null default true,
  verified_donor boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.donor_contact_requests (
  id uuid primary key default gen_random_uuid(),
  donor_id uuid not null references public.blood_donors (id) on delete cascade,
  requester_id uuid references public.profiles (id) on delete set null,
  requester_name text not null,
  hospital_name text not null,
  urgency text not null check (urgency in ('Critical', 'Urgent', 'Scheduled')),
  message text not null,
  status text not null default 'pending_consent'
    check (status in ('pending_consent', 'consented', 'declined')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 10. ROW LEVEL SECURITY (RLS) POLICIES ACROSS ALL TABLES
-- ----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.hospitals enable row level security;
alter table public.doctor_profiles enable row level security;
alter table public.doctor_verifications enable row level security;
alter table public.emergency_facilities enable row level security;
alter table public.emergency_regional_contacts enable row level security;
alter table public.doctor_availability_slots enable row level security;
alter table public.appointments enable row level security;
alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.admin_activity_logs enable row level security;
alter table public.posts enable row level security;
alter table public.post_likes enable row level security;
alter table public.post_comments enable row level security;
alter table public.follows enable row level security;
alter table public.resources enable row level security;
alter table public.resource_bookmarks enable row level security;
alter table public.blood_donors enable row level security;
alter table public.donor_contact_requests enable row level security;

-- Profiles
create policy "Profiles readable by authenticated users"
  on public.profiles for select to authenticated using (true);

create policy "Doctor basic profiles are publicly discoverable"
  on public.profiles for select to anon, authenticated
  using (role = 'doctor');

create policy "Users can update own profile"
  on public.profiles for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

create policy "Admins can update any profile"
  on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Hospitals & Emergency Facilities (publicly readable, admin-managed writes)
create policy "Hospitals are publicly readable"
  on public.hospitals for select to anon, authenticated using (true);

create policy "Only admins manage hospitals"
  on public.hospitals for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Emergency facilities are publicly readable"
  on public.emergency_facilities for select to anon, authenticated using (true);

create policy "Only admins manage emergency facilities"
  on public.emergency_facilities for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "Regional emergency contacts are publicly readable"
  on public.emergency_regional_contacts for select to anon, authenticated using (true);

create policy "Only admins manage regional emergency contacts"
  on public.emergency_regional_contacts for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Doctor Profiles
create policy "Doctor profiles are publicly discoverable"
  on public.doctor_profiles for select to anon, authenticated using (true);

create policy "Doctors can create and update own doctor profile"
  on public.doctor_profiles for all to authenticated
  using (
    auth.uid() = profile_id
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'doctor')
  )
  with check (
    auth.uid() = profile_id
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'doctor')
  );

create policy "Admins can update doctor verification flags"
  on public.doctor_profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Doctor Verifications
create policy "Doctors view own verifications and admins view all"
  on public.doctor_verifications for select to authenticated
  using (auth.uid() = doctor_id or public.is_admin());

create policy "Doctors can submit own verification request"
  on public.doctor_verifications for insert to authenticated
  with check (
    auth.uid() = doctor_id
    and status in ('pending', 'under_review')
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'doctor')
  );

create policy "Only admins can review doctor verifications"
  on public.doctor_verifications for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Doctor Availability Slots & Appointments
create policy "Active availability slots are discoverable"
  on public.doctor_availability_slots for select to anon, authenticated
  using (is_active = true);

create policy "Only authorized doctors manage own availability slots"
  on public.doctor_availability_slots for all to authenticated
  using (
    auth.uid() = doctor_id
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'doctor')
  )
  with check (
    auth.uid() = doctor_id
    and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'doctor')
  );

create policy "Users, assigned doctors, and admins can view relevant appointments"
  on public.appointments for select to authenticated
  using (auth.uid() = requester_id or auth.uid() = doctor_id or public.is_admin());

create policy "Authenticated users can request appointments as themselves"
  on public.appointments for insert to authenticated
  with check (
    auth.uid() = requester_id
    and status = 'pending'
    and exists (select 1 from public.profiles p where p.id = doctor_id and p.role = 'doctor')
  );

create policy "Assigned doctor or requester can update appointment per trigger rules"
  on public.appointments for update to authenticated
  using (auth.uid() = requester_id or auth.uid() = doctor_id)
  with check (auth.uid() = requester_id or auth.uid() = doctor_id);

-- AI Chat Conversations & Messages (STRICT owner-only privacy)
create policy "Users manage only their own chat conversations"
  on public.chat_conversations for all to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users manage only messages inside their own chat conversations"
  on public.chat_messages for all to authenticated
  using (
    exists (
      select 1 from public.chat_conversations c
      where c.id = chat_messages.conversation_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.chat_conversations c
      where c.id = chat_messages.conversation_id and c.user_id = auth.uid()
    )
  );

-- Admin Activity Logs (Append-only: ONLY admins can SELECT and INSERT; NO UPDATE/DELETE)
create policy "Only admins can read admin activity logs"
  on public.admin_activity_logs for select to authenticated
  using (public.is_admin());

create policy "Only admins can append admin activity logs"
  on public.admin_activity_logs for insert to authenticated
  with check (public.is_admin() and auth.uid() = admin_id);

-- Community, Resources & Blood Donors
create policy "Posts readable by authenticated users"
  on public.posts for select to authenticated using (true);
create policy "Authenticated users can create posts"
  on public.posts for insert to authenticated with check (auth.uid() = author_id);
create policy "Authors can delete own posts"
  on public.posts for delete to authenticated using (auth.uid() = author_id);

create policy "Likes readable by authenticated users"
  on public.post_likes for select to authenticated using (true);
create policy "Users can like posts as themselves"
  on public.post_likes for insert to authenticated with check (auth.uid() = user_id);
create policy "Users can remove own likes"
  on public.post_likes for delete to authenticated using (auth.uid() = user_id);

create policy "Comments readable by authenticated users"
  on public.post_comments for select to authenticated using (true);
create policy "Users can comment as themselves"
  on public.post_comments for insert to authenticated with check (auth.uid() = author_id);
create policy "Users can delete own comments"
  on public.post_comments for delete to authenticated using (auth.uid() = author_id);

create policy "Follows readable by authenticated users"
  on public.follows for select to authenticated using (true);
create policy "Users can follow others"
  on public.follows for insert to authenticated with check (auth.uid() = follower_id);
create policy "Users can unfollow others"
  on public.follows for delete to authenticated using (auth.uid() = follower_id);

create policy "Resources readable by authenticated users"
  on public.resources for select to authenticated using (true);
create policy "Users manage own bookmarks"
  on public.resource_bookmarks for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Active consenting blood donors are publicly discoverable"
  on public.blood_donors for select to anon, authenticated using (consent_active = true);
create policy "Anyone can submit a consent-based donor request"
  on public.donor_contact_requests for insert to anon, authenticated with check (true);
create policy "Requesters and donors can view their own requests"
  on public.donor_contact_requests for select to authenticated
  using (
    auth.uid() = requester_id
    or exists (
      select 1 from public.blood_donors bd
      where bd.id = donor_contact_requests.donor_id and bd.user_id = auth.uid()
    )
  );

-- ----------------------------------------------------------------------------
-- 11. STORAGE BUCKET FOR MEDICAL POST ATTACHMENTS
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'medical-attachments',
  'medical-attachments',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do nothing;

create policy "Authenticated users can upload medical attachments"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'medical-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "Medical attachments are readable by authenticated users"
  on storage.objects for select to authenticated
  using (bucket_id = 'medical-attachments');

create policy "Users can delete own attachments"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'medical-attachments'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
