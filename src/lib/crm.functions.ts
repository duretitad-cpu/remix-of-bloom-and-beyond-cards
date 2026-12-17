import { createServerFn } from "@tanstack/react-start";
import { bloomSignupSchema } from "@/lib/bloom-signup";

export const captureBloomSignup = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => bloomSignupSchema.parse(input))
  .handler(async ({ data }) => {
    const { saveRewardsBloomSignup } = await import('@/lib/bloom-signup.server');
    return saveRewardsBloomSignup(data);
  });
