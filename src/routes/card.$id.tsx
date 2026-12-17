import { createFileRoute,ClientOnly } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { lazy,Suspense,useEffect,useState,type FormEvent } from 'react';
import { QuizEditorial } from '@/components/quiz-editorial';
import { supabase } from '@/integrations/supabase/client';
import { cardQuery } from '@/lib/card-queries';
import { questions,canUnlock,answersSchema,contactSchema,pageHead,flowers } from '@/lib/cards';
import { selectFlower } from '@/lib/flower-selection';
import { captureBloomSignup } from '@/lib/crm.functions';
import { useServerFn } from '@tanstack/react-start';
import { useMutation } from '@tanstack/react-query';
const ARCamera=lazy(()=>import('@/components/ar-camera'));
export const Route=createFileRoute('/card/$id')({head:()=>pageHead('See Your Flower','Answer four questions, add your name and number, and watch your flower card bloom in augmented reality.'),loader:({context,params})=>context.queryClient.ensureQueryData(cardQuery(params.id)),component:CardJourney});
function CardJourney(){const {id}=Route.useParams();const {data:batch}=useSuspenseQuery(cardQuery(id));const [answers,setAnswers]=useState<number[]>([]);const [step,setStep]=useState(0);const [unlocked,setUnlocked]=useState(false);const [camera,setCamera]=useState(false);const [name,setName]=useState('');const [phone,setPhone]=useState('');const [error,setError]=useState('');const [busy,setBusy]=useState(false);
 const capture=useServerFn(captureBloomSignup);const signup=useMutation({mutationFn:capture});
 useEffect(()=>{try{const saved=sessionStorage.getItem(`quiz:v2:${id}`);if(saved){const parsed=answersSchema.safeParse(JSON.parse(saved));if(parsed.success){setAnswers(parsed.data);setStep(questions.length);}}}catch{/* Ignore expired or invalid quiz data. */}},[id]);
 function next(answer:number){const updated=[...answers.slice(0,step),answer];setAnswers(updated);setStep(step+1);if(updated.length===questions.length){try{sessionStorage.setItem(`quiz:v2:${id}`,JSON.stringify(updated));}catch{/* Answers stay in memory. */}}}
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
 return <QuizEditorial step={step} answers={answers} unlocked={unlocked} name={name} phone={phone}
  error={error} busy={busy} available={Boolean(batch)} cameraReady={Boolean(batch?.target_url)}
  onAnswer={next} onBack={()=>setStep(Math.max(0,step-1))} onName={setName} onPhone={setPhone}
  onSubmit={e=>void submit(e)} onCamera={()=>setCamera(true)}>
 {camera&&batch?.target_url&&<ClientOnly><Suspense fallback={<div className="camera-stage"/>}><ARCamera flower={selectFlower(answers)} target={batch.target_url} artwork={batch.image_url??flowers[0]!.image} onClose={()=>setCamera(false)}/></Suspense></ClientOnly>}</QuizEditorial>;
}
