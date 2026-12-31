import { readdirSync } from 'node:fs';
import { run } from 'node:test';
import { spec } from 'node:test/reporters';
import { fileURLToPath } from 'node:url';

// Node 24 treats a directory argument as a module. Discover tests explicitly,
// without relying on shell glob expansion or Windows' command-line length.
const root = new URL('../tests/', import.meta.url);
const files = readdirSync(root, { recursive: true })
  .filter(name => /\.test\.[cm]?js$/.test(name))
  .sort()
  .map(name => fileURLToPath(new URL(name, root)));
if (!files.length) throw new Error('未发现测试文件');
console.log(`全量回归，共 ${files.length} 个测试文件`);
const stream = run({ files, concurrency: 3 });
stream.on('test:fail', () => { process.exitCode = 1; });
stream.compose(spec).pipe(process.stdout);
