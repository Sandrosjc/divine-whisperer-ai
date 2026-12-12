// Fallback legado do gerador original. O fluxo principal agora usa FFmpeg diretamente
// na aplicação; se este worker for acionado, seu class worker também será same-origin.
const SIMD_TEST = (() => {
  try {
    return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]));
  } catch {
    return false;
  }
})();

let ffmpeg = null;

async function loadEngine() {
  if (ffmpeg) return ffmpeg;
  const moduleUrl = "https://esm.sh/@ffmpeg/ffmpeg@0.12.10";
  const { FFmpeg } = await import(moduleUrl);
  const instance = new FFmpeg();
  const coreBase = SIMD_TEST
    ? "https://unpkg.com/@ffmpeg/core@0.12.10/dist/esm"
    : "https://unpkg.com/@ffmpeg/core-st@0.12.10/dist/esm";
  await instance.load({
    coreURL: coreBase + "/ffmpeg-core.js",
    wasmURL: coreBase + "/ffmpeg-core.wasm",
    classWorkerURL: new URL("/ffmpeg/worker.js", self.location.origin).href,
  });
  ffmpeg = instance;
  return ffmpeg;
}

self.onmessage = async event => {
  const { id, command, files, args } = event.data || {};
  try {
    const engine = await loadEngine();
    if (command === "write") {
      for (const file of files || []) await engine.writeFile(file.name, file.data);
      self.postMessage({ id, ok: true, stage: "loaded" });
      return;
    }
    if (command === "exec") {
      engine.on("progress", ({ progress }) => self.postMessage({ id, stage: "progress", progress }));
      engine.on("log", ({ message }) => self.postMessage({ id, stage: "log", message }));
      const code = await engine.exec(args || []);
      self.postMessage({ id, ok: code === 0, code });
      return;
    }
    if (command === "read") {
      const data = await engine.readFile(event.data.name);
      self.postMessage({ id, ok: true, data }, [data.buffer]);
      return;
    }
    if (command === "delete") {
      for (const name of files || []) {
        try { await engine.deleteFile(name); } catch { /* ignore cleanup errors */ }
      }
      self.postMessage({ id, ok: true });
      return;
    }
    throw new Error("Comando desconhecido: " + command);
  } catch (error) {
    self.postMessage({ id, ok: false, error: error instanceof Error ? error.message : String(error) });
  }
};
