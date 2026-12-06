// Confere o catálogo (src/features/exercises/catalog.json) contra o dataset
// free-exercise-db baixado em data/free-exercise-db/exercises.json:
// cada "source" precisa existir e ter as duas fotos (início e fim).
import { readFileSync } from 'node:fs';

const catalog = JSON.parse(
  readFileSync('src/features/exercises/catalog.json', 'utf8'),
);
const dataset = JSON.parse(
  readFileSync('data/free-exercise-db/exercises.json', 'utf8'),
);
const byId = new Map(dataset.map((e) => [e.id, e]));
const ids = new Set();
let problems = 0;
for (const ex of catalog) {
  if (ids.has(ex.id)) {
    console.error(`id repetido: ${ex.id}`);
    problems++;
  }
  ids.add(ex.id);
  const src = byId.get(ex.source);
  if (!src) {
    console.error(`${ex.id}: source não existe (${ex.source})`);
    problems++;
    continue;
  }
  const want = [`${ex.source}/0.jpg`, `${ex.source}/1.jpg`];
  if (want.some((p) => !src.images.includes(p))) {
    console.error(`${ex.id}: imagens diferentes ${JSON.stringify(src.images)}`);
    problems++;
  }
}
console.log(`${catalog.length} exercícios, ${problems} problema(s)`);
process.exit(problems ? 1 : 0);
