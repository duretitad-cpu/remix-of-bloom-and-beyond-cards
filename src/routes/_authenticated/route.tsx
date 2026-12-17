import { createFileRoute, Outlet, redirect } from '@tanstack/react-router';
import { hasCrmAccess } from '@/lib/crm-client';

export const Route = createFileRoute('/_authenticated')({
  ssr: false,
  beforeLoad: async () => {
    // Browser-only (ssr: false): the database confirms the owner's sign-in before the CRM opens.
    if (!(await hasCrmAccess())) throw redirect({ to: '/auth' });
  },
  component: Outlet,
});
