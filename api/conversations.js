import {
  checkRateLimit,
  getClientIp,
  isValidUuid,
  parseJsonBody,
  sanitizeString,
  sendJson,
} from './_lib/http.js';
import { authenticateRequest } from './_lib/supabaseServer.js';

const VALID_LANGUAGES = ['en', 'hi', 'kn'];

export async function processConversationsRequest({
  method,
  headers,
  query,
  body,
  ip,
  env = process.env,
}) {
  const rate = checkRateLimit(`conv:${ip}`, 40, 60_000);
  if (!rate.allowed) {
    return { status: 429, payload: { error: 'Rate limit exceeded.' } };
  }

  const auth = await authenticateRequest({ headers }, env);
  if (!auth.authenticated) {
    return { status: auth.status, payload: { error: auth.error } };
  }

  const { user, client } = auth;

  if (method === 'GET') {
    const { data, error } = await client
      .from('chat_conversations')
      .select('*, messages:chat_messages(*)')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(30);

    if (error) {
      return { status: 500, payload: { error: 'Failed to load chat conversations.' } };
    }
    return { status: 200, payload: { conversations: data || [] } };
  }

  if (method === 'POST') {
    const parsed = parseJsonBody(body);
    if (!parsed.ok) return { status: 400, payload: { error: parsed.error } };

    const title = sanitizeString(parsed.data?.title || 'New Conversation', 120);
    const language = VALID_LANGUAGES.includes(parsed.data?.language) ? parsed.data.language : 'en';

    const { data: conv, error } = await client
      .from('chat_conversations')
      .insert({
        user_id: user.id,
        title: title || 'New Conversation',
        language,
      })
      .select('*')
      .single();

    if (error) {
      return { status: 400, payload: { error: error.message } };
    }
    return { status: 201, payload: { conversation: conv } };
  }

  if (method === 'DELETE') {
    const id = sanitizeString(query?.id, 64);
    if (!isValidUuid(id)) {
      return { status: 400, payload: { error: 'Valid conversation id query parameter required.' } };
    }

    const { error } = await client
      .from('chat_conversations')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (error) {
      return { status: 500, payload: { error: 'Failed to delete conversation.' } };
    }
    return { status: 200, payload: { deleted: true, id } };
  }

  return { status: 405, payload: { error: 'Method not allowed. Use GET, POST, or DELETE.' } };
}

export default async function handler(req, res) {
  const result = await processConversationsRequest({
    method: req.method,
    headers: req.headers,
    query: req.query || {},
    body: req.body,
    ip: getClientIp(req),
    env: process.env,
  });
  return sendJson(res, result.status, result.payload);
}
