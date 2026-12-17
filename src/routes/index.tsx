import { createFileRoute, ClientOnly } from '@tanstack/react-router';
import { lazy, Suspense, useEffect, useState, type FormEvent } from 'react';
import { QuizEditorial } from '@/components/quiz-editorial';
import { questions, canUnlock, answersSchema, contactSchema, pageHead, flowers } from '@/lib/cards';
import { captureBloomSignup, restoreBloomSignup } from '@/lib/crm.functions';
import { bloomReceiptSchema } from '@/lib/bloom-signup';
import { selectFlower } from '@/lib/flower-selection';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';

const ARCamera = lazy(() => import('@/components/ar-camera'));

export const Route = createFileRoute('/')({
  head: () =>
    pageHead(
      'See Your Flower',
      'Answer four questions, add your name and number, and watch your flower card bloom in augmented reality.'
    ),
  component: OpenCardExperience,
});

function OpenCardExperience() {
  const capture = useServerFn(captureBloomSignup);
  const signup = useMutation({ mutationFn: capture });
  const restore = useServerFn(restoreBloomSignup);
  const defaultCard = flowers[0]!;
  const [answers, setAnswers] = useState<number[]>([]);
  const [step, setStep] = useState(0);
  const [unlocked, setUnlocked] = useState(false);
  const [camera, setCamera] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [restoring, setRestoring] = useState(true);
  const [restoreAttempt, setRestoreAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setRestoring(true);
    setError('');
    let receipt: string | null = null;
    try { receipt = localStorage.getItem('bloom:return:home'); } catch { /* Storage is optional. */ }
    if (receipt && !bloomReceiptSchema.safeParse(receipt).success) {
      try { localStorage.removeItem('bloom:return:home'); } catch { /* Storage is optional. */ }
      receipt = null;
    }
    if (receipt) {
      void restore({ data: { receipt, journey: 'home' } }).then(result => {
        if (!active) return;
        if (result) {
          setAnswers(result.answers);
          setStep(questions.length);
          setUnlocked(true);
        } else {
          try { localStorage.removeItem('bloom:return:home'); } catch { /* Storage is optional. */ }
        }
        setRestoring(false);
      }).catch(() => { if (active) setError('We could not restore your bloom. Please try again.'); });
      return () => { active = false; };
    }
    try {
      const saved = sessionStorage.getItem('quiz:v3:home');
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
    setRestoring(false);
    return () => { active = false; };
  }, [restoreAttempt]);

  function next(answer: number) {
    const updated = [...answers.slice(0, step), answer];
    setAnswers(updated);
    setStep(step + 1);
    if (updated.length === questions.length) {
      try {
        sessionStorage.setItem('quiz:v3:home', JSON.stringify(updated));
      } catch {
        // The answers remain available in component state for this visit.
      }
    }
  }

  async function submit(e: FormEvent) {
    e.preventDefault();
    const fields = new FormData(e.currentTarget as HTMLFormElement);
    const contact = contactSchema.safeParse({ name: fields.get('name'), phone: fields.get('tel') });
    if (!contact.success) {
      setError(contact.error.issues[0]?.message ?? 'Check your details.');
      return;
    }
    if (!canUnlock(answers, contact.data)) return;

    setBusy(true);
    setError('');

    try {
      const result = await signup.mutateAsync({ data: { ...contact.data, answers, journey: 'home' } });
      try { if (result.receipt) localStorage.setItem('bloom:return:home', result.receipt); } catch { /* Current visit stays unlocked. */ }
      setUnlocked(true);
    } catch {
      setError('We could not save your details. Please try again.');
      setBusy(false);
      return;
    }
    try {
      sessionStorage.removeItem('quiz:v3:home');
    } catch {
      // Storage is optional; the current quiz state remains in memory.
    }
    setBusy(false);
  }

  return (
    <QuizEditorial step={step} answers={answers} unlocked={unlocked} name={name} phone={phone}
      error={error} busy={busy} restoring={restoring} onRetryRestore={() => setRestoreAttempt(v => v + 1)} onAnswer={next} onBack={() => setStep(Math.max(0, step - 1))}
      onName={setName} onPhone={setPhone} onSubmit={e => void submit(e)} onCamera={() => setCamera(true)}>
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
    </QuizEditorial>
  );
}
