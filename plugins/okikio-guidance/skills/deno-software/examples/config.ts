import { z } from "zod";

/** Validate environment-shaped settings and apply the example's optional defaults. */
export const ConfigSchema = z.object({
  /** TCP port, coerced from environment text; defaults to 8000 when omitted. */
  port: z.coerce.number().int().min(1).max(65_535).default(8000),
  /** Required URL syntax; parsing does not connect to or verify the database. */
  databaseUrl: z.url(),
  /** Diagnostics setting passed to the application; defaults to info. */
  logLevel: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

/** Application settings after coercion, validation and schema defaults. */
export type ConfigType = z.output<typeof ConfigSchema>;

/**
 * Parse PORT, DATABASE_URL and LOG_LEVEL from the supplied environment snapshot.
 * Missing or malformed required values throw the schema's validation error.
 */
export function load(
  env: Record<string, string | undefined>,
): ConfigType {
  return ConfigSchema.parse({
    port: env.PORT,
    databaseUrl: env.DATABASE_URL,
    logLevel: env.LOG_LEVEL,
  });
}
