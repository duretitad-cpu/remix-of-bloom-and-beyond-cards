import { bloomSignupPayload } from '@/lib/bloom-signup';
import { answersSchema } from '@/lib/cards';

// Rewards project publishable configuration, not an admin credential.
const rewardsUrl = 'https://c--f74b00c8-2d1e-4eee-adda-e5346283e8b7-prod.lovable.cloud';
const rewardsPublishableKey = 'sb_publishable_1vN0FLJwfRhALDY7PZbIGA_mMJNrDxJ';

export async function saveRewardsBloomSignup(input: unknown) {
  const payload = bloomSignupPayload(input);
  const response = await fetch(`${rewardsUrl}/rest/v1/rpc/submit_bloom_signup`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: rewardsPublishableKey },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok || await response.json() !== true) {
    console.error('Rewards Bloom signup failed', response.status);
    throw new Error('Your signup could not be saved. Please try again.');
  }
  return { saved: true as const };
}

export async function createBloomReturnPass(answers: number[]) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const { data, error } = await supabaseAdmin.from('bloom_return_passes')
    .insert({ answers: answersSchema.parse(answers) }).select('id').single();
  if (error || !data) throw new Error('Your signup was saved, but your return pass could not be prepared. Please try again.');
  return data.id;
}

// The opaque receipt is the caller's capability. Never return contact details or list passes.
export async function readBloomReturnPass(receipt: string, journey: string) {
  const { supabaseAdmin } = await import('@/integrations/supabase/client.server');
  const result = journey === 'home'
    ? await supabaseAdmin.from('bloom_return_passes').select('answers').eq('id', receipt).maybeSingle()
    : await supabaseAdmin.from('card_unlocks').select('answers').eq('id', receipt).eq('batch_id', journey).maybeSingle();
  if (result.error) throw new Error('Your bloom could not be restored. Please try again.');
  const answers = answersSchema.safeParse(result.data?.answers);
  return answers.success ? { answers: answers.data } : null;
}