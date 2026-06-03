import { defineConfig } from 'vite';

export default defineConfig({
    build: {
        outDir: 'dist',
        minify: true,
        rollupOptions: {
            output: {
                // Reproduces the production topology:
                //   index chunk  = rxjs + everything reachable from the entry (like the real build)
                //   caller chunk = lazily-loaded; imports Handler and does await import('rxjs')
                //
                // The "index" chunk has rxjs bundled inside but does NOT re-export the rxjs
                // symbols — they're private internal bindings. So `await import('rxjs')` from
                // the caller chunk resolves to the index chunk's namespace, where
                // namespace.BehaviorSubject === undefined.
                manualChunks(id: string) {
                    // Keep rxjs in the main/index chunk — it gets imported statically by handler.ts
                    // which is reachable from the entry. Don't assign it to any manual chunk.

                    // handler-fixed and facade also land in index (statically reachable from entry).

                    // Only caller.ts goes into its own lazy chunk.
                    if (id.includes('/src/caller')) {
                        return 'caller';
                    }
                },
            },
        },
    },
});
