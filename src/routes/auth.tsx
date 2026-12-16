import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { Flower2 } from 'lucide-react';
import { AuthForm } from '@/components/auth-form';
import { pageHead } from '@/lib/cards';

export const Route = createFileRoute('/auth')({
  head: () => pageHead('Operator sign in', 'Sign in with the approved operator email and password to manage INGIDA card batches.'),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  return (
    <main className="quiz-page">
      <header className="quiz-header"><Link to="/" className="brand"><Flower2 className="brand-mark" />INGIDA</Link></header>
      <div className="quiz-body">
        <span className="text-xs text-primary">PRIVATE OPERATOR WORKSPACE</span>
        <h1>Welcome back.</h1>
        <p className="mb-8">Sign in with the approved operator email and password.</p>
        <AuthForm onSuccess={() => void navigate({ to: '/' })} />
      </div>
    </main>
  );
}
