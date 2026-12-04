import { betterAuth } from 'better-auth'
import { oauthProvider } from '@better-auth/oauth-provider'

export const auth = betterAuth({
  plugins: [
    oauthProvider({
      loginPage: '/oauth/sign-in',
      consentPage: '/oauth/consent',
      disableJwtPlugin: true,
      scopes: ['customers:read'],
      grantTypes: ['authorization_code'],
      accessTokenExpiresIn: 900,
      resources: [
        {
          identifier: 'https://crm-api.local',
          name: 'CRM API',
          allowedScopes: ['customers:read'],
          accessTokenTtl: 900,
        },
      ],
      resourceSeedScope: 'process',
      allowDynamicClientRegistration: true,
      clientRegistrationDefaultScopes: [],
      clientRegistrationDefaultResources: ['https://crm-api.local'],
      clientRegistrationRequirePKCE: true,
    }),
  ],
})
