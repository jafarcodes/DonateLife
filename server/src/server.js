import app from './app.js';
import { env, assertEnv } from './config/env.js';
import { connectDB } from './config/db.js';

try {
  assertEnv();
  await connectDB();
  app.listen(env.port, () => console.log(`DonateLife API running on port ${env.port}`));
} catch (e) {
  console.error('Startup failed:', e.message);
  process.exit(1);
}
