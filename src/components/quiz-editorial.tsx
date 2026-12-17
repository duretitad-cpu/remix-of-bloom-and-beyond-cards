import type { FormEvent, ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Camera, Instagram, Linkedin, Music2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { questions } from '@/lib/cards';
import logo from '@/assets/ingida-logo.svg';
import { AccessSymbol, AmharicBloom, DiningSymbol } from '@/components/quiz-artwork';

type QuizEditorialProps = {
  step: number;
  answers: number[];
  unlocked: boolean;
  name: string;
  phone: string;
  error: string;
  busy: boolean;
  available?: boolean;
  cameraReady?: boolean;
  restoring?: boolean;
  onRetryRestore?: () => void;
  onAnswer: (answer: number) => void;
  onBack: () => void;
  onName: (name: string) => void;
  onPhone: (phone: string) => void;
  onSubmit: (event: FormEvent) => void;
  onCamera: () => void;
  children?: ReactNode;
};

function editorialWords(text: string) {
  return text.split(/(spend(?:ing)?|earn(?:ing)?|redeem|alerts)/gi).map((part, index) =>
    /^(spend(?:ing)?|earn(?:ing)?|redeem|alerts)$/i.test(part)
      ? <em className="quiz-gold-word" key={index}>{part}</em>
      : part
  );
}

/** Presentation only: each journey retains its own CRM and AR verification. */
export function QuizEditorial({ step, answers, unlocked, name, phone, error, busy,
  available = true, cameraReady = true, restoring = false, onAnswer, onBack, onName, onPhone,
  onSubmit, onCamera, onRetryRestore, children }: QuizEditorialProps) {
  const question = questions[step];
  return (
    <main className="quiz-page light">
      <header className="quiz-header">
        <a href="https://ingida.com" className="brand" aria-label="INGIDA Website">
          <img src={logo} alt="INGIDA" className="quiz-logo" width={138} height={52} />
        </a>
        <span className="quiz-moment">#MyINGIDAMoment</span>
      </header>
      <div className="quiz-body">
        {restoring ? <>{error ? <><p role="alert" className="form-error">{error}</p><Button onClick={onRetryRestore}>Try Again</Button></> : <p role="status">Preparing Your Bloom…</p>}</> : !available ? <><h1>Card Not Available</h1><p>This card is not published, or its link has expired.</p></> :
          step < questions.length && question ? <>
            <div className="quiz-progress-row">
              <p className="quiz-step">Question {step + 1} of {questions.length}</p>
              <div className="progress-track" role="progressbar" aria-label="Quiz Progress" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={step}>
                {questions.map((_, i) => <span key={i} className={`progress-piece ${i <= step ? 'done' : ''}`} />)}
              </div>
            </div>
            {(step === 0 || step === 3) && <div className="quiz-question-icon" aria-hidden="true">{step === 0 ? <DiningSymbol /> : <AccessSymbol />}</div>}
            <h1 className="quiz-title-case quiz-question-title">{editorialWords(question.title)}</h1>
            <p className="quiz-intro">A Little About You. A Bloom of Your Own.</p>
            <div className="form-stack quiz-options">
              {question.options.map((option, i) => <Button key={option} className="quiz-option quiz-title-case" aria-pressed={answers[step] === i} onClick={() => onAnswer(i)}>{option}</Button>)}
            </div>
            <Button variant="ghost" className="quiz-back" disabled={step === 0} onClick={onBack}>Back</Button>
          </> : !unlocked ? <>
            <p className="quiz-step">One Last Detail</p>
            <h1>It’s Your Time to Bloom!</h1>
            <p className="quiz-welcome">Welcome to Addis Connect.</p>
            <p className="quiz-intro">{editorialWords('Sign Up for INGIDA Alerts and Bring Your Native Flowers to Bloom. Discover the INGIDA Sign in AR, Too.')}</p>
            <form className="form-stack quiz-contact" autoComplete="on" onSubmit={onSubmit}>
              <label className="field" htmlFor="bloom-name">Your Name<input id="bloom-name" name="name" required maxLength={80} autoComplete="name" value={name} onInput={e => onName(e.currentTarget.value)} onChange={e => onName(e.target.value)} /></label>
              <label className="field" htmlFor="bloom-phone">Phone Number<input id="bloom-phone" name="tel" required type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="+251 911 123 456" value={phone} onInput={e => onPhone(e.currentTarget.value)} onChange={e => onPhone(e.target.value)} /></label>
              {error && <p role="alert" className="form-error">{error}</p>}
              <Button type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Sign Up & Bloom'}</Button>
            </form>
            <Button variant="ghost" className="quiz-back" disabled={busy} onClick={onBack}>Back</Button>
          </> : <div className="flower-note">
            <h1 className="quiz-bloom-icon"><AmharicBloom /></h1>
            <ol className="quiz-instructions" aria-label="How to Bloom"><li>Open Camera</li><li>Point at Your Card</li><li>Watch It Bloom</li></ol>
            {cameraReady ? <div className="quiz-camera-action"><Button className="quiz-camera-open" aria-label="Open My Camera" onClick={onCamera}><Camera /></Button><span>Open My Camera</span></div> : <p>Your card’s AR experience is being prepared.</p>}
            <aside className="quiz-poster-note"><h2>Discover INGIDA</h2><p>Try the Poster AR, Too.<br />Point the same camera at the INGIDA poster.</p></aside>
            <nav className="quiz-socials" aria-label="INGIDA Socials">
              <a href="https://instagram.com/ingida.bet" target="_blank" rel="noopener noreferrer" aria-label="Open INGIDA on Instagram" title="Instagram"><Instagram aria-hidden="true" /></a>
              <a href="https://www.tiktok.com/@ingida.bet" target="_blank" rel="noopener noreferrer" aria-label="Open INGIDA on TikTok" title="TikTok"><Music2 aria-hidden="true" /></a>
              <a href="https://www.linkedin.com/company/ingida" target="_blank" rel="noopener noreferrer" aria-label="Open INGIDA on LinkedIn" title="LinkedIn"><Linkedin aria-hidden="true" /></a>
            </nav>
          </div>}
        <footer className="quiz-footer"><Link to="/auth">Made in Addis Ababa</Link> · <a href="https://ingida.com">ingida.com</a></footer>
      </div>
      {children}
    </main>
  );
}