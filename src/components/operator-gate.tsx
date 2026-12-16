import type { ReactNode } from 'react';
import type { User } from '@supabase/supabase-js';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { LogOut } from 'lucide-react';
import { AuthForm } from '@/components/auth-form';
import { useAccount } from '@/components/auth-provider';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { operatorQuery } from '@/lib/card-queries';

function AccessScreen({ children }: { children: ReactNode }) {
  return (
    <main className="quiz-page">
      <header className="quiz-header">
        <Link to="/" className="brand" aria-label="ingida workspace home">ingida<span className="brand-period">.</span></Link>
      </header>
      <div className="quiz-body">{children}</div>
    </main>
  );
}

export function OperatorGate({ children }: { children: (user: User) => ReactNode }) {
  const { user, loading } = useAccount();
  const queryClient = useQueryClient();
  const operator = useQuery({ ...operatorQuery(user?.id ?? ''), enabled: Boolean(user) });

  async function signOut() {
    await supabase.auth.signOut();
    queryClient.clear();
  }

  if (loading) {
    return <AccessScreen><p role="status">Opening the private workspace…</p></AccessScreen>;
  }

  if (!user) {
    return (
      <AccessScreen>
        <span className="text-xs font-medium text-primary">PRIVATE WORKSPACE</span>
        <h1>Operator sign in.</h1>
        <p className="mb-8">Manage card batches, download QR codes, and prepare AR artwork.</p>
        <AuthForm />
      </AccessScreen>
    );
  }

  if (operator.isPending) {
    return <AccessScreen><p role="status">Checking operator access…</p></AccessScreen>;
  }

  if (operator.data !== true) {
    return (
      <AccessScreen>
        <span className="text-xs font-medium text-primary">PRIVATE WORKSPACE</span>
        <h1>Operator access required.</h1>
        <p className="mb-6">This email is signed in, but it has not been approved as the workspace operator.</p>
        {operator.isError && <p className="form-error" role="alert">Access could not be checked. Please try again.</p>}
        <div className="flex flex-wrap gap-2">
          {operator.isError && <Button onClick={() => void operator.refetch()}>Try again</Button>}
          <Button variant="outline" onClick={() => void signOut()}><LogOut />Sign out</Button>
        </div>
      </AccessScreen>
    );
  }

  return children(user);
}
