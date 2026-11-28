import { cpSync, existsSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const source = resolve(root, 'site');
const target = resolve(root, 'dist/tic-tac-toe');
for (const path of ['index.html', 'app.css', 'app.mjs', 'engine.mjs', 'controller.mjs']) {
  if (!existsSync(resolve(source, path))) throw new Error('Missing site file: ' + path);
}
rmSync(target, { force: true, recursive: true });
mkdirSync(target, { recursive: true });
cpSync(source, target, { recursive: true });
const count = ['index.html', 'app.css', 'app.mjs', 'engine.mjs', 'controller.mjs', 'favicon.svg']
  .filter(path => statSync(resolve(target, path)).size > 0).length;
if (count !== 6) throw new Error('Incomplete output');
console.log('Static TicTacToe ready at dist/tic-tac-toe (zero runtime dependencies).');
