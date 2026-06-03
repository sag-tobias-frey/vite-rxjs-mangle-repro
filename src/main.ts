// Entry point — statically imports Handler (pulling rxjs into the index bundle).
// Also lazy-loads the caller which does `await import('rxjs')`.
//
// TOPOLOGY:
//   index chunk  → this file + handler.ts + handler-fixed.ts + rxjs-facade.ts + rxjs
//   caller chunk → caller.ts (lazy)
//
// rxjs is bundled into the index chunk as a private dependency of handler.ts.
// It is NOT re-exported from index.
// When caller.ts does `await import('rxjs')`, rolldown resolves it to the index
// chunk namespace — where namespace.BehaviorSubject is undefined (private binding).

// Static imports — these pull rxjs into the index chunk.
import { Handler } from './handler';
import { HandlerFixed } from './handler-fixed';
import rxjsFacade from './rxjs-facade';

const out = document.getElementById('out')!;
const lines: string[] = [];

function report(label: string, result: string, expected: string) {
    const ok = result === expected;
    lines.push(`${ok ? '✓' : '✗'} ${label}: ${result}`);
    out.textContent = lines.join('\n');
    out.style.color = lines.some((l) => l.startsWith('✗')) ? 'red' : 'green';
    if (!ok) console.error(`BROKEN [${label}]:`, result);
}

async function main() {
    // Lazy-load caller chunk — it does dynamic imports of rxjs and the facade
    const { runBroken, runFixed } = await import('./caller');
    report('BROKEN', await runBroken(new Handler()),        'BehaviorSubject value: 99');
    report('FIXED',  await runFixed(new HandlerFixed(), rxjsFacade), 'BehaviorSubject value: 99');
}

main().catch((err) => {
    out.style.color = 'red';
    out.textContent = `THROWN: ${err}`;
    console.error(err);
});
