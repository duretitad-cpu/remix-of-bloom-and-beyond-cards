import { createServerFn } from "@tanstack/react-start";
import { bloomSignupSchema } from "@/lib/bloom-signup";
import { z } from 'zod';

export const captureBloomSignup = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => bloomSignupSchema.extend({ journey: z.string().default('home') }).parse(input))
  .handler(async ({ data }) => {
    const { saveRewardsBloomSignup } = await import('@/lib/bloom-signup.server');
    await saveRewardsBloomSignup(data);
    if (data.journey !== 'home') return { saved: true as const, receipt: null };
    const { createBloomReturnPass } = await import('@/lib/bloom-signup.server');
    return { saved: true as const, receipt: await createBloomReturnPass(data.answers) };
  });

export const restoreBloomSignup = createServerFn({ method: 'POST' })
  .inputValidator((input: unknown) => z.object({ receipt: z.uuid(), journey: z.union([z.literal('home'), z.uuid()]) }).parse(input))
  .handler(async ({ data }) => {
    const { readBloomReturnPass } = await import('@/lib/bloom-signup.server');
    return readBloomReturnPass(data.receipt, data.journey);
  });
