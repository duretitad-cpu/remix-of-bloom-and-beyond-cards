import { createServerFn } from "@tanstack/react-start";
import { contactSchema } from "@/lib/cards";

export const captureBloomSignup = createServerFn({ method: "POST" })
  .validator((input: unknown) => contactSchema.parse(input))
  .handler(async ({ data }) => {
    const endpoint = process.env["BLOOM_CRM_ENDPOINT"];
    const token = process.env["BLOOM_CRM_SYNC_TOKEN"];

    if (!endpoint || !token) {
      console.error("Bloom CRM sync is not configured");
      throw new Error("Your signup could not be saved. Please try again later.");
    }

    let url: URL;
    try {
      url = new URL(endpoint);
    } catch {
      throw new Error("Bloom CRM sync endpoint is invalid.");
    }
    if (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1") {
      throw new Error("Bloom CRM sync endpoint must use HTTPS.");
    }

    const response = await fetch(url, {
      method: "POST",
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
      },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      console.error("Bloom CRM sync failed", response.status);
      throw new Error("Your signup could not be saved. Please try again.");
    }
    return { saved: true };
  });
