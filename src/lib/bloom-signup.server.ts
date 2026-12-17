import { bloomReceiptSchema, bloomSignupPayload } from '@/lib/bloom-signup';
import { answersSchema } from '@/lib/cards';

// This app's publishable configuration; no privileged deployment credentials required.
const cloudUrl = 'https://c--9d404d4f-8b2b-459a-a051-29fe7d7b4cf9-prod.lovable.cloud';
const publishableKey = 'sb_publishable_WBKEPrsbeTHB56sdsXewqQ_Ju0lIKnq';

async function callPublicRpc(name: string, payload: unknown) {
  const response = await fetch(`${cloudUrl}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: publishableKey },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    console.error('Internal Bloom request failed', name, response.status);
    throw new Error('Your bloom could not be saved or restored. Please try again.');
  }
  return response.json();
}

export async function saveInternalBloomSignup(input: unknown, journey: string) {
  const payload = bloomSignupPayload(input);
  const receipt = await callPublicRpc('submit_internal_bloom', {
    p_name: payload._name, p_phone: payload._phone, p_flower: payload._flower,
    p_answers: answersSchema.parse((input as { answers: unknown }).answers),
    p_details: payload._answers, p_journey: journey,
  });
  return { saved: true as const, receipt: bloomReceiptSchema.parse(receipt) };
}

// A receipt grants access only to its own answers, never to contacts or a list of passes.
export async function readBloomReturnPass(receipt: string, journey: string) {
  const result = await callPublicRpc('restore_internal_bloom', { p_receipt: receipt, p_journey: journey });
  const answers = answersSchema.safeParse(result);
  return answers.success ? { answers: answers.data } : null;
}
