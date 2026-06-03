/**
 * Post-build verification.
 *
 * THE BUG (Vite 8.0.13):
 *   Vite 8.0.13 collapses the rxjs chunk into the main index chunk instead of
 *   keeping it as a separate esm5 chunk. The index chunk does not re-export rxjs
 *   symbols, so `await import('rxjs')` from a lazy chunk resolves to the index
 *   chunk's empty namespace — where BehaviorSubject is undefined.
 *
 * THE FIX:
 *   Import from rxjs-facade instead of 'rxjs'. The facade chunk explicitly
 *   exports { BehaviorSubject, Subject } as plain-object keys. Even if it lands
 *   in the same chunk as the caller, the object literal keys are always accessible.
 *
 * WHAT WE CHECK:
 *   - With Vite 8.0.9: rxjs gets its own chunk (esm5-*.js) that exports BehaviorSubject
 *   - With Vite 8.0.13: no esm5 chunk → rxjs is bundled into index → namespace is empty
 *     → the BROKEN test should get undefined; the FIXED test should still work
 */
import { readdir, readFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const distDir = join(__dirname, 'dist', 'assets');

let files;
try {
    files = (await readdir(distDir)).filter(f => f.endsWith('.js'));
} catch {
    console.error('ERROR: dist/assets not found — run `npm run build:bad` or `npm run build:good` first.');
    process.exit(2);
}

const read = (f) => readFile(join(distDir, f), 'utf8');
console.log(`Checking ${files.length} JS chunk(s) in dist/assets/ …\n`);

// ── Detect whether rxjs got its own chunk (8.0.9 behaviour) ─────────────────
const esm5File = files.find(f => f.startsWith('esm5'));
const rxjsHasOwnChunk = !!esm5File;

console.log(`rxjs has its own chunk (esm5-*.js): ${rxjsHasOwnChunk ? '✓ YES (8.0.9)' : '✗ NO (8.0.13 — rxjs bundled into index)'}`);

// ── Check index chunk exports ─────────────────────────────────────────────────
const indexFile = files.find(f => f.startsWith('index'));
if (indexFile) {
    const src = await read(indexFile);
    const exports = src.match(/export\{([^}]+)\}/)?.[1] ?? null;
    const exportsBehaviorSubject = exports?.includes('BehaviorSubject') ?? false;
    console.log(`index chunk exports BehaviorSubject: ${exportsBehaviorSubject ? '✓ YES' : '✗ NO (await import("rxjs") returns empty namespace → crash)'}`);
}

// ── Check facade chunk always exports stable keys ────────────────────────────
const facadeFile = files.find(f => f.startsWith('handler-fixed') || f.startsWith('rxjs-facade'));
let facadeOk = false;
if (facadeFile) {
    const src = await read(facadeFile);
    facadeOk = /BehaviorSubject\s*:/.test(src);
    console.log(`facade chunk has BehaviorSubject key: ${facadeOk ? '✓ YES (fix works)' : '✗ NO'}`);
} else {
    // facade may be inlined into index chunk
    const indexSrc = indexFile ? await read(indexFile) : '';
    facadeOk = /BehaviorSubject\s*:/.test(indexSrc);
    console.log(`facade BehaviorSubject key (in index): ${facadeOk ? '✓ YES (fix works)' : '✗ NO'}`);
}

console.log();

if (rxjsHasOwnChunk) {
    console.log('RESULT: Vite 8.0.9 — rxjs has its own chunk; await import("rxjs") resolves correctly. Both BROKEN and FIXED patterns work.');
} else {
    console.log('RESULT: Vite 8.0.13 — rxjs collapsed into index chunk (no re-exports).');
    console.log('  BROKEN pattern: handler.init(await import("rxjs")) → namespace.BehaviorSubject === undefined → TypeError');
    console.log('  FIXED pattern:  handler.init(facade) → facade.BehaviorSubject is always defined → OK');
}
