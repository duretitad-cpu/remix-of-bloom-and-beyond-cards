import { z } from 'zod';
import ingidaArtwork from '@/assets/ingida-classic-card.jpeg.asset.json';
import ingidaTarget from '@/assets/ingida-classic-card.mind.asset.json';
import type { Database } from '@/integrations/supabase/types';
export type Batch = Database['public']['Tables']['card_batches']['Row'];
export const flowers = [{name:'INGIDA in Bloom',image:ingidaArtwork.url,target:ingidaTarget.url}];
export const questions = [
 {title:'Where do you spend the most?',options:['Dine','Travel','Access','Shop']},
 {title:'How much do you spend on that monthly?',options:['Under 5,000 ETB','5,000–14,999 ETB','15,000–29,999 ETB','30,000 ETB or more']},
 {title:'If you could earn on your spending, where would you like to?',options:['Transport & fuel','Groceries & essentials','Dining & cafés','Travel & stays']},
 {title:'Where would you like to redeem?',options:['Fuel & transport','Dining & drinks','Delivery & shopping','Events & experiences']},
];
export const answersSchema = z.array(z.number().int().min(0).max(3)).length(4);
export const contactSchema = z.object({name:z.string().trim().min(1,'Enter your name').max(80),phone:z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/,'Enter a valid phone number')});
export function canUnlock(answers:unknown, contact:unknown) { return answersSchema.safeParse(answers).success && contactSchema.safeParse(contact).success; }
const optionalHttps = z.string().trim().refine(v=>!v || /^https:\/\//.test(v),'Use a full HTTPS URL');
export const batchSchema = z.object({name:z.string().trim().min(1).max(80),flower:z.string().min(1).max(80),image_url:z.string().min(1).max(1999),quantity:z.coerce.number().int().min(1).max(10000),target_url:optionalHttps,overlay_url:optionalHttps});
export function cardUrl(origin:string,id:string) { return `${origin}/card/${encodeURIComponent(id)}`; }
export function pageHead(title:string,description:string) { return {meta:[{title:`${title} · ingida`},{name:'description',content:description},{property:'og:title',content:`${title} · ingida`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}; }
