import { createClient } from '@supabase/supabase-js';

/**
 * Server-side Supabase client helper.
 *
 * SECURITY:
 * - Reads ONLY environment variables (no hardcoded keys or secrets).
 * - SUPABASE_SERVICE_ROLE_KEY is strictly server-side (never VITE_ prefixed).
 * - Always validates Bearer JWTs before performing privileged operations.
 */
export function getSupabaseServerConfig(env = process.env) {
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || '').trim();
  const serviceRoleKey = (env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const anonKey = (env.SUPABASE_ANON_KEY || env.VITE_SUPABASE_ANON_KEY || '').trim();

  const hasValidUrl = Boolean(url && url.startsWith('https://') && !url.includes('your-project'));
  return {
    url,
    serviceRoleKey,
    anonKey,
    configured: Boolean(hasValidUrl && (serviceRoleKey || anonKey)),
    hasServiceRole: Boolean(hasValidUrl && serviceRoleKey),
  };
}

export function createSupabaseServerClient(
  env = process.env,
  { requireServiceRole = false, accessToken = '' } = {}
) {
  const cfg = getSupabaseServerConfig(env);
  if (!cfg.configured) return null;
  if (requireServiceRole && !cfg.hasServiceRole) return null;

  const key = cfg.serviceRoleKey || cfg.anonKey;
  const globalHeaders =
    !cfg.serviceRoleKey && accessToken
      ? { Authorization: `Bearer ${accessToken}` }
      : {};

  return createClient(cfg.url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: globalHeaders,
    },
  });
}

/**
 * Validates `Authorization: Bearer <jwt>` against Supabase Auth and fetches
 * the caller's authoritative profile (`id`, `role`, `verification_status`, `full_name`).
 */
export async function authenticateRequest(req, env = process.env) {
  const cfg = getSupabaseServerConfig(env);
  if (!cfg.configured) {
    return {
      authenticated: false,
      status: 503,
      error:
        'Database backend is not configured yet. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in server environment variables.',
    };
  }

  const authHeader = req?.headers?.authorization || req?.headers?.Authorization || '';
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return {
      authenticated: false,
      status: 401,
      error: 'Authentication required. Provide a valid Authorization: Bearer <token> header.',
    };
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return { authenticated: false, status: 401, error: 'Missing bearer token.' };
  }

  const client = createSupabaseServerClient(env, { accessToken: token });
  const { data: authData, error: authErr } = await client.auth.getUser(token);
  if (authErr || !authData?.user) {
    return {
      authenticated: false,
      status: 401,
      error: 'Invalid or expired authentication token.',
    };
  }

  const { data: profile, error: profErr } = await client
    .from('profiles')
    .select('id, full_name, email, role, verification_status')
    .eq('id', authData.user.id)
    .single();

  if (profErr || !profile) {
    return {
      authenticated: false,
      status: 403,
      error: 'User profile record not found.',
    };
  }

  return {
    authenticated: true,
    user: profile,
    client,
  };
}
