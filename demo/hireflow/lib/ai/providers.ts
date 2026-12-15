import { Mistral } from "@mistralai/mistralai";
import OpenAI from "openai";

/**
 * Model providers.
 *
 * - Mistral (La Plateforme, EU endpoint): chat, job-ad wording, transcription.
 *   Covered by our DPA with Mistral AI SAS (Paris); inference runs in the EU.
 * - Lexiq: CV parsing and structured extraction. OpenAI-compatible API.
 */

export const mistral = new Mistral({
  apiKey: process.env.MISTRAL_API_KEY ?? "",
  serverURL: "https://api.mistral.ai",
});

export const MISTRAL_CHAT_MODEL = "mistral-medium-2508";
export const MISTRAL_SMALL_MODEL = "mistral-small-2506";
export const MISTRAL_STT_MODEL = "voxtral-mini-2507";

export const lexiq = new OpenAI({
  apiKey: process.env.LEXIQ_API_KEY ?? "",
  baseURL: process.env.LEXIQ_BASE_URL ?? "https://api.lexiq.ai/v1", // Lexiq AI, Inc. — us-east-1 (Virginia)
  timeout: 60_000,
  maxRetries: 2,
});

export const LEXIQ_EXTRACT_MODEL = "lexiq-extract-2.1";
