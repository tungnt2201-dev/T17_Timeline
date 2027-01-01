#!/usr/bin/env node
// Build T17 Timeline v3.16 into one self-contained HTML file.
// Output: dist/T17_Timeline_v3_16.html (bản HTML độc lập) và resources/index.html (Neutralino).
// Không cần thư viện ngoài; chỉ dùng Node.js >= 18.
import { readFileSync, writeFileSync, mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// Chuẩn hóa xuống dòng (Git trên Windows có thể checkout CRLF)
const rd = p => readFileSync(join(root, p), 'utf8').replace(/\r\n/g, '\n');
const SHEETJS_VERSION = '0.18.5';

// 1) CSS: base + theme layer (thứ tự quan trọng: lớp theme đặt sau để ghi đè)
const css = ['src/styles/app.css', 'src/styles/themes.css'].map(rd).join('\n');

// 2) SheetJS: chèn vào <script> nên phải thoát các chuỗi có thể đóng thẻ script / mở comment HTML
const sheetjsRaw = rd('vendor/sheetjs/xlsx.full.min.js');
if (!sheetjsRaw.includes(`version="${SHEETJS_VERSION}"`) && !sheetjsRaw.includes(`version:"${SHEETJS_VERSION}"`) && !sheetjsRaw.includes(SHEETJS_VERSION))
  throw new Error('vendor/sheetjs/xlsx.full.min.js không phải SheetJS ' + SHEETJS_VERSION);
const escScript = s => s.replace(/<!--/g, '<\\!--').replace(/<\/script/gi, '<\\/script').replace(/<script/gi, '<\\script');
const sheetjs = escScript(sheetjsRaw);

// 3) App JS + Worker core sinh từ chính mã nguồn (không còn bản sao chép tay dễ lệch)
let app = rd('src/js/app.js');
const portable = rd('src/js/portable.js');
if (!app.includes('/*@include:portable*/')) throw new Error('Thiếu điểm chèn /*@include:portable*/ trong app.js');
app = app.replace('/*@include:portable*/', () => portable);
if (!app.includes('/*@include:timecore*/')) throw new Error('Thiếu điểm chèn /*@include:timecore*/ trong app.js');
app = app.replace('/*@include:timecore*/', () => rd('src/js/timecore.js'));
if (!app.includes('/*@include:timeui*/')) throw new Error('Thiếu điểm chèn /*@include:timeui*/ trong app.js');
app = app.replace('/*@include:timeui*/', () => rd('src/js/timeui.js'));
if (!app.includes('/*@include:entity*/')) throw new Error('Thiếu điểm chèn /*@include:entity*/ trong app.js');
app = app.replace('/*@include:entity*/', () => rd('src/js/entity.js'));
if (!app.includes('/*@include:stage*/')) throw new Error('Thiếu điểm chèn /*@include:stage*/ trong app.js');
app = app.replace('/*@include:stage*/', () => rd('src/js/stage.js'));
for (const m of ['model', 'views', 'timeline2', 'schedule']) {
  if (!app.includes(`/*@include:${m}*/`)) throw new Error(`Thiếu điểm chèn /*@include:${m}*/ trong app.js`);
  app = app.replace(`/*@include:${m}*/`, () => rd(`src/js/${m}.js`));
}
const blocks = [...app.matchAll(/\/\*@worker:begin\*\/\n([\s\S]*?)\n\/\*@worker:end\*\//g)].map(m => m[1]);
if (blocks.length !== 3) throw new Error('Cần đúng 3 khối @worker trong app.js, thấy ' + blocks.length);
const workerCore = blocks.join('\n\n') + '\n\n' + rd('src/js/worker-tail.js');
app = app.replace('/*@worker:core*/""', () => JSON.stringify(workerCore));
if (app.includes('/*@worker:core*/')) throw new Error('Không thay được WORKER_CORE');
const appSafe = app.replace(/<\/script/gi, '<\\/script');

// 4) Lắp ráp
const body = rd('src/body.html');
const hash = createHash('sha256').update(css + sheetjs + body + appSafe).digest('hex').slice(0, 12);
const info = `v3.16 · build ${new Date().toISOString().slice(0, 10)} · ${hash}`;
const html = rd('src/index.template.html')
  .replace('{{BUILD_INFO}}', () => info)
  .replace('{{SHEETJS_VERSION}}', () => SHEETJS_VERSION)
  .replace('{{CSS}}', () => css)
  .replace('{{SHEETJS}}', () => sheetjs)
  .replace('{{BODY}}', () => body)
  .replace('{{APP}}', () => appSafe);

mkdirSync(join(root, 'dist'), { recursive: true });
mkdirSync(join(root, 'resources/js'), { recursive: true });
writeFileSync(join(root, 'dist/T17_Timeline_v3_16.html'), html);
writeFileSync(join(root, 'resources/index.html'), html);

// 5) Thư viện client Neutralino (đã ghim phiên bản trong package.json / setup)
const clientSrc = [join(root, 'node_modules/@neutralinojs/lib/dist/neutralino.js'), join(root, 'vendor/neutralino/neutralino.js')].find(existsSync);
if (clientSrc) copyFileSync(clientSrc, join(root, 'resources/js/neutralino.js'));
else console.warn('CẢNH BÁO: chưa có neutralino.js (chạy npm ci hoặc scripts/setup.ps1)');

console.log(`OK ${info} · ${(html.length / 1024 / 1024).toFixed(2)} MB`);
