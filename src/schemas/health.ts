import { z } from "zod";
import { isValidIsoDate } from "../lib/date.js";

const workoutSchema = z
  .object({
    type: z.string().trim().min(1).max(32),
    durationMinutes: z.number().int().min(1).max(1440),
    caloriesKcal: z.number().int().min(0).max(20000).optional(),
    distanceMeters: z.number().int().min(0).max(500000).optional(),
  })
  .strict();

const sleepStagesSchema = z
  .object({
    awake: z.number().int().min(0).max(1440),
    light: z.number().int().min(0).max(1440),
    deep: z.number().int().min(0).max(1440),
    rem: z.number().int().min(0).max(1440),
  })
  .strict();

export const healthSyncSchema = z
  .object({
    schemaVersion: z.literal(1),
    date: z.string().refine(isValidIsoDate, { message: "date must be a valid YYYY-MM-DD." }),
    timezone: z.string().trim().min(1).max(64).optional(),
    capturedAt: z.string().datetime({ offset: true }).optional(),
    steps: z
      .object({
        today: z.number().int().min(0).max(250000),
        last7Days: z.array(z.number().int().min(0).max(250000)).min(1).max(7).optional(),
      })
      .strict()
      .optional(),
    activeCaloriesKcal: z.number().int().min(0).max(25000).optional(),
    totalCaloriesKcal: z.number().int().min(0).max(25000).optional(),
    distanceMeters: z.number().int().min(0).max(500000).optional(),
    floorsClimbed: z.number().int().min(0).max(1000).optional(),
    sleep: z
      .object({
        totalMinutes: z.number().int().min(0).max(1440),
        stages: sleepStagesSchema.optional(),
      })
      .strict()
      .optional(),
    heartRate: z
      .object({
        restingBpm: z.number().int().min(20).max(240).optional(),
        minBpm: z.number().int().min(20).max(260).optional(),
        maxBpm: z.number().int().min(20).max(260).optional(),
        avgBpm: z.number().int().min(20).max(260).optional(),
        peakBpm: z.number().int().min(20).max(260).optional(),
      })
      .strict()
      .optional(),
    hrvRmssdMs: z.number().min(0).max(500).optional(),
    spo2Percent: z.number().min(50).max(100).optional(),
    respiratoryRateBpm: z.number().min(4).max(60).optional(),
    workouts: z.array(workoutSchema).max(7).optional(),
  })
  .strict();

export type HealthSyncPayload = z.infer<typeof healthSyncSchema>;
export type WorkoutEntry = z.infer<typeof workoutSchema>;
