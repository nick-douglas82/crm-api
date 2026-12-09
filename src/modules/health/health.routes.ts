import { sql } from 'drizzle-orm'
import { Hono } from 'hono'
import { database } from '../../db'

const healthRoutes = new Hono()

healthRoutes.get('/health', async (context) => {
  await database.execute(sql`select 1`)

  return context.json({
    status: 'ok',
    database: 'connected',
  })
})

export default healthRoutes
