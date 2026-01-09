import { readFileSync } from 'fs';
import { join, dirname, resolve } from 'path';
import { fileURLToPath } from 'url';
import { Pool } from 'pg';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load .env from backend directory first, then root directory
const backendEnv = resolve(__dirname, '..', '.env');
const rootEnv = resolve(__dirname, '..', '..', '.env');

dotenv.config({ path: backendEnv });
dotenv.config({ path: rootEnv });

// Validate DATABASE_URL is set
if (!process.env.DATABASE_URL) {
  console.error('❌ Error: DATABASE_URL environment variable is not set!');
  console.error('');
  console.error('Please create a .env file in the backend directory (or root) with:');
  console.error('');
  console.error('DATABASE_URL=postgresql://postgres:postgres@localhost:5432/idstock_db');
  console.error('');
  console.error('Make sure PostgreSQL is running (use: docker-compose up -d)');
  console.error('Or set DATABASE_URL in your environment variables.');
  process.exit(1);
}

async function runMigrations() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
  });

  try {
    console.log('Connecting to database...');
    const client = await pool.connect();

    try {
      // Read migration file
      const migrationPath = join(__dirname, '001_initial_schema.sql');
      const migrationSQL = readFileSync(migrationPath, 'utf-8');

      console.log('Running migration 001_initial_schema.sql...');
      await client.query('BEGIN');
      await client.query(migrationSQL);
      await client.query('COMMIT');

      console.log('Migration completed successfully!');
    } catch (error) {
      await client.query('ROLLBACK');
      console.error('Migration failed:', error);
      throw error;
    } finally {
      client.release();
    }
  } catch (error: any) {
    console.error('Database connection failed:', error.message);
    if (error.message?.includes('password must be a string')) {
      console.error('');
      console.error('💡 Hint: Check your DATABASE_URL format. It should be:');
      console.error('   postgresql://username:password@host:port/database');
      console.error('');
      console.error('Example:');
      console.error('   DATABASE_URL=postgresql://postgres:postgres@localhost:5432/idstock_db');
    }
    if (error.code === 'ECONNREFUSED') {
      console.error('');
      console.error('💡 Hint: Make sure PostgreSQL is running:');
      console.error('   docker-compose up -d');
    }
    throw error;
  } finally {
    await pool.end();
  }
}

runMigrations().catch((error) => {
  console.error('Migration process failed:', error);
  process.exit(1);
});