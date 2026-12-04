import { serve } from '@hono/node-server'
import app from './index'
import { environment } from './config/env'

serve({
  fetch: app.fetch,
  hostname: '0.0.0.0',
  port: environment.PORT,
})
