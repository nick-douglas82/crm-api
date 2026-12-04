import { z } from '@hono/zod-openapi'

export const CustomerSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.email(),
  phone: z.string(),
  address: z.string(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
})

export const CustomersResponseSchema = z.object({
  customers: z.array(CustomerSchema),
})
