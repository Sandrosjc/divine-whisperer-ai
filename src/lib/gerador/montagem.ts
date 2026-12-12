// @ts-nocheck
import type { Formato, Roteiro } from "./tipos";

type FFmpegInstance = {
  on(event: "progress", callback: (event: { progress: number }) => void): void;
  on(event: "log", callback: (event: { message: string }) => void): void;
  load(options: { coreURL: string; wasmURL: string; classWorkerURL: string }): Promise<boolean>;
  writeFile(name: string, data: Uint8Array): Promise<void>;
  exec(args: string[]): Promise<number>;
  readFile(name: string): Promise<Uint8Array>;
  deleteFile(name: string): Promise<void>;
  terminate(): void;
};

const bytes = async (blob: Blob) => new Uint8Array(await blob.arrayBuffer());
const stamp = (seconds: number) => {
  const value = Math.round(seconds * 1000);
  const parts = [Math.floor(value / 3600000), Math.floor(value / 60000) % 60, Math.floor(value / 1000) % 60, value % 1000]
    .map((part, index) => String(part).padStart(index === 3 ? 3 : 2, "0"));
  return parts.slice(0, 3).join(":") + "," + parts[3];
};

function supportsSimd() {
  try {
    return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]));
  } catch {
    return false;
  }
}

async function createEngine(onProgress?: (progress: number) => void, onLog?: (message: string) => void): Promise<FFmpegInstance> {
  // @ffmpeg/ffmpeg 0.12.10 usa um class worker explicitamente servido pela mesma origem.
  const moduleUrl = "https://esm.sh/@ffmpeg/ffmpeg@0.12.10";
  const module = await import(/* @vite-ignore */ moduleUrl) as { FFmpeg: new () => FFmpegInstance };
  const engine = new module.FFmpeg();
  engine.on("progress", ({ progress }) => onProgress?.(progress));
  engine.on("log", ({ message }) => onLog?.(message));
  const coreBase = supportsSimd()
    ? "https://unpkg.com/@ffmpeg/core@0.12.10/dist/esm"
    : "https://unpkg.com/@ffmpeg/core-st@0.12.0/dist/esm";
  await engine.load({
    coreURL: coreBase + "/ffmpeg-core.js",
    wasmURL: coreBase + "/ffmpeg-core.wasm",
    classWorkerURL: new URL("/ffmpeg/worker.js", window.location.origin).href,
  });
  return engine;
}

async function frame(image: Blob, text: string, width: number, height: number) {
  const url = URL.createObjectURL(image);
  try {
    const imageElement = new Image();
    imageElement.src = url;
    await imageElement.decode();
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Canvas indisponível");
    const scale = Math.max(width / imageElement.width, height / imageElement.height);
    const imageWidth = imageElement.width * scale;
    const imageHeight = imageElement.height * scale;
    context.drawImage(imageElement, (width - imageWidth) / 2, (height - imageHeight) / 2, imageWidth, imageHeight);
    if (text.trim()) {
      const fontSize = Math.max(24, Math.round(width * .034));
      context.font = "bold " + fontSize + "px Arial";
      context.textAlign = "center";
      const lines: string[] = [];
      let line = "";
      for (const word of text.trim().split(/\s+/)) {
        const candidate = line ? line + " " + word : word;
        if (context.measureText(candidate).width > width * .86 && line) {
          lines.push(line);
          line = word;
        } else line = candidate;
      }
      if (line) lines.push(line);
      const lineHeight = fontSize * 1.2;
      const y = height * .78 - (lines.length - 1) * lineHeight / 2;
      context.fillStyle = "rgba(0,0,0,.5)";
      context.fillRect(width * .04, y - fontSize * .8, width * .92, lines.length * lineHeight + fontSize * .5);
      context.fillStyle = "white";
      lines.forEach((value, index) => context.fillText(value, width / 2, y + index * lineHeight));
    }
    // Assinatura oficial preservada em todos os quadros renderizados.
    const bandHeight = Math.max(58, Math.round(height * .075));
    context.fillStyle = "rgba(8,13,20,.88)";
    context.fillRect(0, height - bandHeight, width, bandHeight);
    context.textAlign = "center";
    context.font = "bold " + Math.max(16, Math.round(width * .021)) + "px Arial";
    context.fillStyle = "#F7D978";
    context.fillText("Created with www.chequetto.online", width / 2, height - bandHeight * .56);
    context.font = "bold " + Math.max(14, Math.round(width * .018)) + "px Arial";
    context.fillStyle = "#FFFFFF";
    context.fillText("CHEQUETTO AI", width / 2, height - bandHeight * .19);
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("PNG falhou")), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}


async function brandOverlay(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas indisponível para assinatura.");
  const bandHeight = Math.max(58, Math.round(height * .075));
  context.fillStyle = "rgba(8,13,20,.88)";
  context.fillRect(0, height - bandHeight, width, bandHeight);
  context.textAlign = "center";
  context.font = "bold " + Math.max(16, Math.round(width * .021)) + "px Arial";
  context.fillStyle = "#F7D978";
  context.fillText("Created with www.chequetto.online", width / 2, height - bandHeight * .56);
  context.font = "bold " + Math.max(14, Math.round(width * .018)) + "px Arial";
  context.fillStyle = "#FFFFFF";
  context.fillText("CHEQUETTO AI", width / 2, height - bandHeight * .19);
  return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("PNG de assinatura falhou")),"image/png"));
}

export async function renderProject(project: Roteiro, format: Formato, cb: any = {}, resolution: "720p" | "1080p" = "720p") {
  const files: string[] = [];
  const clips: string[] = [];
  const voices: string[] = [];
  const vertical = format === "vertical";
  const scale = resolution === "1080p" ? 1.5 : 1;
  const width = Math.round((vertical ? 720 : 1280) * scale);
  const height = Math.round((vertical ? 1280 : 720) * scale);
  const logs: string[] = [];
  let engine: FFmpegInstance | null = null;
  const say = (progress: number, message: string) => cb.onProgress?.(Math.round(progress * 100), message);
  let activeProgress = { start: 0, span: 0, message: "Preparando FFmpeg" };
  const write = async (name: string, data: Uint8Array) => { await engine!.writeFile(name, data); files.push(name); };
  const exec = async (args: string[], start: number, span: number, message: string) => {
    activeProgress = { start, span, message };
    const code = await engine!.exec(args);
    if (code !== 0) throw new Error("FFmpeg encerrou a operação com código " + code + (logs.length ? ": " + logs.slice(-12).join("\n") : ""));
    say(start + span, message);
  };
  try {
    engine = await createEngine(progress => {
      say(activeProgress.start + Math.max(0, Math.min(1, progress)) * activeProgress.span, activeProgress.message);
    }, message => {
      logs.push(message);
      if (logs.length > 30) logs.shift();
      cb.onLog?.(message);
    });
    for (let index = 0; index < project.cenas.length; index++) {
      const scene = project.cenas[index];
      const source = scene.imagemBlob instanceof Blob ? scene.imagemBlob : scene.imagem ? await fetch(scene.imagem).then(response => {
        if (!response.ok) throw new Error("Não foi possível carregar a imagem da cena " + (index + 1));
        return response.blob();
      }) : null;
      if (!source) throw new Error("Imagem ausente na cena " + (index + 1));
      await write("frame" + index + ".png", await bytes(await frame(source, scene.legenda || scene.narracao, width, height)));
      clips.push("clip" + index + ".mp4");
      if (scene.audio instanceof Blob) {
        await write("voice" + index + ".mp3", await bytes(scene.audio));
        voices.push("voice" + index + ".mp3");
      }
      say((index + 1) / project.cenas.length * .18, "Preparando cena " + (index + 1));
    }

    for (let index = 0; index < project.cenas.length; index++) {
      const duration = project.cenas[index].duracao_seg;
      const motion = index % 2 === 0
        ? `zoompan=z='min(zoom+0.0015,1.2)':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s=${width}x${height}:fps=30`
        : `zoompan=z='if(eq(on,1),1.12,max(1.0,zoom-0.0015))':d=1:x='min(iw-iw/zoom,max(0,(iw-iw/zoom)*on/${Math.max(1,Math.round(duration*30))}))':y='ih/2-(ih/zoom/2)':s=${width}x${height}:fps=30`;
      if (project.cenas[index].videoBlob instanceof Blob) {
        await exec(["-y","-stream_loop","-1","-i","video"+index+".mp4","-i","brand"+index+".png","-t",String(duration),
          "-filter_complex",`[0:v]scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},${motion},format=yuv420p[v];[v][1:v]overlay=0:0:format=auto,fade=t=in:st=0:d=0.3,fade=t=out:st=${Math.max(0,duration-0.4).toFixed(2)}:d=0.4[outv]`,
          "-map","[outv]","-an","-c:v","libx264","-preset","ultrafast","-crf","24","-pix_fmt","yuv420p","-shortest",clips[index]],.18+index/project.cenas.length*.34,.34/project.cenas.length,"Renderizando vídeo de apoio "+(index+1));
      } else {
        await exec(["-y","-loop","1","-i","frame"+index+".png","-t",String(duration),
          "-vf",`scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height},${motion},format=yuv420p,fade=t=in:st=0:d=0.3,fade=t=out:st=${Math.max(0,duration-0.4).toFixed(2)}:d=0.4`,
          "-an","-c:v","libx264","-preset","ultrafast","-crf","24","-pix_fmt","yuv420p",clips[index]],.18+index/project.cenas.length*.34,.34/project.cenas.length,"Renderizando cena dinâmica "+(index+1));
      }
      await engine.deleteFile("frame" + index + ".png");
    }

    const concat = clips.map(name => "file '" + name + "'").join("\n");
    await write("clips.txt", new TextEncoder().encode(concat));
    await exec(["-y", "-f", "concat", "-safe", "0", "-i", "clips.txt", "-c", "copy", "base.mp4"], .60, .08, "Unindo cenas");
    const base = await engine.readFile("base.mp4");

    let voiceBlob: Blob | null = null;
    if (voices.length === project.cenas.length && voices.length > 0) {
      const list = voices.map(name => "file '" + name + "'").join("\n");
      await write("voices.txt", new TextEncoder().encode(list));
      await exec(["-y", "-f", "concat", "-safe", "0", "-i", "voices.txt", "-c:a", "libmp3lame", "-b:a", "128k", "-ar", "44100", "voice.mp3"], .62, .03, "Unindo narração MP3");
      const voice = await engine.readFile("voice.mp3");
      voiceBlob = new Blob([voice], { type: "audio/mpeg" });
    }

    // A trilha de fundo é opcional: indisponibilidade nunca interrompe a montagem.
    let music = false;
    try {
      const response = await fetch("/api/videos/music", { cache: "no-store" });
      if (response.ok) {
        const contentType = response.headers.get("content-type") || "";
        const data = await response.arrayBuffer();
        if (data.byteLength > 1024 && (contentType.includes("audio/") || contentType.includes("octet-stream"))) {
          await write("music.mp3", new Uint8Array(data));
          music = true;
        }
      }
    } catch {
      music = false;
    }

    const makeArgs = (output: string, withVoice: boolean) => {
      const args = ["-y", "-i", "base.mp4"];
      if (withVoice && voiceBlob) args.push("-i", "voice.wav");
      if (music) args.push("-i", "music.mp3");
      if (withVoice && voiceBlob && music) args.push("-filter_complex", "[1:a]volume=1[v];[2:a]volume=0.12[bg];[v][bg]amix=inputs=2:duration=first[a]", "-map", "0:v", "-map", "[a]");
      else if (withVoice && voiceBlob) args.push("-map", "0:v", "-map", "1:a");
      else if (music) args.push("-filter_complex", "[1:a]volume=0.12[a]", "-map", "0:v", "-map", "[a]");
      else args.push("-map", "0:v", "-an");
      args.push("-c:v", "copy", "-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-shortest", output);
      return args;
    };

    if (voiceBlob) await exec(makeArgs("narrated.mp4", true), .65, .15, "Finalizando vídeo com narração e trilha");
    await exec(makeArgs("no-voice.mp4", false), .80, .14, "Finalizando vídeo sem voz");
    const noVoice = await engine.readFile("no-voice.mp4");
    let narrated: Blob | null = null;
    if (voiceBlob) narrated = new Blob([await engine.readFile("narrated.mp4")], { type: "video/mp4" });

    const srt = project.cenas.reduce((output, scene, index) => {
      const start = project.cenas.slice(0, index).reduce((total, item) => total + item.duracao_seg, 0);
      return output + `${index + 1}\n${stamp(start)} --> ${stamp(start + scene.duracao_seg)}\n${scene.legenda || scene.narracao}\n\n`;
    }, "");
    const script = project.cenas.map((scene, index) => `Cena ${index + 1} — ${scene.duracao_seg}s\n${scene.narracao}\nVisual: ${scene.descricao_visual}`).join("\n\n");
    say(1, "Exportações concluídas");
    return {
      silent: new Blob([base], { type: "video/mp4" }),
      narrated,
      noVoice: new Blob([noVoice], { type: "video/mp4" }),
      voice: voiceBlob,
      srt: new Blob([srt], { type: "text/plain" }),
      script: new Blob([script], { type: "text/plain" }),
      json: new Blob([JSON.stringify(project, null, 2)], { type: "application/json" }),
    };
  } finally {
    if (engine) {
      for (const name of files) {
        try { await engine.deleteFile(name); } catch { /* arquivo já removido */ }
      }
      engine.terminate();
    }
  }
}

export async function replaceNarration(video: Blob, audio: Blob, cb: any = {}) {
  let engine: FFmpegInstance | null = null;
  try {
    engine = await createEngine(progress => cb.onProgress?.(Math.round(progress * 100), "Aplicando narração"));
    await engine.writeFile("input.mp4", await bytes(video));
    await engine.writeFile("voice.audio", await bytes(audio));
    const code = await engine.exec(["-y", "-i", "input.mp4", "-i", "voice.audio", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-shortest", "remix.mp4"]);
    if (code !== 0) throw new Error("Não foi possível aplicar a narração ao vídeo.");
    const result = await engine.readFile("remix.mp4");
    cb.onProgress?.(100, "Narração aplicada");
    return new Blob([result], { type: "video/mp4" });
  } finally {
    if (engine) {
      for (const name of ["input.mp4", "voice.audio", "remix.mp4"]) {
        try { await engine.deleteFile(name); } catch { /* arquivo temporário */ }
      }
      engine.terminate();
    }
  }
}
