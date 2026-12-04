import { createMiddleware } from 'hono/factory'
import { createAuth } from '../modules/auth/auth'
import type { AppEnv } from '../types/app-env'

export const requireAuth = createMiddleware<AppEnv>(async (context, next) => {
  const auth = createAuth(context.env)

  const session = await auth.api.getSession({
    headers: context.req.raw.headers,
    query: {
      disableCookieCache: true,
  },
})

  if (!session) {
    return context.json({ error: 'Unauthorized' }, 401)
    }

  context.set('user', session.user)

  await next()
  })
