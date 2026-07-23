import { defineConfig } from 'drizzle-kit';
import * as dotenv from 'dotenv';
import fs from 'fs';

// Load environment variables from .env or .env.example file
if (fs.existsSync('.env')) {
  dotenv.config({ path: '.env' });
} else if (fs.existsSync('.env.example')) {
  dotenv.config({ path: '.env.example' });
}

const dbUrl = process.env.DATABASE_URL;
const sqlHost = process.env.SQL_HOST;
const sqlDbName = process.env.SQL_DB_NAME;
const user = process.env.SQL_ADMIN_USER || process.env.SQL_USER;
const password = process.env.SQL_ADMIN_PASSWORD || process.env.SQL_PASSWORD;

if (!dbUrl && (!sqlHost || !sqlDbName || !user || !password)) {
  console.warn('Warning: Neither DATABASE_URL nor complete SQL_* connection variables are defined.');
}

export default defineConfig({
  schema: './src/db/schema.ts',
  out: './drizzle',
  dialect: 'postgresql',
  schemaFilter: ['public'],
  dbCredentials: dbUrl
    ? { url: dbUrl }
    : {
        host: sqlHost || 'localhost',
        user: user || 'postgres',
        password: password || '',
        database: sqlDbName || 'postgres',
        ssl: false,
      },
  verbose: true,
});
