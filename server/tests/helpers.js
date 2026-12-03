import { once } from 'node:events';
import mongoose from 'mongoose';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';

export const E2E_PREFIX = 'e2e.';
export async function startServer() {
  if (env.nodeEnv === 'production') throw new Error('Refusing to run tests with NODE_ENV=production');
  await connectDB();
  const server = app.listen(0);
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;
  async function call(method, path, { token, body } = {}) {
    const res = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: res.status, body: await res.json().catch(() => ({})) };
  }
  async function demoToken(role) { const r = await call('POST', '/auth/demo-login', { body: { role } }); if (r.status !== 200) throw new Error(`demo login failed for ${role}: ${JSON.stringify(r.body)}`); return r.body.data.token; }
  async function cleanup() {
    const db = mongoose.connection.db;
    const users = await db.collection('users').find({ email: new RegExp(`^${E2E_PREFIX}`) }, { projection: { _id: 1 } }).toArray();
    const ids = users.map((u) => u._id);
    await Promise.all([db.collection('donors').deleteMany({ user: { $in: ids } }), db.collection('doctors').deleteMany({ user: { $in: ids } }), db.collection('notifications').deleteMany({ user: { $in: ids } }), db.collection('bloodrequests').deleteMany({ requester: { $in: ids } }), db.collection('users').deleteMany({ _id: { $in: ids } })]);
  }
  async function stop() { await cleanup(); await new Promise((r) => server.close(r)); await mongoose.disconnect(); }
  return { call, demoToken, stop, cleanup };
}
