import type { User } from 'better-auth/types'

export type AppEnv = {
  Bindings: CloudflareBindings
  Variables: {
    user: User
  }
}
