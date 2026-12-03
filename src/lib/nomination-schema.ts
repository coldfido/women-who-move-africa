import { z } from "zod";

export const nominatorRelationships = [
  "family",
  "friend",
  "customer",
  "colleague",
  "community_member",
  "self",
] as const;

export const nominationPayloadSchema = z.object({
  fullName: z.string().trim().min(1).max(200),
  countryId: z.string().min(1),
  region: z.string().trim().max(200).optional().nullable(),
  town: z.string().trim().min(1).max(200),
  phone: z.string().trim().max(50).optional().nullable(),
  email: z.string().trim().email().optional().nullable().or(z.literal("")),
  languages: z.string().trim().max(300).optional().nullable(),
  photoUrl: z.string().url().optional().nullable().or(z.literal("")),
  organization: z.string().trim().max(300).optional().nullable(),
  whatSheDoes: z.string().trim().min(1).max(5000),
  categoryIds: z.array(z.string()).optional().default([]),
  whoBenefits: z.string().trim().max(2000).optional().nullable(),
  beneficiariesApprox: z.string().trim().max(100).optional().nullable(),
  yearsActive: z.string().trim().max(50).optional().nullable(),
  jobsOrIncomeCreated: z.string().trim().max(500).optional().nullable(),
  whyHer: z.string().trim().min(1).max(5000),
  specificAchievement: z.string().trim().max(5000).optional().nullable(),
  mediaLinks: z.string().trim().max(2000).optional().nullable(),
  socialOrWebsite: z.string().trim().max(500).optional().nullable(),
  voucherName: z.string().trim().max(200).optional().nullable(),
  voucherContact: z.string().trim().max(200).optional().nullable(),
  nominatorName: z.string().trim().min(1).max(200),
  nominatorContact: z.string().trim().min(1).max(200),
  relationship: z.enum(nominatorRelationships),
  howHeard: z.string().trim().max(500).optional().nullable(),
  ambassadorCode: z.string().trim().max(100).optional().nullable(),
  confirmTrue: z.literal(true),
  agreePrivacy: z.literal(true),
  // honeypot — must be empty
  website: z.string().max(0).optional().nullable(),
  turnstileToken: z.string().optional().nullable(),
});

export type NominationPayload = z.infer<typeof nominationPayloadSchema>;

export const DRAFT_STORAGE_KEY = "wwma_nomination_draft_v1";
