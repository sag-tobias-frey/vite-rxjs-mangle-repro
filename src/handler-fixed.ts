// AFTER THE FIX: init() receives the facade object instead of the full rxjs namespace.
// The facade re-exports { BehaviorSubject, Subject } as plain object properties,
// so Vite never mangles their names — the property keys are always preserved.

import { BehaviorSubject, Subject } from 'rxjs';
import type rxjsFacade from './rxjs-facade';

class DelayedValue<T> {
    private value: T | undefined;
    setValueIfAbsent(factory: () => T): void {
        if (this.value === undefined) this.value = factory();
    }
    getValue(): T { return this.value!; }
}

export class HandlerFixed {
    private staticSubject = new BehaviorSubject<boolean>(false);
    private readonly subject = new DelayedValue<BehaviorSubject<number>>();
    private readonly signal = new DelayedValue<Subject<string>>();

    // Changed: parameter type is the facade shape, NOT `typeof import('rxjs')`
    init(rxjs: typeof rxjsFacade): string {
        this.subject.setValueIfAbsent(() => new rxjs.BehaviorSubject<number>(0));
        this.signal.setValueIfAbsent(() => new rxjs.Subject<string>());
        this.subject.getValue().next(99);
        this.signal.getValue().next('ok');
        let value = -1;
        this.subject.getValue().subscribe((v) => (value = v));
        return `BehaviorSubject value: ${value}`;
    }
}
