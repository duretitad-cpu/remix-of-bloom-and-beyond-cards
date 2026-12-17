import type { FormEvent, ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Camera } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { questions } from '@/lib/cards';
import logo from '@/assets/ingida-logo.svg';
import amharic from '@/assets/addis-abebochi.svg.asset.json';
import dineIcon from '@/assets/ingida-dining-symbol.svg.asset.json';
import accessIcon from '@/assets/ingida-access-symbol.svg.asset.json';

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
  available = true, cameraReady = true, onAnswer, onBack, onName, onPhone,
  onSubmit, onCamera, children }: QuizEditorialProps) {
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
        {!available ? <><h1>Card Not Available</h1><p>This card is not published, or its link has expired.</p></> :
          step < questions.length && question ? <>
            <div className="quiz-progress-row">
              <p className="quiz-step">Question {step + 1} of {questions.length}</p>
              <div className="progress-track" role="progressbar" aria-label="Quiz Progress" aria-valuemin={0} aria-valuemax={questions.length} aria-valuenow={step}>
                {questions.map((_, i) => <span key={i} className={`progress-piece ${i <= step ? 'done' : ''}`} />)}
              </div>
            </div>
            {(step === 0 || step === 3) && <div className="quiz-question-icon" aria-hidden="true"><img src={step === 0 ? dineIcon.url : accessIcon.url} alt="" width={40} height={40} fetchPriority="high" /></div>}
            <h1 className="quiz-title-case quiz-question-title">{editorialWords(question.title)}</h1>
            <p className="quiz-intro">A Little About You. A Bloom of Your Own.</p>
            <div className="form-stack quiz-options">
              {question.options.map((option, i) => <Button key={option} className="quiz-option quiz-title-case" aria-pressed={answers[step] === i} onClick={() => onAnswer(i)}>{option}<ArrowRight aria-hidden="true" /></Button>)}
            </div>
            <Button variant="ghost" className="quiz-back" disabled={step === 0} onClick={onBack}><ArrowLeft />Back</Button>
          </> : !unlocked ? <>
            <p className="quiz-step">One Last Detail</p>
            <h1>It’s Your Time to Bloom!</h1>
            <p className="quiz-welcome">Welcome to Addis Connect.</p>
            <p className="quiz-intro">{editorialWords('Sign Up for INGIDA Alerts and Bring Your Native Flowers to Bloom. Discover the INGIDA Sign in AR, Too.')}</p>
            <form className="form-stack quiz-contact" onSubmit={onSubmit}>
              <label className="field">Your Name<input required maxLength={80} autoComplete="name" value={name} onChange={e => onName(e.target.value)} /></label>
              <label className="field">Phone Number<input required type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="+251 911 123 456" value={phone} onChange={e => onPhone(e.target.value)} /></label>
              {error && <p role="alert" className="form-error">{error}</p>}
              <Button type="submit" disabled={busy}>{busy ? 'Submitting…' : 'Sign Up & Bloom'}<ArrowRight /></Button>
            </form>
            <Button variant="ghost" className="quiz-back" disabled={busy} onClick={onBack}><ArrowLeft />Back</Button>
          </> : <div className="flower-note">
            <h1 className="quiz-bloom-icon"><img src={amharic.url} alt="Addis Abebochi" lang="am" width={163} height={113} /></h1>
            <ol className="quiz-instructions" aria-label="Camera Steps"><li>Open Camera</li><li>Allow Access</li><li>Scan Card</li></ol>
            {cameraReady ? <div className="quiz-camera-action"><Button className="quiz-camera-open" aria-label="Open My Camera" onClick={onCamera}><Camera /></Button><span>Open My Camera</span></div> : <p>Your card’s AR experience is being prepared.</p>}
            <aside className="quiz-poster-note"><h2>Discover INGIDA</h2><p>Try the Poster AR, Too.<br />Point the same camera at the INGIDA poster.</p></aside>
          </div>}
        <footer className="quiz-footer">Made in Addis Ababa · <a href="https://ingida.com">ingida.com</a></footer>
      </div>
      {children}
    </main>
  );
}