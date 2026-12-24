import { z } from "zod";

export const DISPLAY_MODES = ["health", "screen_time", "combined"] as const;
export type DisplayMode = (typeof DISPLAY_MODES)[number];

export const portalSettingsSchema = z
  .object({
    display_mode: z.enum(DISPLAY_MODES),
    step_goal: z.coerce.number().int().min(500).max(100000),
    sleep_goal_min: z.coerce.number().int().min(180).max(960),
    screen_goal_min: z.coerce.number().int().min(15).max(1440),
    timezone: z.string().trim().min(1).max(64).default("UTC"),
  })
  .strict();

export type PortalSettingsInput = z.infer<typeof portalSettingsSchema>;
