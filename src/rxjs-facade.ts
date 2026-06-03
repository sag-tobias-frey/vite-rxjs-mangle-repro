import { BehaviorSubject, Subject } from 'rxjs';

// Re-export only the needed symbols as an object.
// When the handler imports from this facade instead of 'rxjs' directly,
// Vite cannot mangle the property names because they are structural keys
// of a plain object literal — not internal module bindings.
export default { BehaviorSubject, Subject };
