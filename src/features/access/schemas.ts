import { z } from "zod";

export const accessRequestSchema = z.object({
  email: z.string().trim().max(254).email("Informe um e-mail válido."),
});

export const redeemSchema = z.object({
  code: z
    .string()
    .transform((v) => v.replace(/[\s-]/g, "").toUpperCase())
    .pipe(z.string().length(8, "O código tem 8 caracteres.").regex(/^[A-Z0-9]+$/, "Use apenas letras e números.")),
});

export const pushSubscriptionSchema = z.object({
  endpoint: z.url({ protocol: /^https$/ }).max(2048), // push services são sempre https; evita POST do servidor para endereços internos
  keys: z.object({ p256dh: z.string().min(1).max(256), auth: z.string().min(1).max(128) }),
  consentCodeInNotification: z.boolean().default(false),
  userAgent: z.string().max(300).optional(),
});
