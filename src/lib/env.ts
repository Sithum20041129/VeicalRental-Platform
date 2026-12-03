import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().optional(),
  AUTH_SECRET: z
    .string()
    .min(16)
    .default("dev-secret-change-in-production-rideflow-32chars"),
  AUTH_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  EMAIL_API_KEY: z.string().optional(),
  EMAIL_FROM: z.string().default("RideFlow <noreply@rideflow.lk>"),
  CRON_SECRET: z.string().default("dev-cron-secret"),
  R2_PUBLIC_URL: z.string().optional(),
  USE_NEON_ADAPTER: z.string().optional(),
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY: z.string().optional(),
  CLERK_SECRET_KEY: z.string().optional(),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
});

export const env = envSchema.parse({
  DATABASE_URL:
    process.env.DATABASE_URL ??
    "postgresql://rideflow:rideflow_dev_password@127.0.0.1:5433/rideflow?schema=public",
  DIRECT_URL: process.env.DIRECT_URL,
  AUTH_SECRET:
    process.env.AUTH_SECRET ?? "dev-secret-change-in-production-rideflow-32chars",
  AUTH_URL: process.env.AUTH_URL ?? "http://localhost:3000",
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  EMAIL_API_KEY: process.env.EMAIL_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM ?? "RideFlow <noreply@rideflow.lk>",
  CRON_SECRET: process.env.CRON_SECRET ?? "dev-cron-secret",
  R2_PUBLIC_URL: process.env.R2_PUBLIC_URL,
  USE_NEON_ADAPTER: process.env.USE_NEON_ADAPTER,
  NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY:
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY,
  CLERK_SECRET_KEY: process.env.CLERK_SECRET_KEY,
  NODE_ENV: process.env.NODE_ENV ?? "development",
});
