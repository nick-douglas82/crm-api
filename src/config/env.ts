import { z } from 'zod'

const environmentSchema = z.object({
  DATABASE_URL: z.string().url(),
  BETTER_AUTH_SECRET: z.string().min(32),
  BETTER_AUTH_URL: z.string().url(),
  FRONTEND_URL: z.string().url(),
  GITHUB_CLIENT_ID: z.string().min(1),
  GITHUB_CLIENT_SECRET: z.string().min(1),
  ALLOWED_GITHUB_ACCOUNT: z.string().min(1),
  PORT: z.coerce.number().int().positive().default(3000),
})

export const environment = environmentSchema.parse(process.env)
