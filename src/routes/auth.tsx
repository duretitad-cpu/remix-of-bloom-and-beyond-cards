import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import logo from '@/assets/ingida-logo.svg';
import { AuthForm } from '@/components/auth-form';
import { pageHead } from '@/lib/cards';

export const Route = createFileRoute('/auth')({
  head: () => pageHead('CRM sign in', 'Private owner sign in to the INGIDA Bloom contact CRM.'),
  component: AuthPage,
});

function AuthPage() {
  const navigate = useNavigate();
  return (
    <main className="quiz-page">
      <header className="quiz-header"><Link to="/" className="brand" aria-label="INGIDA Home"><img src={logo} alt="INGIDA" className="quiz-logo" width={138} height={52} fetchPriority="high" /></Link></header>
      <div className="quiz-body">
        <span className="text-xs text-primary">PRIVATE BLOOM CRM</span>
        <h1>Welcome back.</h1>
        <p className="mb-8">Your Bloom contacts, all in one place.</p>
        <AuthForm onSuccess={() => void navigate({ to: '/crm' })} />
      </div>
    </main>
  );
}
