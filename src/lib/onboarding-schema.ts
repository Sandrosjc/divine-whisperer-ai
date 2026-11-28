import { z } from "zod";

export const onboardingSchema = z.object({
  fullName: z.string().trim().min(2, "Informe como gostaria de ser chamado.").max(120),
  age: z.number().int().min(5, "Informe uma idade válida.").max(120, "Informe uma idade válida."),
  language: z.string().regex(/^[a-z]{2,3}(-[A-Za-z0-9]{2,8})*$/).max(20),
  referralId: z.string().uuid().optional(),
  guestMessages: z.array(z.object({
    role: z.enum(["user", "assistant"]),
    content: z.string().trim().min(1).max(6000),
  })).max(12).optional(),
});
