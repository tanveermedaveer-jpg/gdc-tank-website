import { supabase, getSupabaseConfigError } from './supabase';

const getAuthorizedSession = async (session) => {
  if (!session?.user) return null;
  const { data: profile, error } = await supabase.from('profiles').select('role,full_name').eq('id', session.user.id).maybeSingle();
  if (error) throw error;
  if (!profile || !['admin', 'staff'].includes(profile.role)) return null;
  return { user: { id: session.user.id, email: session.user.email, full_name: profile.full_name, role: profile.role } };
};

export const isLocalAdminConfigured = () => false;
export const signInAdmin = async (email, password) => {
  const configError = getSupabaseConfigError();
  if (configError) throw new Error(configError);
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
  if (error) throw error;
  const authorized = await getAuthorizedSession(data.session);
  if (!authorized) {
    await supabase.auth.signOut();
    throw new Error('This account does not have an admin or staff profile.');
  }
  return authorized.user;
};
export const getAdminSession = async () => getAuthorizedSession((await supabase.auth.getSession()).data.session);
export const subscribeAuthState = (callback) => {
  let active = true;
  const subscription = supabase.auth.onAuthStateChange((_event, session) => {
    // Defer Supabase queries until after the auth callback has completed.
    Promise.resolve().then(() => getAuthorizedSession(session)).then((value) => { if (active) callback(value); }).catch(() => { if (active) callback(null); });
  }).data.subscription;
  return () => { active = false; subscription.unsubscribe(); };
};
export const signOutLocalAdmin = async () => {
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
};
