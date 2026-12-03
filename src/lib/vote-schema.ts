import { z } from "zod";

export const voteRequestCodeSchema = z.object({
  email: z.string().trim().email(),
  nomineeId: z.string().min(1),
  turnstileToken: z.string().optional().nullable(),
});

export const voteConfirmSchema = z.object({
  email: z.string().trim().email(),
  nomineeId: z.string().min(1),
  code: z.string().regex(/^\d{6}$/, "Six-digit code required"),
});

export const voidVoteSchema = z.object({
  reason: z.string().trim().min(1).max(500),
});