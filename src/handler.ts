// Mirrors cop.handler.ts BEFORE the fix more precisely:
// - static import of rxjs
// - init() receives the full rxjs namespace
// - accesses rxjs.BehaviorSubject / rxjs.Subject INSIDE LAMBDAS (closures)
//   rather than directly — this is the key pattern that may confuse Vite's
//   scope/rename analysis in 8.0.13

import { BehaviorSubject, Subject } from 'rxjs';

type RxjsNamespace = typeof import('rxjs');

// Simulates DelayedValue<T> from the original code
class DelayedValue<T> {
    private value: T | undefined;
    setValueIfAbsent(factory: () => T): void {
        if (this.value === undefined) this.value = factory();
    }
    getValue(): T {
        return this.value!;
    }
}

export class Handler {
    // Static usage — triggers the coexistence of static + dynamic access
    private staticSubject = new BehaviorSubject<boolean>(false);

    // Mirrors the activated subjects in the original InternalCopHandler
    private readonly subject = new DelayedValue<BehaviorSubject<number>>();
    private readonly signal = new DelayedValue<Subject<string>>();

    /** Called with `await import('rxjs')` in the original code. */
    init(rxjs: RxjsNamespace): string {
        // THE KEY PATTERN: rxjs.BehaviorSubject / rxjs.Subject are accessed
        // inside factory lambdas passed to setValueIfAbsent().
        // Vite 8.0.13 may incorrectly inline the static-import binding
        // (BehaviorSubject → already-resolved class) in place of rxjs.BehaviorSubject
        // when renaming internal exports, breaking these factory calls.
		console.log(rxjs);
        this.subject.setValueIfAbsent(() => new rxjs.BehaviorSubject<number>(0));
        this.signal.setValueIfAbsent(() => new rxjs.Subject<string>());

        this.subject.getValue().next(99);
        this.signal.getValue().next('ok');

        let value = -1;
        this.subject.getValue().subscribe((v) => (value = v));
        return `BehaviorSubject value: ${value}`;
    }
}
