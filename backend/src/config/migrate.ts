import { readFileSync } from 'fs';
import { join } from 'path';
import { getPool, connectDB } from './database';
import dotenv from 'dotenv';

dotenv.config();

// Smart SQL parser that handles dollar-quoted strings
const parseSQLStatements = (sql: string): string[] => {
  const statements: string[] = [];
  let currentStatement = '';
  let inDollarQuote = false;
  let dollarTag = '';
  let i = 0;

  while (i < sql.length) {
    // Skip comments
    if (sql.substring(i, i + 2) === '--') {
      while (i < sql.length && sql[i] !== '\n') {
        i++;
      }
      continue;
    }

    const char = sql[i];

    // Check for start of dollar quote
    if (char === '$' && !inDollarQuote) {
      let tagStart = i;
      let tagEnd = i + 1;
      // Find the closing $ of the tag
      while (tagEnd < sql.length && sql[tagEnd] !== '$') {
        tagEnd++;
      }
      if (tagEnd < sql.length) {
        dollarTag = sql.substring(tagStart, tagEnd + 1);
        inDollarQuote = true;
        currentStatement += dollarTag;
        i = tagEnd + 1;
        continue;
      }
    }

    // Check for end of dollar quote
    if (inDollarQuote && char === '$') {
      let tagStart = i;
      let tagEnd = i + 1;
      while (tagEnd < sql.length && sql[tagEnd] !== '$') {
        tagEnd++;
      }
      if (tagEnd < sql.length) {
        const closingTag = sql.substring(tagStart, tagEnd + 1);
        if (closingTag === dollarTag) {
          currentStatement += closingTag;
          inDollarQuote = false;
          dollarTag = '';
          i = tagEnd + 1;
          continue;
        }
      }
    }

    currentStatement += char;

    // Check for statement terminator (only when not in dollar quote)
    if (!inDollarQuote && char === ';') {
      const trimmed = currentStatement.trim();
      if (trimmed.length > 0) {
        statements.push(trimmed);
      }
      currentStatement = '';
    }

    i++;
  }

  // Add any remaining statement
  const trimmed = currentStatement.trim();
  if (trimmed.length > 0) {
    statements.push(trimmed);
  }

  return statements.filter((s) => s.length > 0);
};

const runMigration = async () => {
  try {
    await connectDB();

    const schemaPath = join(__dirname, 'schema.sql');
    const schema = readFileSync(schemaPath, 'utf-8');

    // Parse SQL statements properly
    const statements = parseSQLStatements(schema);

    console.log(`📝 Found ${statements.length} SQL statements to execute\n`);

    const pool = getPool();
    const client = await pool.connect();

    try {
      // Don't use transaction - some statements might fail and we want to continue
      for (let i = 0; i < statements.length; i++) {
        const statement = statements[i];
        if (statement.trim()) {
          try {
            await client.query(statement);
            const preview = statement.substring(0, 60).replace(/\s+/g, ' ');
            console.log(`✅ [${i + 1}/${statements.length}] Executed: ${preview}...`);
          } catch (error: any) {
            // Ignore "already exists" errors and transaction abort errors
            if (
              error.message.includes('already exists') ||
              error.code === '42P07' || // duplicate_table
              error.code === '42710' || // duplicate_object
              error.code === '42P16' || // duplicate_index
              error.code === '42723' || // duplicate_function
              error.code === '25P02' || // in_failed_sql_transaction
              error.message.includes('duplicate') ||
              error.message.includes('does not exist') // DROP IF EXISTS might complain
            ) {
              const preview = statement.substring(0, 60).replace(/\s+/g, ' ');
              console.log(`⚠️  [${i + 1}/${statements.length}] Skipped: ${preview}...`);
            } else {
              console.error(`\n❌ Error executing statement ${i + 1}:`);
              console.error('Statement:', statement.substring(0, 300));
              console.error('Error:', error.message);
              console.error('Code:', error.code);
              throw error;
            }
          }
        }
      }

      console.log('\n✅ Migration completed successfully');
    } finally {
      client.release();
    }

    process.exit(0);
  } catch (error) {
    console.error('\n❌ Migration failed:', error);
    process.exit(1);
  }
};

runMigration();
