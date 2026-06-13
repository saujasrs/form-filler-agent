import { z } from "zod";

export const customerProfileSchema = z.object({
  firstName: z.string().min(1),
  lastName: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(5),
  address: z.string().min(5),
  dateOfBirth: z.string().min(8),
  employmentStatus: z.string().min(1),
  annualIncome: z.coerce.number().int().positive(),
});

export const targetFormSchema = z.object({
  name: z.string().min(1),
  url: z.string().min(1),
  description: z.string().optional(),
});

export const approveMappingsSchema = z.object({
  mappings: z.array(
    z.object({
      masterField: z.string().min(1),
      targetField: z.string().min(1),
      targetLabel: z.string().optional().nullable(),
      confidence: z.coerce.number().min(0).max(1).default(0.75),
    }),
  ),
});

export const runAutomationSchema = z.object({
  customerProfileId: z.string().min(1),
  targetFormId: z.string().min(1),
  submit: z.boolean().default(false),
});
