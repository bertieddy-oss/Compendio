/* Traduttore automatico inglese → italiano che gira sul dispositivo */
import { pipeline, env } from './transformers.min.js';

env.allowLocalModels = false;
env.useBrowserCache = true;
env.backends.onnx.wasm.wasmPaths = new URL('./', self.location.href).href;
env.backends.onnx.wasm.numThreads = 1;

let tr = null;
let loading = null;

function load() {
  if (tr) return Promise.resolve(tr);
  if (!loading) {
    loading = pipeline('translation', 'Xenova/opus-mt-en-it', {
      dtype: 'q8',
      progress_callback: p => { if (p.status === 'progress') self.postMessage({ type: 'progress', file: p.file, loaded: p.loaded, total: p.total }); }
    }).then(p => { tr = p; return p; }).catch(e => { loading = null; throw e; });
  }
  return loading;
}

self.onmessage = async e => {
  const m = e.data;
  try {
    if (m.cmd === 'load') { await load(); self.postMessage({ type: 'ready' }); return; }
    if (m.cmd === 'tr') {
      const t = await load();
      const out = [];
      for (const s of m.texts) {
        const r = await t(s, { max_new_tokens: 512 });
        out.push(Array.isArray(r) ? r[0].translation_text : r.translation_text);
      }
      self.postMessage({ type: 'out', id: m.id, out });
    }
  } catch (err) {
    self.postMessage({ type: 'error', id: m.id, msg: String(err && err.message || err) });
  }
};
