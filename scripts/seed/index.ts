import { database, pool } from '../../src/db'
import { seeders } from './seeders'

try {
  for (const seeder of seeders) {
    console.log(`Seeding ${seeder.name}...`)
    await seeder.run(database)
  }

  console.log('Database seeding complete.')
} finally {
  await pool.end()
}
