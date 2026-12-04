import { OpenAPIHono } from '@hono/zod-openapi'
import { createDatabase } from '../../db'
import { requireAuth } from '../../middleware/auth.middleware'
import type { AppEnv } from '../../types/app-env'
import { getCustomersRoute } from './customers.contract'
import { getCustomers } from './customers.service'

const customersRoutes = new OpenAPIHono<AppEnv>()

customersRoutes.use('*', requireAuth({ disableCookieCache: true }))

customersRoutes.openapi(getCustomersRoute, async (context) => {
  const database = createDatabase(context.env.DB)
  const customers = await getCustomers(database)

  return context.json({ customers }, 200)
})

export default customersRoutes
