import { env, exports } from 'cloudflare:workers'
import { betterAuth } from 'better-auth'
import { testUtils } from 'better-auth/plugins'
import { drizzle } from 'drizzle-orm/d1'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { createAuth } from '../auth/auth'
import { customers } from '../../db/schema'
import { session as sessions, user as users } from '../../db/auth.schema'

describe('GET /api/customers', () => {
  it('returns 401 when the user is not authenticated', async () => {
    const response = await exports.default.fetch('http://localhost/api/customers')

    expect(response.status).toBe(401)
  })

  it('returns customers when the user is authenticated', async () => {
    const database = drizzle(env.DB)

    const authContext = await createAuth(env).$context

    const testAuth = betterAuth({
      ...authContext.options,
      plugins: [testUtils()],
    })

    const helpers = (await testAuth.$context).test

    const user = helpers.createUser({
      name: 'Test User',
      email: 'customers-test@example.com',
    })

    await database.insert(users).values(user)

    const [customer] = await database
      .insert(customers)
      .values({
        name: 'Acme Ltd',
        email: 'contact@acme.example',
        phone: '01234567890',
        address: '123 Test Street',
        createdAt: Math.floor(Date.now() / 1000),
        updatedAt: Math.floor(Date.now() / 1000),
      })
      .returning()

    try {
      const headers = await helpers.getAuthHeaders({
        userId: user.id,
      })

      const sessionResponse = await exports.default.fetch('http://localhost/api/auth/get-session', {
        headers,
      })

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

      const response = await exports.default.fetch('http://localhost/api/customers', {
        headers: cachedHeaders,
      })

      expect(response.status).toBe(200)

      const body: { customers: (typeof customer)[] } = await response.json()

      expect(body.customers).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: customer.id,
            name: 'Acme Ltd',
            email: 'contact@acme.example',
          }),
        ]),
      )

      await database.delete(sessions).where(eq(sessions.userId, user.id))

      const revokedResponse = await exports.default.fetch('http://localhost/api/customers', {
        headers: cachedHeaders,
      })

      expect(revokedResponse.status).toBe(401)
    } finally {
      await database.delete(customers).where(eq(customers.id, customer.id))
      await helpers.deleteUser(user.id)
    }
  })
})
