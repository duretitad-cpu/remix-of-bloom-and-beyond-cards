import { z } from 'zod';
import ingidaArtwork from '@/assets/ingida-classic-card.jpeg.asset.json';
import ingidaTarget from '@/assets/ingida-classic-card.mind.asset.json';
import type { Database } from '@/integrations/supabase/types';
export type Batch = Database['public']['Tables']['card_batches']['Row'];
export const flowers = [{name:'INGIDA in Bloom',image:ingidaArtwork.url,target:ingidaTarget.url}];
export const questions = [
 {title:'Which flower feels most like you?',options:['A bright sunflower','A classic rose','A curious wildflower','A quiet orchid']},
 {title:'Where would you plant your dream garden?',options:['On a sunny balcony','In a peaceful courtyard','In an open meadow','Anywhere with a little space']},
 {title:'What do flowers mean to you?',options:['A little everyday joy','A way to show love','A connection to nature','A fresh beginning']},
 {title:'Pick your favorite time to be outdoors.',options:['Early morning','A sunny afternoon','Golden hour','Under the stars']},
 {title:'What would you like to grow more of?',options:['Creativity','Connection','Calm','Adventure']},
];
export const answersSchema = z.array(z.number().int().min(0).max(3)).length(5);
export const contactSchema = z.object({name:z.string().trim().min(1,'Enter your name').max(80),phone:z.string().trim().regex(/^\+?[0-9 ()-]{7,20}$/,'Enter a valid phone number')});
export function canUnlock(answers:unknown, contact:unknown) { return answersSchema.safeParse(answers).success && contactSchema.safeParse(contact).success; }
const optionalHttps = z.string().trim().refine(v=>!v || /^https:\/\//.test(v),'Use a full HTTPS URL');
export const batchSchema = z.object({name:z.string().trim().min(1).max(80),flower:z.string().min(1).max(80),image_url:z.string().min(1).max(1999),quantity:z.coerce.number().int().min(1).max(10000),target_url:optionalHttps,overlay_url:optionalHttps});
export function cardUrl(origin:string,id:string) { return `${origin}/card/${encodeURIComponent(id)}`; }
export function pageHead(title:string,description:string) { return {meta:[{title:`${title} · ingida`},{name:'description',content:description},{property:'og:title',content:`${title} · ingida`},{property:'og:description',content:description},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}; }
