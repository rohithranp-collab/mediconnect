import { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { DEMO_USERS } from '../data/demoData';

const AuthContext = createContext(null);

const DEMO_USER_STORAGE_KEY = 'mediconnect_demo_user_v1';
const DEMO_ACCOUNTS_STORAGE_KEY = 'mediconnect_demo_accounts_v1';

function buildInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MC';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    let mounted = true;

    async function initAuth() {
      if (isSupabaseConfigured && supabase) {
        try {
          const {
            data: { session },
          } = await supabase.auth.getSession();

          if (session?.user && mounted) {
            await loadSupabaseProfile(session.user);
          }
        } catch (err) {
          console.error('Supabase session init error:', err);
        } finally {
          if (mounted) setLoading(false);
        }

        const {
          data: { subscription },
        } = supabase.auth.onAuthStateChange(async (_event, session) => {
          if (!mounted) return;
          if (session?.user) {
            await loadSupabaseProfile(session.user);
          } else {
            setUser(null);
          }
        });

        return () => subscription.unsubscribe();
      } else {
        // Demo Mode: restore persisted demo session if present
        try {
          const saved = localStorage.getItem(DEMO_USER_STORAGE_KEY);
          if (saved && mounted) {
            setUser(JSON.parse(saved));
          }
        } catch {
          localStorage.removeItem(DEMO_USER_STORAGE_KEY);
        } finally {
          if (mounted) setLoading(false);
        }
      }
    }

    initAuth();
    return () => {
      mounted = false;
    };
  }, []);

  async function loadSupabaseProfile(authUser) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .single();

    if (error || !data) {
      // Fallback shape from auth metadata if profile row is still creating
      const meta = authUser.user_metadata || {};
      setUser({
        id: authUser.id,
        email: authUser.email,
        full_name: meta.full_name || authUser.email?.split('@')[0] || 'Healthcare User',
        role: meta.role || 'student',
        specialization: meta.specialization || '',
        qualifications: meta.qualifications || '',
        institution: meta.institution || '',
        city: meta.city || '',
        license_number: '',
        bio: '',
        verification_status: 'pending',
        avatar_initials: buildInitials(meta.full_name || authUser.email),
        avatar_color: 'bg-teal-600',
      });
      return;
    }

    setUser({
      ...data,
      avatar_initials: buildInitials(data.full_name),
      avatar_color:
        data.role === 'doctor'
          ? 'bg-teal-600'
          : data.role === 'nurse'
            ? 'bg-cyan-700'
            : data.role === 'hospital'
              ? 'bg-emerald-700'
              : 'bg-navy-700',
    });
  }

  function getDemoAccounts() {
    try {
      const raw = localStorage.getItem(DEMO_ACCOUNTS_STORAGE_KEY);
      const custom = raw ? JSON.parse(raw) : [];
      return [...DEMO_USERS, ...custom];
    } catch {
      return [...DEMO_USERS];
    }
  }

  async function login({ email, password }) {
    setAuthError('');
    const normalizedEmail = email.trim().toLowerCase();

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });
      if (error) {
        setAuthError(error.message);
        return { error: error.message };
      }
      if (data.user) {
        await loadSupabaseProfile(data.user);
      }
      return { error: null };
    }

    // Demo mode login
    const accounts = getDemoAccounts();
    const matched = accounts.find((a) => a.email.toLowerCase() === normalizedEmail);
    if (!matched) {
      const msg =
        'No demo account found for that email. Try registering a new account or choose one of the demo personas below.';
      setAuthError(msg);
      return { error: msg };
    }
    if (matched.password && matched.password !== password) {
      const msg = 'Incorrect password for this demo account.';
      setAuthError(msg);
      return { error: msg };
    }

    localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(matched));
    setUser(matched);
    return { error: null };
  }

  async function loginAsDemoPersona(personaId) {
    setAuthError('');
    const found = DEMO_USERS.find((u) => u.id === personaId);
    if (!found) return { error: 'Demo persona not found.' };
    localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(found));
    setUser(found);
    return { error: null };
  }

  async function register({
    full_name,
    email,
    password,
    role,
    specialization,
    qualifications,
    institution,
    city,
  }) {
    setAuthError('');
    const allowedRoles = ['doctor', 'nurse', 'student', 'hospital'];
    const safeRole = allowedRoles.includes(role) ? role : 'student';
    const normalizedEmail = email.trim().toLowerCase();

    // SECURITY: Users can NEVER self-assign verified status. Every registration starts as 'pending'.
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo:
            typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined,
          data: {
            full_name: full_name.trim(),
            role: safeRole,
            specialization: specialization?.trim() || '',
            qualifications: qualifications?.trim() || '',
            institution: institution?.trim() || '',
            city: city?.trim() || '',
          },
        },
      });
      if (error) {
        setAuthError(error.message);
        return { error: error.message };
      }
      if (data.user && data.session) {
        await loadSupabaseProfile(data.user);
      }
      return {
        error: null,
        needsEmailVerification: Boolean(data.user && !data.session),
      };
    }

    // Demo mode registration
    const accounts = getDemoAccounts();
    if (accounts.some((a) => a.email.toLowerCase() === normalizedEmail)) {
      const msg = 'An account with this email already exists in Demo Mode. Please sign in.';
      setAuthError(msg);
      return { error: msg };
    }

    const newDemoUser = {
      id: `demo-user-${Date.now()}`,
      full_name: full_name.trim(),
      email: normalizedEmail,
      password,
      role: safeRole,
      specialization: specialization?.trim() || (safeRole === 'student' ? 'Medical Education' : 'General Medicine'),
      qualifications: qualifications?.trim() || '',
      institution: institution?.trim() || '',
      city: city?.trim() || '',
      license_number: '',
      bio: '',
      verification_status: 'pending', // Always pending; cannot self-verify
      avatar_initials: buildInitials(full_name),
      avatar_color:
        safeRole === 'doctor'
          ? 'bg-teal-600'
          : safeRole === 'nurse'
            ? 'bg-cyan-700'
            : safeRole === 'hospital'
              ? 'bg-emerald-700'
              : 'bg-navy-700',
      followers_count: 0,
      following_count: 2,
    };

    try {
      const raw = localStorage.getItem(DEMO_ACCOUNTS_STORAGE_KEY);
      const custom = raw ? JSON.parse(raw) : [];
      localStorage.setItem(DEMO_ACCOUNTS_STORAGE_KEY, JSON.stringify([...custom, newDemoUser]));
      localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(newDemoUser));
    } catch {
      // Ignore storage quota errors
    }

    setUser(newDemoUser);
    return { error: null, needsEmailVerification: false };
  }

  async function updateProfile(updates) {
    if (!user) return { error: 'Not authenticated.' };

    // SECURITY: Strip any attempt to directly set verification_status='verified' or verified_at
    const safeUpdates = {
      full_name: updates.full_name?.trim() ?? user.full_name,
      specialization: updates.specialization?.trim() ?? user.specialization,
      qualifications: updates.qualifications?.trim() ?? user.qualifications,
      institution: updates.institution?.trim() ?? user.institution,
      city: updates.city?.trim() ?? user.city,
      license_number: updates.license_number?.trim() ?? user.license_number,
      bio: updates.bio?.trim() ?? user.bio,
    };

    // Only allow transitioning from 'pending' -> 'under_review' when credentials are submitted
    let nextVerificationStatus = user.verification_status;
    if (
      updates.submitForVerification &&
      user.verification_status === 'pending' &&
      safeUpdates.license_number &&
      safeUpdates.institution
    ) {
      nextVerificationStatus = 'under_review';
    }

    if (isSupabaseConfigured && supabase) {
      const payload = { ...safeUpdates };
      if (nextVerificationStatus !== user.verification_status) {
        payload.verification_status = nextVerificationStatus;
      }
      const { error } = await supabase
        .from('profiles')
        .update(payload)
        .eq('id', user.id);

      if (error) return { error: error.message };

      const updated = {
        ...user,
        ...safeUpdates,
        verification_status: nextVerificationStatus,
        avatar_initials: buildInitials(safeUpdates.full_name),
      };
      setUser(updated);
      return { error: null, user: updated };
    }

    const updated = {
      ...user,
      ...safeUpdates,
      verification_status: nextVerificationStatus,
      avatar_initials: buildInitials(safeUpdates.full_name),
    };
    localStorage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(updated));
    setUser(updated);
    return { error: null, user: updated };
  }

  async function resendConfirmationEmail(email) {
    if (!isSupabaseConfigured || !supabase) {
      return { error: 'Not running in live Supabase mode.' };
    }
    const { error } = await supabase.auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: {
        emailRedirectTo:
          typeof window !== 'undefined' ? `${window.location.origin}/login` : undefined,
      },
    });
    return { error: error ? error.message : null };
  }

  async function logout() {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    } else {
      localStorage.removeItem(DEMO_USER_STORAGE_KEY);
    }
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authError,
        setAuthError,
        isSupabaseConfigured,
        login,
        loginAsDemoPersona,
        register,
        resendConfirmationEmail,
        updateProfile,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
