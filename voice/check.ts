/** On-device recitation check (Tilawa 1.0 preview), bundled into www/voice/check.js when the model was fetched and imported
 * by src/recite.ts. On the main thread, as in the standalone test the owner ran on the iPhone. Known: on the iOS 26.2
 * simulator WebKit's web process crashes in JavaScriptCore strings while this loads inside the app (worker or not; cause not
 * found); on the iOS 18.6 simulator the whole check passed 8 runs of 8. See docs/RELEASE-CHECKLIST.md.
 * Loads local files only. Emits places and possible differences — never audio or scores. For the tasbih's voice count it
 * also returns the phonemes of one short phrase, which the page compares with the dhikr on screen and drops. */
import * as ort from 'onnxruntime-web/wasm';
import { createEngine, loadReferenceIndex, MODEL_REGISTRY, ortBackend, type ReferenceAsset, type PhraseAsset, type TilawaSession } from 'tilawa-check';
import phrases from 'tilawa-check/assets/phrases-v1.json' with { type: 'json' };

type Inbound = { type: 'decode'; id: number; samples: Float32Array } | { type: 'init' } | { type: 'start'; run: number; surah: number; from: number; to: number } | { type: 'audio'; run: number; samples: Float32Array } | { type: 'end'; run: number } | { type: 'cancel' } | { type: 'release' };
let post: (m: unknown) => void = () => { };
let engine: ReturnType<typeof createEngine> | null = null, free: (() => Promise<void>) | null = null, session: TilawaSession | null = null, current = 0;

async function load(name: string): Promise<Response> { const r = await fetch(new URL(name, import.meta.url)); if (!r.ok) throw new Error(`${name}: ${r.status}`); return r; }
async function init(): Promise<void> {
    if (!engine) {
        ort.env.wasm.numThreads = 1; // No COOP/COEP in a Capacitor WebView.
        ort.env.wasm.wasmPaths = { wasm: new URL('./ort-wasm-simd-threaded.wasm', import.meta.url).href };
        const tier = MODEL_REGISTRY.tiers.find(t => t.tier === 'lite')!;
        const [bytes, ref] = await Promise.all([load('./models/check-lite.onnx').then(r => r.arrayBuffer()), load('./check-ref.json').then(r => r.json() as Promise<ReferenceAsset>)]);
        if (bytes.byteLength !== tier.bytes) throw new Error('Model file is incomplete');
        const backend = await ortBackend(ort as unknown as Parameters<typeof ortBackend>[0], new Uint8Array(bytes), 'onnxruntime-web/wasm', { executionProviders: ['wasm'] });
        free = () => backend.release();
        engine = createEngine({ recordEvidence: true, reference: loadReferenceIndex(ref), phrases: phrases as unknown as PhraseAsset, model: { manifest: tier.manifest, backend, supported: tier.supported } });
    }
    post({ type: 'ready' });
}
async function handle(m: Inbound): Promise<void> {
    if (m.type === 'init') return init();
    if (m.type === 'release') { session?.dispose(); session = null; engine = null; await free?.(); free = null; return; }
    if (m.type === 'cancel') { session?.dispose(); session = null; return; }
    if (m.type === 'decode') { // one phrase of dhikr, heard on its own: the phonemes only, for the tasbih to compare
        const s = engine!.startFreeRecitation();
        try { await s.pushAudio(m.samples, 16000); await s.end(); post({ type: 'decoded', id: m.id, phonemes: s.evidence().flatMap(e => e.phonemes).map(p => p.p).join('') }); }
        finally { s.dispose(); }
        return;
    }
    if (m.type === 'start') {
        session?.dispose(); current = m.run;
        const run = m.run;
        session = engine!.startMemorization({ surah: m.surah, fromAyah: m.from, toAyah: m.to });
        session.subscribe(e => {
            if (e.type === 'position') { const w = e.state === 'locked' ? e.observed[0]?.word : undefined; post({ type: 'place', run, state: e.state, ayah: w?.ayah ?? 0, word: w?.word ?? 0 }); }
            else if (e.type === 'checker') post({ type: 'flag', run, id: e.id, state: e.state, kind: e.errorClass, ayah: e.location.ayah, word: e.location.word, at: e.timeMs });
        });
        return;
    }
    if (!session || m.run !== current) return; // a run already stopped
    if (m.type === 'audio') { await session.pushAudio(m.samples, 16000); post({ type: 'heard', run: m.run, ms: m.samples.length / 16 }); }
    else { await session.end(); post({ type: 'ended', run: m.run }); session.dispose(); session = null; }
}
// Stateful inference: one message at a time.
let queue = Promise.resolve();
export function connect(to: (m: unknown) => void): (m: Inbound) => void {
    post = to;
    return m => {
        if (m.type === 'cancel' || m.type === 'release') current = -1; // queued audio of the stopped run is skipped
        queue = queue.then(() => handle(m)).catch(err => post({ type: 'error', message: err instanceof Error ? err.message : String(err) }));
    };
}
