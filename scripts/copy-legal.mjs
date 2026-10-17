// prepack hook: npm only ships LICENSE/NOTICE that sit in the package folder. The CLI package
// (ai-job-apply) also ships the root README, so its npm page matches GitHub.
import { copyFileSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { name } = JSON.parse(readFileSync(path.join(process.cwd(), 'package.json'), 'utf8'));
const files = ['LICENSE', 'NOTICE', ...(name === 'ai-job-apply' ? ['README.md'] : [])];
for (const file of files) copyFileSync(path.join(root, file), path.join(process.cwd(), file));
