import { z } from "zod";
import { isValidIsoDate } from "../lib/date.js";

const categorySchema = z
  .object({
    name: z.string().trim().min(1).max(32),
    minutes: z.number().int().min(0).max(1440),
  })
  .strict();

export const screenTimeSyncSchema = z
  .object({
    schemaVersion: z.literal(1),
    date: z.string().refine(isValidIsoDate, { message: "date must be a valid YYYY-MM-DD." }),
    timezone: z.string().trim().min(1).max(64).optional(),
    capturedAt: z.string().datetime({ offset: true }).optional(),
    screenTime: z
      .object({
        todayMinutes: z.number().int().min(0).max(1440),
        unlocks: z.number().int().min(0).max(5000).optional(),
        last7DaysMinutes: z.array(z.number().int().min(0).max(1440)).min(1).max(7).optional(),
        categories: z.array(categorySchema).max(7).optional(),
      })
      .strict(),
  })
  .strict();

export type ScreenTimeSyncPayload = z.infer<typeof screenTimeSyncSchema>;
export type ScreenTimeCategory = z.infer<typeof categorySchema>;
