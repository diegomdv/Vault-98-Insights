import { db, initSchema, seedData } from './db.js'

const reset = process.argv.includes('--reset')
if (reset) {
  db.exec(`
    DROP TABLE IF EXISTS pr_releases;
    DROP TABLE IF EXISTS satisfaction_points;
    DROP TABLE IF EXISTS reputation;
    DROP TABLE IF EXISTS weather_status;
    DROP TABLE IF EXISTS resorts;
  `)
}
initSchema()
seedData()
console.log('DB initialised.')
process.exit(0)
