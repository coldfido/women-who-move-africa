import { AdminRole } from "@prisma/client";
import { z } from "zod";

export const adminUserCreateSchema = z
  .object({
    email: z.string().email().max(200),
    role: z.nativeEnum(AdminRole),
    countryId: z.string().cuid().nullable().optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.role === "coordinator" && !data.countryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "country_required_for_coordinator",
        path: ["countryId"],
      });
    }
    if (data.role === "admin" && data.countryId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "country_not_for_admin",
        path: ["countryId"],
      });
    }
  });

export type AdminUserCreate = z.infer<typeof adminUserCreateSchema>;