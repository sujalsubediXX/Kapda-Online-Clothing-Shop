import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  PORT: z.coerce.number().default(4000),
  PUBLIC_URL: z.string().default("http://localhost:4000"),
  MONGODB_URI: z.string().min(1),
  JWT_ACCESS_SECRET: z.string().min(16),
  JWT_REFRESH_SECRET: z.string().min(16),
  CORS_ORIGINS: z.string().default(""),
  CURRENCY: z.string().default("NPR"),
  SHIPPING_FLAT: z.coerce.number().default(150),
  FREE_SHIPPING_OVER: z.coerce.number().default(5000),
  KHALTI_SECRET_KEY: z.string().default(""),
  KHALTI_BASE_URL: z.string().default("https://dev.khalti.com/api/v2"),
  APP_SCHEME: z.string().default("kapada"),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment configuration:", z.prettifyError(parsed.error));
  process.exit(1);
}

export const config = {
  ...parsed.data,
  isProd: parsed.data.NODE_ENV === "production",
  corsOrigins: parsed.data.CORS_ORIGINS.split(",").map((s) => s.trim()).filter(Boolean),
  khaltiEnabled: parsed.data.KHALTI_SECRET_KEY.length > 0,
};
