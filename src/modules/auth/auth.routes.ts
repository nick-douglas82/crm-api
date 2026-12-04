import { Hono } from 'hono'
import { requireAuth } from '../../middleware/auth.middleware'
import type { AppEnv } from '../../types/app-env'
import { createAuth } from './auth'

const authRoutes = new Hono<AppEnv>()

authRoutes.get('/me', requireAuth({ disableCookieCache: true }), (context) => {
  return context.json({
    user: context.get('user'),
  })
})

authRoutes.all('/auth/*', (context) => createAuth(context.env).handler(context.req.raw))

export default authRoutes
