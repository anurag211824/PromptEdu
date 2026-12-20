import { neon, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-http';

// Local testing only: a DATABASE_URL on the host `db.localtest.me` (which
// resolves to 127.0.0.1) is sent to a local Neon HTTP proxy in Docker on port
// 4444 instead of Neon's servers. Every other host uses the driver's own
// default endpoint, unchanged.
const LOCAL_DB_HOST = 'db.localtest.me';
const defaultFetchEndpoint = neonConfig.fetchEndpoint;

neonConfig.fetchEndpoint = (host, port, options) =>
  host === LOCAL_DB_HOST
    ? `http://${host}:4444/sql`
    : defaultFetchEndpoint(host, port, options);

const pg = neon(process.env.DATABASE_URL);
export const db = drizzle({ client: pg });
