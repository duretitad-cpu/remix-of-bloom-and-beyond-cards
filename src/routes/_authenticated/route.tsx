import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { supabase } from '@/integrations/supabase/client';

export const Route = createFileRoute('/_authenticated')({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user || data.user.email?.toLowerCase() !== 'home@ingida.com') throw redirect({ to: '/auth' });
    const role = await supabase.rpc('has_role', { _user_id: data.user.id, _role: 'admin' });
    if (role.error || role.data !== true) throw redirect({ to: '/auth' });
  },
  component: Outlet,
});
