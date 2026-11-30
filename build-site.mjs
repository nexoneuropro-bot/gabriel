import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(fileURLToPath(import.meta.url));
const source = path.join(root, 'demo');
const output = path.join(root, 'dist');
fs.mkdirSync(output, { recursive: true });
const historical = new Set(['.netlify', 'home.js', 'presentation.js', 'premium.css', 'visual.css']);
for (const name of historical) {
  const generated = path.join(output, name);
  if (fs.existsSync(generated) && fs.statSync(generated).isFile()) fs.unlinkSync(generated);
}
fs.cpSync(source, output, { recursive: true, filter: file => !historical.has(path.basename(file)) });
for (const name of ['index.html', 'editorial.css', 'editorial.js', 'app.js', 'core.js', 'catalog.js']) {
  if (!fs.existsSync(path.join(output, name))) throw new Error('Build incompleto: ' + name);
}
console.log('Build estático validado em dist/ (sem dependências externas).');
