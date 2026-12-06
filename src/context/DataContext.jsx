import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import {
  BLOOD_DONORS,
  DEMO_DOCTORS,
  DEMO_USERS,
  EMERGENCY_HOSPITALS,
  INITIAL_ADMIN_LOGS,
  INITIAL_APPOINTMENTS,
  INITIAL_NOTIFICATIONS,
  INITIAL_POSTS,
  INITIAL_VERIFICATION_REQUESTS,
  MEDICAL_RESOURCES,
} from '../data/demoData';
import {
  canDoctorManageAppointment,
  canUserCancelAppointment,
  generateConfirmationCode,
  isSlotAlreadyBooked,
  validateAppointmentRequest,
  validateDoctorStatusTransition,
} from '../lib/appointments';

const DataContext = createContext(null);

const STORAGE_KEYS = {
  posts: 'mediconnect_posts_v1',
  follows: 'mediconnect_follows_v1',
  bookmarks: 'mediconnect_bookmarks_v1',
  donorRequests: 'mediconnect_donor_requests_v1',
  doctors: 'mediconnect_doctors_v1',
  appointments: 'mediconnect_appointments_v1',
  verifications: 'mediconnect_verifications_v1',
  adminLogs: 'mediconnect_admin_logs_v1',
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function DataProvider({ children }) {
  const { user } = useAuth();

  const [posts, setPosts] = useState(() =>
    isSupabaseConfigured ? [] : loadJson(STORAGE_KEYS.posts, INITIAL_POSTS)
  );
  const [professionals, setProfessionals] = useState(DEMO_USERS);
  const [resources, setResources] = useState(MEDICAL_RESOURCES);
  const [hospitals, setHospitals] = useState(EMERGENCY_HOSPITALS);
  const [bloodDonors, setBloodDonors] = useState(BLOOD_DONORS);

  const [followedIds, setFollowedIds] = useState(() =>
    loadJson(STORAGE_KEYS.follows, ['demo-doc-1', 'demo-nurse-1'])
  );
  const [bookmarkedIds, setBookmarkedIds] = useState(() =>
    loadJson(STORAGE_KEYS.bookmarks, ['res-1', 'res-3'])
  );
  const [donorRequests, setDonorRequests] = useState(() =>
    loadJson(STORAGE_KEYS.donorRequests, [])
  );
  const [doctors, setDoctors] = useState(() =>
    isSupabaseConfigured ? [] : loadJson(STORAGE_KEYS.doctors, DEMO_DOCTORS)
  );
  const [appointments, setAppointments] = useState(() =>
    isSupabaseConfigured ? [] : loadJson(STORAGE_KEYS.appointments, INITIAL_APPOINTMENTS)
  );
  const [verificationRequests, setVerificationRequests] = useState(() =>
    isSupabaseConfigured ? [] : loadJson(STORAGE_KEYS.verifications, INITIAL_VERIFICATION_REQUESTS)
  );
  const [adminLogs, setAdminLogs] = useState(() =>
    isSupabaseConfigured ? [] : loadJson(STORAGE_KEYS.adminLogs, INITIAL_ADMIN_LOGS)
  );
  const [notifications, setNotifications] = useState(INITIAL_NOTIFICATIONS);
  const [globalSearch, setGlobalSearch] = useState('');
  const [dataLoading, setDataLoading] = useState(false);

  // Sync localStorage in Demo Mode
  useEffect(() => {
    if (!isSupabaseConfigured) {
      try {
        localStorage.setItem(STORAGE_KEYS.posts, JSON.stringify(posts));
      } catch {
        // Ignore storage quota errors when large images are uploaded locally
      }
    }
  }, [posts]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      localStorage.setItem(STORAGE_KEYS.follows, JSON.stringify(followedIds));
    }
  }, [followedIds]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      localStorage.setItem(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarkedIds));
    }
  }, [bookmarkedIds]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      localStorage.setItem(STORAGE_KEYS.donorRequests, JSON.stringify(donorRequests));
    }
  }, [donorRequests]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      localStorage.setItem(STORAGE_KEYS.doctors, JSON.stringify(doctors));
    }
  }, [doctors]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      localStorage.setItem(STORAGE_KEYS.appointments, JSON.stringify(appointments));
    }
  }, [appointments]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      localStorage.setItem(STORAGE_KEYS.verifications, JSON.stringify(verificationRequests));
    }
  }, [verificationRequests]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      localStorage.setItem(STORAGE_KEYS.adminLogs, JSON.stringify(adminLogs));
    }
  }, [adminLogs]);

  // Fetch live Supabase data when configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;

    let cancelled = false;
    async function fetchLiveData() {
      setDataLoading(true);
      try {
        // Emergency & doctor discovery data is publicly readable even without login
        const [
          { data: hospData },
          { data: donorData },
          { data: doctorRows },
          { data: slotRows },
        ] = await Promise.all([
          supabase.from('hospitals').select('*').order('name'),
          supabase.from('blood_donors').select('*').eq('consent_active', true),
          supabase
            .from('doctor_profiles')
            .select(
              `
              *,
              profile:profiles!doctor_profiles_profile_id_fkey(id, full_name, role, city, bio, verification_status)
            `
            ),
          supabase
            .from('doctor_availability_slots')
            .select('*')
            .eq('is_active', true)
            .order('slot_date', { ascending: true }),
        ]);

        if (!cancelled) {
          if (hospData && hospData.length > 0) setHospitals(hospData);
          if (donorData && donorData.length > 0) setBloodDonors(donorData);
          if (doctorRows && doctorRows.length > 0) {
            const slotsByDoctor = new Map();
            for (const s of slotRows || []) {
              const arr = slotsByDoctor.get(s.doctor_id) || [];
              arr.push({
                id: s.id,
                date: s.slot_date,
                time: s.slot_time,
                mode: s.consultation_mode,
              });
              slotsByDoctor.set(s.doctor_id, arr);
            }
            setDoctors(
              doctorRows
                .filter((d) => d.profile)
                .map((d) => ({
                  id: d.profile.id,
                  full_name: d.profile.full_name,
                  role: 'doctor',
                  specialization: d.specialization,
                  qualifications: d.qualifications,
                  experience_years: d.experience_years,
                  experience_verified: d.experience_verified,
                  hospital: d.hospital_name || 'Hospital not listed',
                  city: d.profile.city || 'City not listed',
                  verification_status: d.profile.verification_status,
                  bio: d.profile.bio || '',
                  avatar_initials: d.profile.full_name.slice(0, 2).toUpperCase(),
                  avatar_color: 'bg-teal-600',
                  consultation_verified: d.consultation_verified,
                  consultation_details: d.consultation_verified
                    ? {
                        modes: d.consultation_modes || [],
                        clinic_wing: d.clinic_wing || '',
                        duration_minutes: d.consultation_duration_minutes || 20,
                        languages: d.languages || [],
                        notes: d.consultation_notes || '',
                      }
                    : null,
                  published_slots: slotsByDoctor.get(d.profile.id) || [],
                }))
            );
          }
        }

        if (user) {
          const [
            { data: postRows },
            { data: profRows },
            { data: resRows },
            { data: followRows },
            { data: bmRows },
            { data: apptRows },
          ] = await Promise.all([
            supabase
              .from('posts')
              .select(
                `
                *,
                author:profiles!posts_author_id_fkey(*),
                post_likes(user_id),
                post_comments(*, author:profiles!post_comments_author_id_fkey(*))
              `
              )
              .order('created_at', { ascending: false }),
            supabase.from('profiles').select('*').limit(30),
            supabase.from('resources').select('*').order('created_at', { ascending: false }),
            supabase.from('follows').select('following_id').eq('follower_id', user.id),
            supabase.from('resource_bookmarks').select('resource_id').eq('user_id', user.id),
            supabase
              .from('appointments')
              .select(
                `
                *,
                doctor:profiles!appointments_doctor_id_fkey(full_name, specialization, institution, city)
              `
              )
              .or(`requester_id.eq.${user.id},doctor_id.eq.${user.id}`)
              .order('created_at', { ascending: false }),
          ]);

          if (!cancelled) {
            if (postRows) {
              setPosts(
                postRows.map((row) => ({
                  ...row,
                  likes: (row.post_likes || []).map((l) => l.user_id),
                  comments: (row.post_comments || []).sort(
                    (a, b) => new Date(a.created_at) - new Date(b.created_at)
                  ),
                }))
              );
            }
            if (profRows && profRows.length > 0) setProfessionals(profRows);
            if (resRows && resRows.length > 0) setResources(resRows);
            if (followRows) setFollowedIds(followRows.map((f) => f.following_id));
            if (bmRows) setBookmarkedIds(bmRows.map((b) => b.resource_id));
            if (apptRows) {
              setAppointments(
                apptRows.map((a) => ({
                  ...a,
                  doctor_name: a.doctor?.full_name || 'Assigned Doctor',
                  doctor_specialization: a.doctor?.specialization || '',
                  doctor_hospital: a.doctor?.institution || '',
                  doctor_city: a.doctor?.city || '',
                }))
              );
            }
          }
        }
      } catch (err) {
        console.error('Error loading Supabase data:', err);
      } finally {
        if (!cancelled) setDataLoading(false);
      }
    }

    fetchLiveData();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Compute the single most liked ("Hyped") post to pin at the top of Community
  const topHypedPost = useMemo(() => {
    if (!posts.length) return null;
    return [...posts].sort((a, b) => {
      const diff = (b.likes?.length || 0) - (a.likes?.length || 0);
      if (diff !== 0) return diff;
      return new Date(b.created_at) - new Date(a.created_at);
    })[0];
  }, [posts]);

  async function createPost({ content, specialty, file, isFictionalCase }) {
    if (!user) return { error: 'Please sign in to publish a post.' };
    const trimmed = content.trim();
    if (trimmed.length < 3) return { error: 'Please write at least 3 characters.' };

    let attachmentUrl = null;
    let attachmentType = null;
    let attachmentName = null;

    if (file) {
      const allowedImages = ['image/jpeg', 'image/png', 'image/webp'];
      const isPdf = file.type === 'application/pdf';
      const isImg = allowedImages.includes(file.type);
      if (!isImg && !isPdf) {
        return { error: 'Only JPG, PNG, WebP images and PDF documents are supported.' };
      }
      if (file.size > 10 * 1024 * 1024) {
        return { error: 'Attachments must be 10 MB or smaller.' };
      }

      attachmentType = isPdf ? 'pdf' : 'image';
      attachmentName = file.name;

      if (isSupabaseConfigured && supabase) {
        const ext = file.name.split('.').pop();
        const filePath = `${user.id}/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
        const { error: uploadError } = await supabase.storage
          .from('medical-attachments')
          .upload(filePath, file, { upsert: false });

        if (uploadError) {
          return { error: `File upload failed: ${uploadError.message}` };
        }
        const { data: publicUrlData } = supabase.storage
          .from('medical-attachments')
          .getPublicUrl(filePath);
        attachmentUrl = publicUrlData.publicUrl;
      } else {
        // Local browser preview URL for Demo Mode (use Data URL for images and PDFs <= 2.5 MB so they persist across refreshes)
        attachmentUrl = await new Promise((resolve) => {
          if (isImg || file.size <= 2.5 * 1024 * 1024) {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.readAsDataURL(file);
          } else {
            resolve(URL.createObjectURL(file));
          }
        });
      }
    }

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('posts')
        .insert({
          author_id: user.id,
          content: trimmed,
          specialty: specialty || 'General Medicine',
          attachment_url: attachmentUrl,
          attachment_type: attachmentType,
          attachment_name: attachmentName,
          is_fictional_case: Boolean(isFictionalCase),
        })
        .select('*')
        .single();

      if (error) return { error: error.message };

      const hydrated = {
        ...data,
        author: user,
        likes: [],
        comments: [],
      };
      setPosts((prev) => [hydrated, ...prev]);
      return { error: null, post: hydrated };
    }

    const newPost = {
      id: `post-${Date.now()}`,
      author_id: user.id,
      author: user,
      content: trimmed,
      specialty: specialty || 'General Medicine',
      attachment_url: attachmentUrl,
      attachment_type: attachmentType,
      attachment_name: attachmentName,
      is_fictional_case: Boolean(isFictionalCase),
      created_at: new Date().toISOString(),
      likes: [],
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    return { error: null, post: newPost };
  }

  async function toggleLike(postId) {
    if (!user) return;
    const target = posts.find((p) => p.id === postId);
    if (!target) return;

    const alreadyLiked = target.likes.includes(user.id);

    // Optimistic update
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              likes: alreadyLiked
                ? p.likes.filter((id) => id !== user.id)
                : [...p.likes, user.id],
            }
          : p
      )
    );

    if (isSupabaseConfigured && supabase) {
      if (alreadyLiked) {
        await supabase
          .from('post_likes')
          .delete()
          .eq('post_id', postId)
          .eq('user_id', user.id);
      } else {
        await supabase
          .from('post_likes')
          .insert({ post_id: postId, user_id: user.id });
      }
    }
  }

  async function addComment(postId, content) {
    if (!user) return { error: 'Please sign in to comment.' };
    const trimmed = content.trim();
    if (!trimmed) return { error: 'Comment cannot be empty.' };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('post_comments')
        .insert({ post_id: postId, author_id: user.id, content: trimmed })
        .select('*')
        .single();

      if (error) return { error: error.message };

      const hydrated = { ...data, author: user };
      setPosts((prev) =>
        prev.map((p) =>
          p.id === postId ? { ...p, comments: [...(p.comments || []), hydrated] } : p
        )
      );
      return { error: null };
    }

    const newComment = {
      id: `comment-${Date.now()}`,
      author: user,
      content: trimmed,
      created_at: new Date().toISOString(),
    };
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId ? { ...p, comments: [...(p.comments || []), newComment] } : p
      )
    );
    return { error: null };
  }

  async function deletePost(postId) {
    if (!user) return;
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    if (isSupabaseConfigured && supabase) {
      await supabase.from('posts').delete().eq('id', postId).eq('author_id', user.id);
    }
  }

  async function toggleFollow(targetUserId) {
    if (!user || targetUserId === user.id) return;
    const isFollowing = followedIds.includes(targetUserId);

    setFollowedIds((prev) =>
      isFollowing ? prev.filter((id) => id !== targetUserId) : [...prev, targetUserId]
    );

    if (isSupabaseConfigured && supabase) {
      if (isFollowing) {
        await supabase
          .from('follows')
          .delete()
          .eq('follower_id', user.id)
          .eq('following_id', targetUserId);
      } else {
        await supabase
          .from('follows')
          .insert({ follower_id: user.id, following_id: targetUserId });
      }
    }
  }

  async function toggleBookmark(resourceId) {
    if (!user) return;
    const isBookmarked = bookmarkedIds.includes(resourceId);

    setBookmarkedIds((prev) =>
      isBookmarked ? prev.filter((id) => id !== resourceId) : [...prev, resourceId]
    );

    if (isSupabaseConfigured && supabase) {
      if (isBookmarked) {
        await supabase
          .from('resource_bookmarks')
          .delete()
          .eq('user_id', user.id)
          .eq('resource_id', resourceId);
      } else {
        await supabase
          .from('resource_bookmarks')
          .insert({ user_id: user.id, resource_id: resourceId });
      }
    }
  }

  async function submitDonorContactRequest({ donor, requesterName, hospitalName, urgency, message }) {
    const payload = {
      id: `dreq-${Date.now()}`,
      donor_id: donor.id,
      donor_alias: donor.display_alias,
      blood_group: donor.blood_group,
      city: donor.city,
      requester_id: user?.id || null,
      requester_name: requesterName.trim(),
      hospital_name: hospitalName.trim(),
      urgency,
      message: message.trim(),
      status: 'pending_consent',
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('donor_contact_requests').insert({
        donor_id: donor.id,
        requester_id: user?.id || null,
        requester_name: payload.requester_name,
        hospital_name: payload.hospital_name,
        urgency: payload.urgency,
        message: payload.message,
        status: 'pending_consent',
      });
      if (error) return { error: error.message };
    }

    setDonorRequests((prev) => [payload, ...prev]);
    return { error: null, request: payload };
  }

  function markAllNotificationsRead() {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  }

  // Ensure a newly registered Demo Mode doctor appears in the doctor directory (with honest empty slots until they publish!)
  const allDoctors = useMemo(() => {
    if (!user || user.role !== 'doctor') return doctors;
    if (doctors.some((d) => d.id === user.id)) return doctors;
    return [
      {
        id: user.id,
        full_name: user.full_name,
        role: 'doctor',
        specialization: user.specialization || 'General Medicine',
        qualifications: user.qualifications || 'Not yet listed',
        experience_years: null,
        experience_verified: false,
        hospital: user.institution || 'Institution not listed',
        city: user.city || 'City not listed',
        verification_status: user.verification_status || 'pending',
        avatar_initials: user.avatar_initials || 'DR',
        avatar_color: user.avatar_color || 'bg-teal-600',
        bio: user.bio || '',
        consultation_verified: false,
        consultation_details: null,
        published_slots: [],
      },
      ...doctors,
    ];
  }, [doctors, user]);

  function getDoctorSlotsWithStatus(doctorId) {
    const doc = allDoctors.find((d) => d.id === doctorId);
    if (!doc || !Array.isArray(doc.published_slots)) return [];
    return doc.published_slots.map((slot) => ({
      ...slot,
      isBooked: isSlotAlreadyBooked(appointments, doctorId, slot.date, slot.time),
    }));
  }

  async function requestAppointment({
    doctorId,
    slotDate,
    slotTime,
    consultationMode,
    visitReason,
  }) {
    const doctor = allDoctors.find((d) => d.id === doctorId);
    const check = validateAppointmentRequest({
      actor: user,
      doctor,
      appointments,
      slotDate,
      slotTime,
      visitReason,
    });
    if (!check.valid) return { error: check.error };

    const confirmationCode = generateConfirmationCode();
    const newAppt = {
      id: `appt-${Date.now()}`,
      confirmation_code: confirmationCode,
      doctor_id: doctor.id,
      doctor_name: doctor.full_name,
      doctor_specialization: doctor.specialization,
      doctor_hospital: doctor.hospital,
      doctor_city: doctor.city,
      requester_id: user.id,
      requester_name: user.full_name,
      slot_date: slotDate,
      slot_time: slotTime,
      consultation_mode: consultationMode || 'In-Person',
      visit_reason: visitReason.trim(),
      status: 'pending',
      doctor_notes: '',
      created_at: new Date().toISOString(),
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('appointments')
        .insert({
          confirmation_code: confirmationCode,
          doctor_id: doctor.id,
          requester_id: user.id,
          requester_name: user.full_name,
          slot_date: slotDate,
          slot_time: slotTime,
          consultation_mode: newAppt.consultation_mode,
          visit_reason: newAppt.visit_reason,
          status: 'pending',
        })
        .select('*')
        .single();

      if (error) {
        if (error.code === '23505') {
          return {
            error: 'This appointment slot was just booked by someone else. Please pick another slot.',
          };
        }
        return { error: error.message };
      }

      const hydrated = { ...newAppt, id: data.id };
      setAppointments((prev) => [hydrated, ...prev]);
      return { error: null, appointment: hydrated };
    }

    setAppointments((prev) => [newAppt, ...prev]);
    return { error: null, appointment: newAppt };
  }

  async function cancelAppointment(appointmentId) {
    const target = appointments.find((a) => a.id === appointmentId);
    if (!target) return { error: 'Appointment not found.' };
    if (!canUserCancelAppointment(user, target)) {
      return { error: 'You are not authorized to cancel this appointment.' };
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('appointments')
        .update({ status: 'cancelled' })
        .eq('id', appointmentId);
      if (error) return { error: error.message };
    }

    setAppointments((prev) =>
      prev.map((a) => (a.id === appointmentId ? { ...a, status: 'cancelled' } : a))
    );
    return { error: null };
  }

  async function updateAppointmentStatus(appointmentId, nextStatus, doctorNotes = '') {
    const target = appointments.find((a) => a.id === appointmentId);
    if (!target) return { error: 'Appointment not found.' };

    const check = validateDoctorStatusTransition({
      actor: user,
      appointment: target,
      nextStatus,
    });
    if (!check.valid) return { error: check.error };

    const nextNotes = doctorNotes.trim() || target.doctor_notes || '';

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('appointments')
        .update({ status: nextStatus, doctor_notes: nextNotes })
        .eq('id', appointmentId)
        .eq('doctor_id', user.id);
      if (error) return { error: error.message };
    }

    setAppointments((prev) =>
      prev.map((a) =>
        a.id === appointmentId
          ? { ...a, status: nextStatus, doctor_notes: nextNotes }
          : a
      )
    );
    return { error: null };
  }

  async function addDoctorSlot({ date, time, mode = 'In-Person' }) {
    if (!user || user.role !== 'doctor') {
      return { error: 'Only authorized doctor accounts can publish availability slots.' };
    }
    if (!date || !time) {
      return { error: 'Please select both a date and time for the slot.' };
    }

    const existingDoc = allDoctors.find((d) => d.id === user.id);
    const duplicate = existingDoc?.published_slots?.some(
      (s) => s.date === date && s.time === time
    );
    if (duplicate) {
      return { error: 'You already have an availability slot published for that date and time.' };
    }

    const newSlot = {
      id: `slot-${Date.now()}`,
      date,
      time,
      mode,
    };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('doctor_availability_slots')
        .insert({
          doctor_id: user.id,
          slot_date: date,
          slot_time: time,
          consultation_mode: mode,
        })
        .select('*')
        .single();
      if (error) return { error: error.message };
      newSlot.id = data.id;
    }

    setDoctors((prev) => {
      const hasEntry = prev.some((d) => d.id === user.id);
      if (!hasEntry && existingDoc) {
        return [{ ...existingDoc, published_slots: [newSlot] }, ...prev];
      }
      return prev.map((d) =>
        d.id === user.id
          ? {
              ...d,
              published_slots: [...(d.published_slots || []), newSlot].sort((a, b) =>
                `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`)
              ),
            }
          : d
      );
    });

    return { error: null, slot: newSlot };
  }

  async function removeDoctorSlot(slotId) {
    if (!user || user.role !== 'doctor') {
      return { error: 'Only authorized doctor accounts can manage their own slots.' };
    }

    const doc = allDoctors.find((d) => d.id === user.id);
    const slot = doc?.published_slots?.find((s) => s.id === slotId);
    if (!slot) return { error: 'Slot not found.' };

    if (isSlotAlreadyBooked(appointments, user.id, slot.date, slot.time)) {
      return {
        error: 'Cannot remove a slot that currently has an active Pending or Confirmed appointment.',
      };
    }

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('doctor_availability_slots')
        .delete()
        .eq('id', slotId)
        .eq('doctor_id', user.id);
      if (error) return { error: error.message };
    }

    setDoctors((prev) =>
      prev.map((d) =>
        d.id === user.id
          ? { ...d, published_slots: (d.published_slots || []).filter((s) => s.id !== slotId) }
          : d
      )
    );
    return { error: null };
  }

  // ADMIN-ONLY ACTIONS (Strictly gated to user.role === 'admin' + immutable audit log append)
  async function reviewDoctorVerification({
    verificationId,
    decision,
    reviewNotes = '',
    verifyExperience = true,
    verifyConsultation = false,
  }) {
    if (!user || user.role !== 'admin') {
      return { error: 'Forbidden: Only authorized administrators can review doctor verifications.' };
    }
    if (decision !== 'approved' && decision !== 'rejected') {
      return { error: 'Decision must be approved or rejected.' };
    }

    const target = verificationRequests.find((v) => v.id === verificationId);
    if (!target) return { error: 'Verification request not found.' };

    if (isSupabaseConfigured && supabase) {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const res = await fetch('/api/admin-verifications', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token || ''}`,
        },
        body: JSON.stringify({
          verification_id: verificationId,
          decision,
          review_notes: reviewNotes,
          verify_experience: verifyExperience,
          verify_consultation: verifyConsultation,
        }),
      });
      const data = await res.json();
      if (!res.ok) return { error: data?.error || 'Admin verification review failed.' };
    }

    const nowIso = new Date().toISOString();
    const nextProfileStatus = decision === 'approved' ? 'verified' : 'rejected';

    setVerificationRequests((prev) =>
      prev.map((v) =>
        v.id === verificationId
          ? { ...v, status: decision, review_notes: reviewNotes.trim(), reviewed_at: nowIso }
          : v
      )
    );

    setDoctors((prev) =>
      prev.map((d) =>
        d.id === target.doctor_id
          ? {
              ...d,
              verification_status: nextProfileStatus,
              experience_verified: decision === 'approved' ? verifyExperience : d.experience_verified,
              consultation_verified:
                decision === 'approved' ? verifyConsultation : d.consultation_verified,
            }
          : d
      )
    );

    const newLog = {
      id: `alog-${Date.now()}`,
      admin_id: user.id,
      admin_name: user.full_name,
      action_type: `doctor_verification_${decision}`,
      target_table: 'doctor_verifications',
      target_id: verificationId,
      summary: `${decision === 'approved' ? 'Approved' : 'Rejected'} verification for ${target.doctor_name} (${target.license_number}).`,
      review_notes: reviewNotes.trim() || 'No additional reviewer notes.',
      created_at: nowIso,
    };
    setAdminLogs((prev) => [newLog, ...prev]);

    return { error: null, auditLog: newLog };
  }

  async function toggleHospitalVerification(hospitalId) {
    if (!user || user.role !== 'admin') {
      return { error: 'Forbidden: Only authorized administrators can verify hospital listings.' };
    }

    const hosp = hospitals.find((h) => h.id === hospitalId);
    if (!hosp) return { error: 'Hospital record not found.' };

    const nextStatus = hosp.verification_status === 'verified' ? 'unverified' : 'verified';

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('hospitals')
        .update({
          verification_status: nextStatus,
          phone_verified: nextStatus === 'verified' && Boolean(hosp.phone),
        })
        .eq('id', hospitalId);
      if (error) return { error: error.message };
    }

    setHospitals((prev) =>
      prev.map((h) =>
        h.id === hospitalId
          ? {
              ...h,
              verification_status: nextStatus,
              phone_verified: nextStatus === 'verified' && Boolean(h.phone),
              source_label:
                nextStatus === 'verified'
                  ? 'Verified Reference Hospital Directory'
                  : 'Unverified Community Listing — Confirm Details Directly',
            }
          : h
      )
    );

    const newLog = {
      id: `alog-${Date.now()}`,
      admin_id: user.id,
      admin_name: user.full_name,
      action_type: `hospital_marked_${nextStatus}`,
      target_table: 'hospitals',
      target_id: hospitalId,
      summary: `Marked "${hosp.name}" (${hosp.city}) as ${nextStatus.toUpperCase()}.`,
      review_notes: `Phone verified flag set to ${nextStatus === 'verified' && Boolean(hosp.phone)}.`,
      created_at: new Date().toISOString(),
    };
    setAdminLogs((prev) => [newLog, ...prev]);

    return { error: null, nextStatus };
  }

  return (
    <DataContext.Provider
      value={{
        posts,
        topHypedPost,
        professionals,
        resources,
        hospitals,
        bloodDonors,
        doctors: allDoctors,
        appointments,
        verificationRequests,
        adminLogs,
        followedIds,
        bookmarkedIds,
        donorRequests,
        notifications,
        globalSearch,
        setGlobalSearch,
        dataLoading,
        createPost,
        toggleLike,
        addComment,
        deletePost,
        toggleFollow,
        toggleBookmark,
        submitDonorContactRequest,
        markAllNotificationsRead,
        getDoctorSlotsWithStatus,
        requestAppointment,
        cancelAppointment,
        updateAppointmentStatus,
        addDoctorSlot,
        removeDoctorSlot,
        canDoctorManageAppointment,
        reviewDoctorVerification,
        toggleHospitalVerification,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
