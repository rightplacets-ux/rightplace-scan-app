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
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (request.method !== 'POST') return respond(405, { error: 'Method not allowed.' });

  const authorization = request.headers.get('Authorization');
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const publishableKey =
    Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!authorization || !supabaseUrl || !publishableKey || !serviceRoleKey) {
    return respond(500, { error: 'Employee account service is not configured.' });
  }

  const token = authorization.replace(/^Bearer\s+/i, '');
  const authClient = createClient(supabaseUrl, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: authData, error: authError } = await authClient.auth.getUser(token);
  if (authError || !authData.user) return respond(401, { error: 'A valid signed-in user is required.' });

  let input: {
    name?: unknown;
    nameAr?: unknown;
    email?: unknown;
    password?: unknown;
    role?: unknown;
    canEditTransactions?: unknown;
  };
  try {
    input = await request.json();
  } catch {
    return respond(400, { error: 'Request body must be valid JSON.' });
  }

  const name = typeof input.name === 'string' ? input.name.trim() : '';
  const nameAr = typeof input.nameAr === 'string' ? input.nameAr.trim() : '';
  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
  const password = typeof input.password === 'string' ? input.password : '';
  const role = input.role === 'ADMIN' ? 'admin' : input.role === 'EMPLOYEE' ? 'employee' : null;
  if (!name || !nameAr || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 8 || !role) {
    return respond(400, { error: 'Provide a name, valid email, password (8+ characters), and valid role.' });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const { data: callerProfile, error: callerError } = await adminClient
    .from('profiles')
    .select('role, is_active')
    .eq('auth_user_id', authData.user.id)
    .maybeSingle();
  if (callerError) {
    console.error('Unable to verify employee account administrator.', callerError);
    return respond(500, { error: 'Could not verify administrator permissions.' });
  }
  if (callerProfile?.role !== 'admin' || callerProfile.is_active !== true) {
    return respond(403, { error: 'System administrator access is required.' });
  }

  const { data: created, error: createError } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name, name_ar: nameAr },
  });
  if (createError || !created.user) {
    console.error('Supabase Auth could not create the employee account.', createError);
    return respond(400, { error: createError?.message ?? 'Could not create the employee account.' });
  }

  const hireDate = new Date().toISOString().slice(0, 10);
  const employee = {
    id: created.user.id,
    userId: created.user.id,
    name,
    nameAr,
    email,
    phone: '',
    role: role === 'admin' ? 'ADMIN' : 'EMPLOYEE',
    hireDate,
    pettyCashLimit: 3000,
    isActive: true,
    canEditTransactions: role === 'employee' && input.canEditTransactions === true,
  };
  const { data: updatedProfile, error: profileError } = await adminClient
    .from('profiles')
    .update({
      email,
      name,
      name_ar: nameAr,
      role,
      hire_date: hireDate,
      petty_cash_limit: 3000,
      is_active: true,
      can_edit_transactions: employee.canEditTransactions,
      payload: employee,
      updated_at: new Date().toISOString(),
    })
    .eq('auth_user_id', created.user.id)
    .select('id')
    .maybeSingle();
  if (profileError || !updatedProfile) {
    console.error('The employee profile could not be updated after Auth account creation.', profileError);
    const { error: cleanupError } = await adminClient.auth.admin.deleteUser(created.user.id);
    if (cleanupError) {
      console.error('Unable to remove the incomplete employee Auth account.', cleanupError);
    }
    return respond(500, { error: 'The employee account was created but profile setup failed.' });
  }

  return respond(201, { employee });
});
