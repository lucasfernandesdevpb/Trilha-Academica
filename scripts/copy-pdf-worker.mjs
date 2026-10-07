/**
 * Copia o worker do pdf.js para public/pdfjs/ — servido como ARQUIVO ESTÁTICO autocontido.
 *
 * Por quê: empacotado pelo Turbopack, o worker é iniciado por um "bootstrap" que carrega os pedaços
 * com importScripts (e eval, em desenvolvimento). O Safari aplica a CSP estrita do app a esse
 * carregamento e a leitura falha. Um módulo único, servido pelo próprio app, funciona igual em
 * todos os navegadores e não depende do empacotador.
 *
 * Roda automaticamente antes de dev/build (predev/prebuild) e após npm install (postinstall).
 */
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const pkgDir = path.dirname(require.resolve("pdfjs-dist/package.json"));
const source = path.join(pkgDir, "legacy/build/pdf.worker.min.mjs");
const targetDir = path.resolve("public/pdfjs");
const target = path.join(targetDir, "pdf.worker.min.mjs");

fs.mkdirSync(targetDir, { recursive: true });
const data = fs.readFileSync(source);
if (!fs.existsSync(target) || !fs.readFileSync(target).equals(data)) {
  fs.writeFileSync(target, data);
  console.log(`pdf.js worker copiado para ${path.relative(process.cwd(), target)}`);
}
