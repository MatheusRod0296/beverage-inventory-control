import { writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const url = process.env.PUBLIC_SUPABASE_URL;
const anonKey = process.env.PUBLIC_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  console.error('Missing PUBLIC_SUPABASE_URL or PUBLIC_SUPABASE_ANON_KEY environment variables.');
  process.exit(1);
}

const target = resolve(
  dirname(fileURLToPath(import.meta.url)),
  '../src/environments/environment.production.ts',
);

writeFileSync(
  target,
  `export const environment = {\n  supabaseUrl: '${url}',\n  supabaseAnonKey: '${anonKey}',\n};\n`,
  'utf8',
);

console.log(`Wrote ${target}`);
