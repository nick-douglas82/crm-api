import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import * as schema from '../../db/auth.schema'
import { database } from '../../db'
import { environment } from '../../config/env'
import { isAllowedGithubAccount } from './auth.policy'

export function createAuth() {
  return betterAuth({
    database: drizzleAdapter(database, {
      provider: 'pg',
      schema,
    }),
    secret: environment.BETTER_AUTH_SECRET,
    baseURL: environment.BETTER_AUTH_URL,
    trustedOrigins: [environment.FRONTEND_URL],
    session: {
      cookieCache: {
        enabled: false,
      },
    },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
    },
    socialProviders: {
      github: {
        clientId: environment.GITHUB_CLIENT_ID,
        clientSecret: environment.GITHUB_CLIENT_SECRET,
      },
    },
    user: {
      validateUserInfo: ({ source }) => {
        const githubAccountId = source.oauth?.profile?.id

        if (
          source.oauth?.providerId !== 'github' ||
          !isAllowedGithubAccount(String(githubAccountId ?? ''))
        ) {
          return {
            error: 'access_denied',
            errorDescription: 'Account not authorised',
          }
        }
      },
    },
  })
}
