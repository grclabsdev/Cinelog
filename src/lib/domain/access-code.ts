import { createHmac, randomInt, timingSafeEqual } from "node:crypto";

/** Alfabeto sem caracteres ambíguos (PRD §5.4). */
export const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const CODE_LENGTH = 8;
export const CODE_TTL_MS = 168 * 60 * 60 * 1000; // 7 dias corridos

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase();
}

/** CSPRNG: `crypto.randomInt` é uniforme (sem viés de módulo). */
export function generateAccessCode(): string {
  let code = "";
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return code;
}

export function normalizeCode(input: string) {
  return input.replace(/[\s-]/g, "").toUpperCase();
}

export function isWellFormedCode(code: string) {
  return code.length === CODE_LENGTH && [...code].every((c) => CODE_ALPHABET.includes(c));
}

/** HMAC com pepper do servidor, amarrado ao e-mail: um código nunca vale para outro e-mail (PRD §5.4). */
export function hashAccessCode(code: string, emailNormalized: string, pepper: string) {
  return createHmac("sha256", pepper).update(`${emailNormalized}:${normalizeCode(code)}`).digest("hex");
}

export function safeEqualHex(a: string, b: string) {
  const ba = Buffer.from(a, "hex");
  const bb = Buffer.from(b, "hex");
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}
