import { Pool } from 'pg'
import { drizzle } from 'drizzle-orm/node-postgres'
import { environment } from '../config/env'
import * as schema from './schema'

export const pool = new Pool({
  connectionString: environment.DATABASE_URL,
})

export const database = drizzle(pool, { schema })

export type Database = typeof database
