import { createServerFn } from "@tanstack/react-start";
import { contactSchema } from "@/lib/cards";

export const captureBloomSignup = createServerFn({ method: "POST" })
  .validator((input: unknown) => contactSchema.parse(input))
  .handler(async ({ data }) => {
    const response = await fetch("https://www.ingida.com/api/bloom-signup", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      console.error("Bloom CRM sync failed", response.status);
      throw new Error("Your signup could not be saved. Please try again.");
    }
    return { saved: true };
  });
