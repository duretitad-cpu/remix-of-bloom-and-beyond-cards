import { createFileRoute,Link,ClientOnly } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { lazy,Suspense,useEffect,useState,type FormEvent } from 'react';
import { ArrowRight,ArrowLeft,Camera,Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { cardQuery } from '@/lib/card-queries';
import { questions,canUnlock,answersSchema,contactSchema,pageHead,flowers } from '@/lib/cards';
import logo from '@/assets/ingida-logo.svg';
import { selectFlower } from '@/lib/flower-selection';
import { captureBloomSignup } from '@/lib/crm.functions';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
const ARCamera=lazy(()=>import('@/components/ar-camera'));
export const Route=createFileRoute('/card/$id')({head:()=>pageHead('See your flower','Answer four questions, add your name and number, and watch your flower card bloom in augmented reality.'),loader:({context,params})=>context.queryClient.ensureQueryData(cardQuery(params.id)),component:CardJourney});
function CardJourney(){const {id}=Route.useParams();const {data:batch}=useSuspenseQuery(cardQuery(id));const [answers,setAnswers]=useState<number[]>([]);const [selected,setSelected]=useState<number|null>(null);const [step,setStep]=useState(0);const [unlocked,setUnlocked]=useState(false);const [camera,setCamera]=useState(false);const [name,setName]=useState('');const [phone,setPhone]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
 const capture=useServerFn(captureBloomSignup);const signup=useMutation({mutationFn:capture});
 useEffect(()=>{try{const saved=sessionStorage.getItem(`quiz:v2:${id}`);if(saved){const parsed=answersSchema.safeParse(JSON.parse(saved));if(parsed.success){setAnswers(parsed.data);setStep(questions.length);}}}catch{/* Ignore expired or invalid quiz data. */}},[id]);
 function next(){if(selected===null)return;const updated=[...answers.slice(0,step),selected];setAnswers(updated);setSelected(null);setStep(step+1);if(updated.length===questions.length)sessionStorage.setItem(`quiz:v2:${id}`,JSON.stringify(updated));}
 async function submit(e:FormEvent){
  e.preventDefault();
  const contact=contactSchema.safeParse({name,phone});
  if(!contact.success){setError(contact.error.issues[0]?.message??'Check your details.');return;}
  if(!canUnlock(answers,contact.data))return;
  setBusy(true);
  setError('');
  try{
   await signup.mutateAsync({data:{...contact.data,answers}});
  }catch{
   setBusy(false);
   setError('We could not save your details. Please try again.');
   return;
  }
  const {data:unlockId,error}=await supabase.rpc('unlock_card',{p_batch:id,p_name:contact.data.name,p_phone:contact.data.phone,p_answers:answers});
  if(error||!unlockId){
   setBusy(false);
   setError('We could not unlock your flower. Your signup was saved; please try again.');
   return;
  }
  const {data:ok}=await supabase.rpc('has_card_unlock',{p_id:unlockId,p_batch:id});
  setBusy(false);
  if(ok){setUnlocked(true);sessionStorage.removeItem(`quiz:v2:${id}`);}
  else setError('Your answers could not be verified. Please try again.');
 }
 const question=questions[step];
 return <main className="quiz-page light"><header className="quiz-header"><Link to="/" className="brand" aria-label="ingida home"><img src={logo} alt="INGIDA" className="quiz-logo"/></Link></header><div className="quiz-body">{!batch?<><h1>Card not available</h1><p>This card has not been published, or its link has expired.</p></>:<><span className="text-xs font-medium">{batch.name.toUpperCase()}</span>{step<questions.length&&question?<><div className="progress-track">{questions.map((_,i)=><span key={i} className={`progress-piece ${i<=step?'done':''}`}/>)}</div><p>Question {step+1} of {questions.length}</p><h1>{question.title}</h1><div className="form-stack mb-6">{question.options.map((option,i)=><Button key={option} variant="outline" data-selected={selected===i} className="quiz-option" onClick={()=>setSelected(i)}>{option}</Button>)}</div><div className="flex justify-between"><Button variant="ghost" disabled={step===0} onClick={()=>{setStep(step-1);setSelected(answers[step-1]??null);}}><ArrowLeft/>Back</Button><Button variant="secondary" disabled={selected===null} onClick={next}>{step===questions.length-1?'Finish quiz':'Continue'}<ArrowRight/></Button></div></>:!unlocked?<><h1>Almost there.</h1><p className="mb-6">Add your name and number to unlock your flower.</p><p className="mb-6 text-sm text-muted-foreground">Your details will be shared with INGIDA Rewards operators to manage this experience.</p><form className="form-stack" onSubmit={e=>void submit(e)}><label className="field">Your name<input required maxLength={80} autoComplete="name" value={name} onChange={e=>setName(e.target.value)}/></label><label className="field">Phone number<input required type="tel" inputMode="tel" autoComplete="tel" maxLength={20} placeholder="+1 555 123 4567" value={phone} onChange={e=>setPhone(e.target.value)}/></label>{error&&<p role="alert" className="form-error">{error}</p>}<Button type="submit" variant="secondary" disabled={busy}>{busy?'Submitting…':'Submit'}<ArrowRight/></Button></form></>:<div className="flower-note"><div className="flex items-center gap-2 text-sm font-medium"><Sparkles className="size-4"/>Unlocked, {name.split(' ')[0]}</div><h1>See your flower.</h1><p>Tap below, allow camera access, then point your phone at the INGIDA artwork on your card. Your 3D flowers will bloom around it.</p>{batch.target_url?<Button className="w-full mt-5" onClick={()=>setCamera(true)}><Camera/>Open my camera</Button>:<p>The AR artwork for this card is still being prepared.</p>}</div>}</>}</div>{camera&&batch?.target_url&&<ClientOnly><Suspense fallback={<div className="camera-stage"/>}><ARCamera flower={selectFlower(answers)} target={batch.target_url} artwork={batch.image_url??flowers[0]!.image} onClose={()=>setCamera(false)}/></Suspense></ClientOnly>}</main>;
}
