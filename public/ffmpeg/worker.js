// Same-origin FFmpeg class worker for @ffmpeg/ffmpeg 0.12.x.
// Kept self-contained so the browser never resolves worker.js from esm.sh.
const FFMessageType = {
  LOAD: "LOAD", EXEC: "EXEC", WRITE_FILE: "WRITE_FILE", READ_FILE: "READ_FILE",
  DELETE_FILE: "DELETE_FILE", RENAME: "RENAME", CREATE_DIR: "CREATE_DIR",
  LIST_DIR: "LIST_DIR", DELETE_DIR: "DELETE_DIR", ERROR: "ERROR",
  MOUNT: "MOUNT", UNMOUNT: "UNMOUNT", LOG: "LOG", PROGRESS: "PROGRESS"
};
const ERROR_UNKNOWN_MESSAGE_TYPE = new Error("unknown message type");
const ERROR_NOT_LOADED = new Error("ffmpeg is not loaded, call `await ffmpeg.load()` first");
const ERROR_IMPORT_FAILURE = new Error("failed to import ffmpeg-core.js");
let ffmpeg;

async function load({ coreURL: requestedCoreURL, wasmURL: requestedWasmURL, workerURL: requestedWorkerURL }) {
  let coreURL = requestedCoreURL || "https://unpkg.com/@ffmpeg/core@0.12.6/dist/umd/ffmpeg-core.js";
  try {
    // importScripts is unavailable in module workers; the fallback below is expected.
    importScripts(coreURL);
  } catch {
    if (!requestedCoreURL) coreURL = coreURL.replace("/umd/", "/esm/");
    const imported = await import(/* @vite-ignore */ coreURL);
    self.createFFmpegCore = imported.default;
    if (!self.createFFmpegCore) throw ERROR_IMPORT_FAILURE;
  }
  const wasmURL = requestedWasmURL || coreURL.replace(/.js$/g, ".wasm");
  const workerURL = requestedWorkerURL || coreURL.replace(/.js$/g, ".worker.js");
  ffmpeg = await self.createFFmpegCore({
    mainScriptUrlOrBlob: `${coreURL}#${btoa(JSON.stringify({ wasmURL, workerURL }))}`
  });
  ffmpeg.setLogger((data) => self.postMessage({ type: FFMessageType.LOG, data }));
  ffmpeg.setProgress((data) => self.postMessage({ type: FFMessageType.PROGRESS, data }));
  return true;
}
function exec({ args, timeout = -1 }) {
  ffmpeg.setTimeout(timeout);
  ffmpeg.exec(...args);
  const result = ffmpeg.ret;
  ffmpeg.reset();
  return result;
}
function writeFile({ path, data }) { ffmpeg.FS.writeFile(path, data); return true; }
function readFile({ path, encoding }) { return ffmpeg.FS.readFile(path, { encoding }); }
function deleteFile({ path }) { ffmpeg.FS.unlink(path); return true; }
function rename({ oldPath, newPath }) { ffmpeg.FS.rename(oldPath, newPath); return true; }
function createDir({ path }) { ffmpeg.FS.mkdir(path); return true; }
function listDir({ path }) {
  return ffmpeg.FS.readdir(path).map((name) => {
    const stat = ffmpeg.FS.stat(`${path}/${name}`);
    return { name, isDir: ffmpeg.FS.isDir(stat.mode) };
  });
}
function deleteDir({ path }) { ffmpeg.FS.rmdir(path); return true; }
function mount({ fsType, options, mountPoint }) {
  const fs = ffmpeg.FS.filesystems[fsType];
  if (!fs) return false;
  ffmpeg.FS.mount(fs, options, mountPoint);
  return true;
}
function unmount({ mountPoint }) { ffmpeg.FS.unmount(mountPoint); return true; }

self.onmessage = async ({ data: { id, type, data } }) => {
  const transfers = [];
  let result;
  try {
    if (type !== FFMessageType.LOAD && !ffmpeg) throw ERROR_NOT_LOADED;
    switch (type) {
      case FFMessageType.LOAD: result = await load(data); break;
      case FFMessageType.EXEC: result = exec(data); break;
      case FFMessageType.WRITE_FILE: result = writeFile(data); break;
      case FFMessageType.READ_FILE: result = readFile(data); break;
      case FFMessageType.DELETE_FILE: result = deleteFile(data); break;
      case FFMessageType.RENAME: result = rename(data); break;
      case FFMessageType.CREATE_DIR: result = createDir(data); break;
      case FFMessageType.LIST_DIR: result = listDir(data); break;
      case FFMessageType.DELETE_DIR: result = deleteDir(data); break;
      case FFMessageType.MOUNT: result = mount(data); break;
      case FFMessageType.UNMOUNT: result = unmount(data); break;
      default: throw ERROR_UNKNOWN_MESSAGE_TYPE;
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : typeof error === "string" ? error : error && typeof error === "object" && "message" in error && typeof error.message === "string" ? error.message : String(error);
    const stack = error instanceof Error ? error.stack : error && typeof error === "object" && "stack" in error && typeof error.stack === "string" ? error.stack : undefined;
    self.postMessage({ id, type: FFMessageType.ERROR, data: { type: "error", message, stack } });
    return;
  }
  if (result instanceof Uint8Array) transfers.push(result.buffer);
  self.postMessage({ id, type, data: result }, transfers);
};
