import { createFileRoute, Link, ClientOnly } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, ArrowLeft, Camera, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { questions, canUnlock, answersSchema, contactSchema, pageHead, flowers } from '@/lib/cards';
import { captureBloomSignup } from '@/lib/crm.functions';
import logo from '@/assets/ingida-logo.svg';
import { selectFlower } from '@/lib/flower-selection';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';

const ARCamera = lazy(() => import('@/components/ar-camera'));

export const Route = createFileRoute('/')({
  head: () =>
    pageHead(
      'See your flower',
      'Answer four questions, add your name and number, and watch your flower card bloom in augmented reality.'
    ),
  component: OpenCardExperience,
});

function OpenCardExperience() {
  const capture = useServerFn(captureBloomSignup);
  const signup = useMutation({ mutationFn: capture });
  const defaultCard = flowers[0]!;
  const [answers, setAnswers] = useState<number[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [step, setStep] = useState(0);
  const [unlocked, setUnlocked] = useState(false);
  const [camera, setCamera] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    try {
      const saved = sessionStorage.getItem('quiz:v2:home');
      if (saved) {
        const parsed = answersSchema.safeParse(JSON.parse(saved));
        if (parsed.success) {
          setAnswers(parsed.data);
          setStep(questions.length);
        }
      }
    } catch {
      // Session storage can be unavailable in private browsing modes.
    }
  }, []);

  function next() {
    if (selected === null) return;
    const updated = [...answers.slice(0, step), selected];
    setAnswers(updated);
    setSelected(null);
    setStep(step + 1);
    if (updated.length === questions.length) {
      try {
        sessionStorage.setItem('quiz:v2:home', JSON.stringify(updated));
      } catch {
        // The answers remain available in component state for this visit.
      }
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const contact = contactSchema.safeParse({ name, phone });
    if (!contact.success) {
      setError(contact.error.issues[0]?.message ?? 'Check your details.');
      return;
    }
    if (!canUnlock(answers, contact.data)) return;

    setBusy(true);
    setError('');

    try {
      await signup.mutateAsync({ data: { ...contact.data, answers } });
      setUnlocked(true);
    } catch {
      setError('We could not save your details. Please try again.');
      setBusy(false);
      return;
    }
    try {
      sessionStorage.removeItem('quiz:v2:home');
    } catch {
      // Storage is optional; the current quiz state remains in memory.
    }
    setBusy(false);
  }

  const question = questions[step];

  return (
    <main className="quiz-page light">
      <header className="quiz-header">
        <Link to="/" className="brand" aria-label="ingida home">
          <img src={logo} alt="INGIDA" className="quiz-logo" />
        </Link>
      </header>

      <div className="quiz-body">
        <span className="text-xs font-medium">ADEY ABEBA IN BLOOM</span>

        {step < questions.length && question ? (
          <>
            <div className="progress-track">
              {questions.map((_, i) => (
                <span key={i} className={`progress-piece ${i <= step ? 'done' : ''}`} />
              ))}
            </div>
            <p>Question {step + 1} of {questions.length}</p>
            <h1>{question.title}</h1>
            <div className="form-stack mb-6">
              {question.options.map((option, i) => (
                <Button
                  key={option}
                  variant="outline"
                  data-selected={selected === i}
                  className="quiz-option"
                  onClick={() => setSelected(i)}
                >
                  {option}
                </Button>
              ))}
            </div>
            <div className="flex justify-between">
              <Button
                variant="ghost"
                disabled={step === 0}
                onClick={() => {
                  setStep(step - 1);
                  setSelected(answers[step - 1] ?? null);
                }}
              >
                <ArrowLeft /> Back
              </Button>
              <Button variant="secondary" disabled={selected === null} onClick={next}>
                {step === questions.length - 1 ? 'Finish quiz' : 'Continue'}
                <ArrowRight />
              </Button>
            </div>
          </>
        ) : !unlocked ? (
          <>
            <h1>Almost there.</h1>
            <p className="mb-6">Add your name and number to unlock your flower.</p>
            <p className="mb-6 text-sm text-muted-foreground">
              Your details will be shared with INGIDA Rewards operators to manage this experience.
            </p>
            <form className="form-stack" onSubmit={(e) => void submit(e)}>
              <label className="field">
                Your name
                <input
                  required
                  maxLength={80}
                  autoComplete="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
              <label className="field">
                Phone number
                <input
                  required
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={20}
                  placeholder="+1 555 123 4567"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                />
              </label>
              {error && <p role="alert" className="form-error">{error}</p>}
              <Button type="submit" variant="secondary" disabled={busy}>
                {busy ? 'Submitting…' : 'Submit'}
                <ArrowRight />
              </Button>
            </form>
          </>
        ) : (
          <div className="flower-note">
            <div className="flex items-center gap-2 text-sm font-medium">
              <Sparkles className="size-4" /> Unlocked, {name.split(' ')[0]}
            </div>
            <h1>See your flower.</h1>
            <p>
              Tap below, allow camera access, then point your phone at the INGIDA artwork on your card.
              Your 3D flowers will bloom around it.
            </p>
            <Button className="w-full mt-5" onClick={() => setCamera(true)}>
              <Camera /> Open my camera
            </Button>
          </div>
        )}
      </div>

      {camera && (
        <ClientOnly>
          <Suspense fallback={<div className="camera-stage" />}>
            <ARCamera
              flower={selectFlower(answers)}
              target={defaultCard.target}
              artwork={defaultCard.image}
              onClose={() => setCamera(false)}
            />
          </Suspense>
        </ClientOnly>
      )}
    </main>
  );
}
