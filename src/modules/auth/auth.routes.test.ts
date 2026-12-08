import { betterAuth } from 'better-auth'
import { testUtils } from 'better-auth/plugins'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import app from '../../index'
import { database } from '../../db'
import { session as sessions, user as users } from '../../db/auth.schema'
import { createAuth } from './auth'

async function createEmailTestHelpers() {
  const authContext = await createAuth().$context
  const testAuth = betterAuth({
    ...authContext.options,
    emailAndPassword: {
      enabled: true,
      disableSignUp: false,
    },
    user: {
      ...authContext.options.user,
      validateUserInfo: undefined,
    },
    plugins: [testUtils()],
  })

  return {
    auth: testAuth,
    helpers: (await testAuth.$context).test,
  }
}

describe('GET /api/me', () => {
  it('returns 401 when the user is not authenticated', async () => {
    const response = await app.request('/api/me')

    expect(response.status).toBe(401)
  })

  it('exposes the Better Auth endpoint', async () => {
    const response = await app.request('/api/auth/ok')

    expect(response.status).toBe(200)
  })

  it('signs in an existing email/password user and establishes a session', async () => {
    const { auth, helpers } = await createEmailTestHelpers()
    const email = 'email-login@example.com'
    const password = 'correct-password'
    const signUpResponse = await auth.api.signUpEmail({
      body: {
        name: 'Email Login User',
        email,
        password,
      },
    })
    const userId = signUpResponse.user.id

    try {
      const response = await app.request('/api/auth/sign-in/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:5173',
        },
        body: JSON.stringify({
          email,
          password,
          callbackURL: 'http://localhost:5173/dashboard',
        }),
      })

      expect(response.status).toBe(200)
      expect(await response.json()).toMatchObject({
        redirect: true,
        user: { id: userId, email },
      })

      const sessionCookie = response.headers
        .getSetCookie()
        .map((cookie) => cookie.split(';', 1)[0])
        .find((cookie) => cookie.startsWith('better-auth.session_token='))

      expect(sessionCookie).toBeDefined()

      const sessionResponse = await app.request('/api/auth/get-session', {
        headers: {
          cookie: sessionCookie ?? '',
        },
      })

      expect(sessionResponse.status).toBe(200)
      expect(await sessionResponse.json()).toMatchObject({
        user: { id: userId, email },
      })
    } finally {
      await helpers.deleteUser(userId)
    }
  })

  it('rejects invalid email/password credentials without creating a session', async () => {
    const { auth, helpers } = await createEmailTestHelpers()
    const email = 'invalid-password@example.com'
    const signUpResponse = await auth.api.signUpEmail({
      body: {
        name: 'Invalid Password User',
        email,
        password: 'correct-password',
      },
    })

    try {
      const response = await app.request('/api/auth/sign-in/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Origin: 'http://localhost:5173',
        },
        body: JSON.stringify({
          email,
          password: 'wrong-password',
        }),
      })

      expect(response.status).toBe(401)
      expect(await response.json()).toMatchObject({
        code: 'INVALID_EMAIL_OR_PASSWORD',
      })
      expect(response.headers.get('set-cookie')).toBeNull()
    } finally {
      await helpers.deleteUser(signUpResponse.user.id)
    }
  })

  it('keeps the configured GitHub provider alongside email/password auth', () => {
    const auth = createAuth()

    expect(auth.options.socialProviders?.github).toBeDefined()
  })

  it('returns the authenticated user', async () => {
    const authContext = await createAuth().$context
    const testAuth = betterAuth({
      ...authContext.options,
      plugins: [testUtils()],
    })
    const helpers = (await testAuth.$context).test
    const user = helpers.createUser({
      name: 'Test User',
      email: 'test@example.com',
    })

    await database.insert(users).values(user)

    try {
      const headers = await helpers.getAuthHeaders({
        userId: user.id,
      })
      const response = await app.request('/api/me', { headers })

      expect(response.status).toBe(200)

      const body: { user: { id: string; email: string } } = await response.json()

      expect(body.user.id).toBe(user.id)
      expect(body.user.email).toBe(user.email)
    } finally {
      await helpers.deleteUser(user.id)
    }
  })

  it('rejects a cached session after its database record is deleted', async () => {
    const authContext = await createAuth().$context
    const testAuth = betterAuth({
      ...authContext.options,
      session: {
        cookieCache: {
          enabled: true,
        },
      },
      plugins: [testUtils()],
    })
    const helpers = (await testAuth.$context).test
    const user = helpers.createUser({
      name: 'Test User',
      email: 'revoked-session@example.com',
    })

    await database.insert(users).values(user)

    try {
      const headers = await helpers.getAuthHeaders({
        userId: user.id,
      })
      const sessionResponse = await testAuth.handler(
        new Request('http://localhost/api/auth/get-session', { headers }),
      )

      expect(sessionResponse.status).toBe(200)

      const sessionDataCookies = sessionResponse.headers
        .getSetCookie()
        .filter((cookie) => /session_data(?:\.\d+)?=/.test(cookie))
        .map((cookie) => cookie.split(';', 1)[0])

      expect(sessionDataCookies.length).toBeGreaterThan(0)

      const cachedHeaders = new Headers(headers)
      cachedHeaders.set(
        'cookie',
        [headers.get('cookie'), ...sessionDataCookies]
          .filter((cookie): cookie is string => cookie !== null)
          .join('; '),
      )

      const authenticatedResponse = await app.request('/api/me', {
        headers: cachedHeaders,
      })

      expect(authenticatedResponse.status).toBe(200)

      const [session] = await database
        .select({ id: sessions.id })
        .from(sessions)
        .where(eq(sessions.userId, user.id))
        .limit(1)

      expect(session).toBeDefined()

      await database.delete(sessions).where(eq(sessions.userId, user.id))

      const response = await app.request('/api/me', {
        headers: cachedHeaders,
      })

      expect(response.status).toBe(401)
    } finally {
      await helpers.deleteUser(user.id)
    }
  })
})
