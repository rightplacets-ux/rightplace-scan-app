import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function respond(status: number, body: Record<string, unknown>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (request) => {
  if (request.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (request.method !== 'POST') {
    return respond(405, { error: 'Method not allowed.' });
  }

  const authorization = request.headers.get('Authorization');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const publishableKey =
    Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!authorization || !supabaseUrl || !publishableKey || !serviceRoleKey) {
    return respond(500, { error: 'Credential service is not configured.' });
  }

  const authClient = createClient(supabaseUrl, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const token = authorization.replace(/^Bearer\s+/i, '');
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) {
    return respond(401, { error: 'A valid signed-in user is required.' });
  }

  let input: { profileId?: unknown; email?: unknown; password?: unknown };
  try {
    input = await request.json();
  } catch {
    return respond(400, { error: 'Request body must be valid JSON.' });
  }

  if (typeof input.profileId !== 'string' || !input.profileId.trim()) {
    return respond(400, { error: 'A profile ID or email is required.' });
  }
  if (input.email !== undefined && (
    typeof input.email !== 'string' ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())
  )) {
    return respond(400, { error: 'A valid email address is required.' });
  }
  if (input.password !== undefined && (
    typeof input.password !== 'string' ||
    input.password.length < 8
  )) {
    return respond(400, { error: 'Password must contain at least 8 characters.' });
  }
  if (input.email === undefined && input.password === undefined) {
    return respond(400, { error: 'At least one credential change is required.' });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: callerProfile, error: callerProfileError } = await adminClient
    .from('profiles')
    .select('role, is_active')
    .eq('auth_user_id', authData.user.id)
    .maybeSingle();
  if (callerProfileError) {
    console.error('Unable to verify credential administrator.', callerProfileError);
    return respond(500, { error: 'Could not verify administrator permissions.' });
  }
  if (callerProfile?.role !== 'admin' || callerProfile.is_active !== true) {
    return respond(403, { error: 'System administrator access is required.' });
  }

  const lookup = input.profileId.trim();
  let { data: target, error: targetError } = await adminClient
    .from('profiles')
    .select('id, auth_user_id, email')
    .eq('id', lookup)
    .maybeSingle();
  if (targetError) {
    console.error('Unable to find credential target.', targetError);
    return respond(500, { error: 'Could not find the requested account.' });
  }
  if (!target && lookup.includes('@')) {
    const result = await adminClient
      .from('profiles')
      .select('id, auth_user_id, email')
      .ilike('email', lookup)
      .maybeSingle();
    target = result.data;
    targetError = result.error;
  }
  if (targetError) {
    console.error('Unable to find credential target by email.', targetError);
    return respond(500, { error: 'Could not find the requested account.' });
  }
  if (!target) return respond(404, { error: 'The requested profile was not found.' });

  const { data: updatedAuthUser, error: updateAuthError } =
    await adminClient.auth.admin.updateUserById(target.auth_user_id, {
      ...(typeof input.email === 'string'
        ? { email: input.email.trim().toLowerCase(), email_confirm: true }
        : {}),
      ...(typeof input.password === 'string' ? { password: input.password } : {}),
    });
  if (updateAuthError || !updatedAuthUser.user) {
    console.error('Supabase Auth rejected an administrator credential update.', updateAuthError);
    return respond(400, { error: 'Supabase Auth could not update the account credentials.' });
  }

  const { error: profileUpdateError } = await adminClient
    .from('profiles')
    .update({
      id: updatedAuthUser.user.id,
      auth_user_id: updatedAuthUser.user.id,
      email: updatedAuthUser.user.email,
      updated_at: new Date().toISOString(),
    })
    .eq('auth_user_id', target.auth_user_id);
  if (profileUpdateError) {
    console.error('Auth credentials changed, but the profile sync failed.', profileUpdateError);
    return respond(500, {
      error: 'Auth credentials changed, but the profile could not be synchronized.',
    });
  }

  return respond(200, {
    userId: updatedAuthUser.user.id,
    email: updatedAuthUser.user.email ?? '',
  });
});
