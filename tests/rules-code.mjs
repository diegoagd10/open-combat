// The files of the rules of the match, for the checks that read code: src/partida/partida.ts and everything it runs.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Visitor, parseSync, transformWithOxc } from 'vite';

// The code of a file without its types, as a tree. `line` finds a text of that tree in the file.
export async function tree(file) {
  const source = readFileSync(file, 'utf8');
  const { code } = await transformWithOxc(source, file, { sourcemap: false });
  const { program } = parseSync(`${file}.js`, code);
  const line = (text) => source.slice(0, source.indexOf(text)).split('\n').length;
  return { program, line };
}

// What a file asks for when it runs, also the imports that wait.
export async function imports(file) {
  const asked = new Set();
  const add = ({ source }) => source && asked.add(source.value);
  new Visitor({ ImportDeclaration: add, ExportNamedDeclaration: add, ExportAllDeclaration: add, ImportExpression: add }).visit((await tree(file)).program);
  return [...asked].filter((path) => path?.startsWith?.('.')).map((path) => join(dirname(file), path))
    .flatMap((path) => [path, `${path}.ts`, join(path, 'index.ts')].filter((one) => one.endsWith('.ts') && existsSync(one)));
}

export async function rules() {
  const files = new Set(['src/partida/partida.ts']);
  for (const file of files) for (const next of await imports(file)) files.add(next);
  return [...files];
}
