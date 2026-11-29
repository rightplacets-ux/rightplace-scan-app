import { supabase } from '@/lib/supabase';

export interface CredentialChanges {
  email?: string;
  password?: string;
}

interface CredentialUpdateResponse {
  userId: string;
  email: string;
}

export async function updateSupabaseCredentials(
  profileId: string,
  changes: CredentialChanges
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase is not configured; account credentials were not changed.');
  }
  if (!changes.email && !changes.password) {
    throw new Error('At least one account credential change is required.');
  }
  if (changes.password && changes.password.length < 8) {
    throw new Error('Password must contain at least 8 characters.');
  }

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  const currentUser = sessionData.session?.user;
  if (!currentUser) throw new Error('An active Supabase Auth session is required.');

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('auth_user_id')
    .eq('id', profileId)
    .maybeSingle();
  if (profileError) throw profileError;
  if (!profile?.auth_user_id) {
    throw new Error('The employee has no linked Supabase Auth account.');
  }

  if (profile.auth_user_id === currentUser.id) {
    const { data, error } = await supabase.auth.updateUser({
      ...(changes.email ? { email: changes.email } : {}),
      ...(changes.password ? { password: changes.password } : {}),
    });
    if (error) throw error;

    const { error: syncError } = await supabase.rpc('sync_current_profile_auth_id');
    if (syncError) throw syncError;
    return data.user?.email ?? currentUser.email ?? '';
  }

  const { data, error } = await supabase.functions.invoke<CredentialUpdateResponse>(
    'admin-update-employee-credentials',
    {
      body: {
        profileId,
        ...(changes.email ? { email: changes.email } : {}),
        ...(changes.password ? { password: changes.password } : {}),
      },
    }
  );
  if (error) throw error;
  if (!data?.userId || !data.email) {
    throw new Error('The credential service returned an invalid response.');
  }
  return data.email;
}
