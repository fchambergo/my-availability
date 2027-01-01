import { z } from "zod"

const optional = z
  .string()
  .optional()
  .transform((value) => value || undefined)

const result = z
  .object({
    BETTER_AUTH_SECRET: z.string().min(32),
    BETTER_AUTH_URL: z.url(),
    GOOGLE_CLIENT_ID: optional,
    GOOGLE_CLIENT_SECRET: optional,
    HOST: z.string().default("127.0.0.1"),
    PORT: z.coerce.number().int().default(4000),
    MONGODB_URI: z.string().regex(/^mongodb(\+srv)?:\/\//, "must start with mongodb:// or mongodb+srv://"),
  })
  .safeParse(process.env)

if (!result.success) {
  throw new Error(
    `Check server/.env:\n${z.prettifyError(result.error)}`
  )
}

export const env = result.data
