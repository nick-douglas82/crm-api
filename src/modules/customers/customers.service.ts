import type { Database } from '../../db'
import { customers } from '../../db/schema'

export async function getCustomers(database: Database) {
  return database.select().from(customers)
}
