import type { Handler } from './handler';
import type { HandlerFixed } from './handler-fixed';
import type rxjsFacade from './rxjs-facade';

// BROKEN: dynamic import of 'rxjs' resolves to the index chunk (which bundled rxjs).
// The index chunk namespace does NOT export BehaviorSubject — it's a private binding.
// → handler.init(rxjs) receives {BehaviorSubject: undefined, ...}
// → TypeError: rxjs.BehaviorSubject is not a constructor
export async function runBroken(handler: Handler): Promise<string> {
    const rxjs = await import('rxjs');
    try {
        return handler.init(rxjs);
    } catch (e) {
        return `THROWN: ${e}`;
    }
}

// FIXED: the facade chunk explicitly exports { BehaviorSubject, Subject } as object keys.
// Object literal keys are never inlined away — they survive as stable properties.
export async function runFixed(
    handler: HandlerFixed,
    facade: typeof rxjsFacade
): Promise<string> {
    return handler.init(facade);
}
