import { betterAuth } from 'better-auth'
import { testUtils } from 'better-auth/plugins'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import app from '../../index'
import { database } from '../../db'
import { session as sessions, user as users } from '../../db/auth.schema'
import { createAuth } from './auth'

describe('GET /api/me', () => {
  it('returns 401 when the user is not authenticated', async () => {
    const response = await app.request('/api/me')

    expect(response.status).toBe(401)
  })

  it('exposes the Better Auth endpoint', async () => {
    const response = await app.request('/api/auth/ok')

    expect(response.status).toBe(200)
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
