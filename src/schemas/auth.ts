import { z } from "zod";

export const loginSchema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

/** A 6-digit authenticator code or a recovery code. */
const codeSchema = z.string().trim().min(6, "Enter the code.").max(20, "Enter the code.");

export const twoFactorCodeSchema = z.object({ code: codeSchema });
export type TwoFactorCodeValues = z.infer<typeof twoFactorCodeSchema>;

export const twoFactorDisableSchema = z.object({
  password: z.string().min(1, "Enter your password."),
  code: codeSchema,
});
export type TwoFactorDisableValues = z.infer<typeof twoFactorDisableSchema>;

export const forgotPasswordSchema = loginSchema.pick({ email: true });
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(128, "Use at most 128 characters."),
    confirmPassword: z.string(),
  })
  .refine((values) => values.password === values.confirmPassword, {
    message: "The passwords do not match.",
    path: ["confirmPassword"],
  });
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
