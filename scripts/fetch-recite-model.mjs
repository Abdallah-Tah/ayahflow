/** Build-time download of the optional recitation-check model (Tilawa 1.0 preview, lite, CC BY 4.0).
 * Not committed: it lands in vendor/tilawa-check/ (gitignored) and build.mjs copies it into www/voice/. The checksum is
 * pinned, so a changed upstream file fails loudly. Nothing here runs inside the app, which makes no request to use it. */
import { mkdir, readFile, writeFile, rename } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const RECITE_MODEL = path.join(root, 'vendor', 'tilawa-check', 'spliced-clean-lite-1-int8.onnx');
const SHA256 = '4974de78d3c35d2542e7a24d99b747e1160d6e31e366fb68492b74a789890f1b';
const URL_ = 'https://github.com/yazinsai/tilawa/releases/download/models-v1/spliced-clean-lite-1-int8.onnx';
const good = buf => createHash('sha256').update(buf).digest('hex') === SHA256;
/** True when the verified model is on this machine. A file with another checksum stops the build. */
export async function reciteModelReady() {
    const buf = await readFile(RECITE_MODEL).catch(() => null);
    if (buf && !good(buf)) throw new Error(`${RECITE_MODEL}: checksum does not match the pinned model`);
    return Boolean(buf);
}
if (import.meta.url === `file://${process.argv[1]}`) {
    if (await reciteModelReady()) console.log('ok (already verified)');
    else {
        const res = await fetch(URL_);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const buf = Buffer.from(await res.arrayBuffer());
        if (!good(buf)) throw new Error('Checksum does not match the pinned model. Review the upstream release first.');
        await mkdir(path.dirname(RECITE_MODEL), { recursive: true });
        await writeFile(RECITE_MODEL + '.part', buf); await rename(RECITE_MODEL + '.part', RECITE_MODEL);
        console.log(`ok (${(buf.length / 1e6).toFixed(1)} MB, sha256 verified). Run npm run build.`);
    }
}
