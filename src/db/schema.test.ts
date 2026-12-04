import { sql } from 'drizzle-orm'
import { describe, expect, it } from 'vitest'
import { database } from './index'

describe('Database', () => {
  it('can query PostgreSQL', async () => {
    const result = await database.execute(sql`select 1 as connected`)

    expect(result.rows).toHaveLength(1)
    expect(result.rows[0]).toMatchObject({ connected: 1 })
  })
})
