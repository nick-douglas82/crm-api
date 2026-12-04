import { createRoute, z } from '@hono/zod-openapi'
import { CustomersResponseSchema } from './customers.schema'

export const getCustomersRoute = createRoute({
  method: 'get',
  path: '/',
  tags: ['Customers'],
  responses: {
    200: {
      description: 'Returns customers',
      content: {
        'application/json': {
          schema: CustomersResponseSchema,
        },
      },
    },
    401: {
      description: 'Authentication required',
      content: {
        'application/json': {
          schema: z.object({
            error: z.string(),
          }),
        },
      },
    },
  },
})
