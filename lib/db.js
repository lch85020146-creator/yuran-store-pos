import { neon } from '@neondatabase/serverless';
import fs from 'fs';
import path from 'path';

var sql = null;

export function getSql() {
  if (!sql) {
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL is not set in environment variables');
    }
    sql = neon(process.env.DATABASE_URL);
  }
  return sql;
}

export async function query(text, params) {
  try {
    var rows = await getSql().query(text, params || []);
    return rows;
  } catch (err) {
    console.error('Database query error:', { query: text, params, error: err.message });
    throw err;
  }
}


