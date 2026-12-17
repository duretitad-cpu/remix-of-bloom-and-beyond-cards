import { bloomSignupPayload } from '@/lib/bloom-signup';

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