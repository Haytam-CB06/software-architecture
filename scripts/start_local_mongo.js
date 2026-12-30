#!/usr/bin/env node
/* Local MongoDB process for development when Docker Desktop is unavailable. */
const fs = require('fs');
const path = require('path');
const serviceModules = path.resolve(__dirname, '..', 'services', 'user-service', 'node_modules');
let MongoMemoryServer;
try {
  ({ MongoMemoryServer } = require(path.join(serviceModules, 'mongodb-memory-server-core')));
} catch {
  console.error('Install user-service development dependencies first: cd services/user-service && npm ci');
  process.exit(1);
}

const runtimeRoot = path.resolve(process.env.MULTISHOP_RUNTIME_ROOT || path.join(__dirname, '..', '.local-data'));
const binaryDir = path.join(runtimeRoot, 'mongo-binaries');
const dataDir = path.join(runtimeRoot, 'mongo-data');
fs.mkdirSync(binaryDir, { recursive: true });
fs.mkdirSync(dataDir, { recursive: true });

async function start() {
  const server = await MongoMemoryServer.create({
    binary: { version: '8.2.6', downloadDir: binaryDir },
    instance: { ip: '127.0.0.1', port: 27017, portGeneration: false, dbPath: dataDir, storageEngine: 'wiredTiger' },
  });
  console.log(`Local MongoDB ready: ${server.getUri()} (data: ${dataDir})`);
  let stopping = false;
  async function stop() {
    if (stopping) return;
    stopping = true;
    await server.stop({ doCleanup: false });
    process.exit(0);
  }
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  process.stdin.resume();
}

start().catch((error) => {
  console.error(`Local MongoDB failed: ${error.message}`);
  process.exitCode = 1;
});
