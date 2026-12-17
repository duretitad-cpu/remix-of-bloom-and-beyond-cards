import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { checkCrmAccess } from '@/lib/crm-access.functions';

export const Route = createFileRoute('/_authenticated')({
  ssr: false,
  beforeLoad: async () => {
    const access = await checkCrmAccess();
    if (!access.ok) throw redirect({ to: '/auth' });
  },
  component: Outlet,
});
