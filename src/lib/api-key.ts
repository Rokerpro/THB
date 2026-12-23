import Anthropic from "@anthropic-ai/sdk";
import { MODEL } from "./generate.ts";

// Long videos send up to 8 requests at once, which can pass the rate limit of a new account.
export const clientFor = (apiKey: string) => new Anthropic({ apiKey, maxRetries: 5 });

export type KeyProblem = "invalid-key" | "key-refused" | "claude-busy";

// Tries a user's key with a one-token request, so a bad key fails now and not minutes into the build.
export async function findKeyProblem(client: Anthropic): Promise<KeyProblem | null> {
  try {
    await client.messages.create(
      { model: MODEL, max_tokens: 1, messages: [{ role: "user", content: "Hi" }] },
      { timeout: 15_000, maxRetries: 1 },
    );
    return null;
  } catch (error) {
    if (error instanceof Anthropic.AuthenticationError) return "invalid-key";
    // The request itself is valid, so any other 4xx is about the account: no credit, or no access.
    if (error instanceof Anthropic.EnforcedSpendLimitReachedError) return "key-refused";
    if (error instanceof Anthropic.APIError && error.status >= 400 && error.status < 500 && error.status !== 429) {
      return "key-refused";
    }
    if (error instanceof Anthropic.APIError) return "claude-busy";
    throw error;
  }
}
