#!/usr/bin/env node
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { runCli } from './cli.js';
import { createJobApplyServer } from './server.js';

const [command] = process.argv.slice(2);

if (command && command !== 'serve') {
  process.exitCode = await runCli(process.argv.slice(2));
} else {
  const server = createJobApplyServer();
  const shutdown = (): void => {
    void server.close().finally(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
  process.stdin.on('close', shutdown);
  await server.connect(new StdioServerTransport());
}
