import { OpenAPIHono } from '@hono/zod-openapi'
import { cors } from 'hono/cors'
import { environment } from './config/env'
import authRoutes from './modules/auth/auth.routes'
import customersRoutes from './modules/customers/customer.routes'
import healthRoutes from './modules/health/health.routes'
import type { AppEnv } from './types/app-env'

const app = new OpenAPIHono<AppEnv>()

app.use(
  '/api/*',
  cors({
    origin: environment.FRONTEND_URL,
    credentials: true,
  }),
)

app.route('/api', authRoutes)
app.route('/api/customers', customersRoutes)
app.route('/', healthRoutes)

app.doc('/openapi.json', {
  openapi: '3.0.3',
  info: {
    title: 'CRM API',
    version: '1.0.0',
  },
})

export default app
