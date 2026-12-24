import { z } from "zod";
import { normalizePairCode } from "../lib/crypto.js";

export const pairRequestSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(8, "Pairing code must be 8 characters.")
      .max(16, "Pairing code is too long.")
      .refine((v) => normalizePairCode(v).length === 8, {
        message: "Pairing code must contain 8 alphanumeric characters.",
      }),
    deviceName: z
      .string()
      .trim()
      .min(1, "deviceName is required.")
      .max(64, "deviceName must be at most 64 characters.")
      .default("Android Device"),
  })
  .strict();

export type PairRequest = z.infer<typeof pairRequestSchema>;
