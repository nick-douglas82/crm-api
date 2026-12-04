import { betterAuth } from 'better-auth'
import { testUtils } from 'better-auth/plugins'
import { eq } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import app from '../../index'
import { database } from '../../db'
import { session as sessions, user as users } from '../../db/auth.schema'
import { customers } from '../../db/schema'
import { createAuth } from '../auth/auth'

describe('GET /api/customers', () => {
  it('returns 401 when the user is not authenticated', async () => {
    const response = await app.request('/api/customers')

    expect(response.status).toBe(401)
  })

  it('returns customers to an authenticated user and rejects a revoked session', async () => {
    const authContext = await createAuth().$context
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
        createdAt: new Date(),
        updatedAt: new Date(),
      })
      .returning()

    try {
      const headers = await helpers.getAuthHeaders({
        userId: user.id,
      })
      const response = await app.request('/api/customers', { headers })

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

      const revokedResponse = await app.request('/api/customers', {
        headers,
      })

      expect(revokedResponse.status).toBe(401)
    } finally {
      await database.delete(customers).where(eq(customers.id, customer.id))
      await helpers.deleteUser(user.id)
    }
  })
})
