/**
 * Leitura SEGURA de endereços (links de edital colados pelo aluno e feeds configurados).
 *
 * Por que isso existe: se o servidor abrir qualquer endereço que o aluno digitar, ele pode ser usado para alcançar a rede
 * interna (SSRF), como localhost, a nuvem (169.254.169.254) ou serviços privados. Aqui só passam endereços públicos em HTTPS,
 * com limite de tamanho, de tempo e de redirecionamentos, e só conteúdo de texto.
 *
 * Limite conhecido: a verificação de DNS e a conexão são duas etapas separadas (risco de "DNS rebinding" por troca rápida).
 * Para garantia total, rode a leitura de links atrás de um proxy de saída. Por isso a leitura de links vem DESLIGADA por padrão
 * (CLARA_EDITAIS_FETCH=1 para ligar).
 */
export class UnsafeUrlError extends Error {}
export class UnsupportedContentError extends Error {}
export class FetchFailedError extends Error {}

export function isPrivateIp(ip: string): boolean {
  const v4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
  if (v4) {
    const [a, b, c, d] = [Number(v4[1]), Number(v4[2]), Number(v4[3]), Number(v4[4])] as [
      number,
      number,
      number,
      number,
    ];
    if (a > 255 || b > 255 || c > 255 || d > 255) return true; // formato inválido: trata como inseguro
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      a >= 224 ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168) ||
      (a === 192 && b === 0) ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 198 && (b === 18 || b === 19))
    );
  }
  const low = ip.toLowerCase();
  if (low === "::" || low === "::1") return true;
  const mappedDotted = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(low);
  if (mappedDotted) return isPrivateIp(mappedDotted[1] as string);
  const mappedHex = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(low);
  if (mappedHex) {
    const hi = parseInt(mappedHex[1] as string, 16);
    const lo = parseInt(mappedHex[2] as string, 16);
    return isPrivateIp(`${hi >> 8}.${hi & 255}.${lo >> 8}.${lo & 255}`);
  }
  return /^f[cd]/.test(low) || /^fe[89ab]/.test(low); // fc00::/7 e fe80::/10
}

const BLOCKED_SUFFIXES = [".localhost", ".local", ".internal", ".lan", ".home.arpa", ".intranet"];

export function validateUrl(raw: string, opts: { allowHttp?: boolean } = {}): URL {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 2048)
    throw new UnsafeUrlError("endereço vazio ou grande demais");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new UnsafeUrlError("endereço inválido");
  }
  const okProtocol =
    url.protocol === "https:" || (opts.allowHttp === true && url.protocol === "http:");
  if (!okProtocol) throw new UnsafeUrlError("só endereços https são aceitos");
  if (url.username || url.password)
    throw new UnsafeUrlError("endereço com usuário e senha não é aceito");
  const defaultPort = url.protocol === "https:" ? "443" : "80";
  if (url.port && url.port !== defaultPort) throw new UnsafeUrlError("porta não permitida");
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (!host || host === "localhost" || BLOCKED_SUFFIXES.some((s) => host.endsWith(s)))
    throw new UnsafeUrlError("endereço interno não é permitido");
  const isIpLiteral = /^\d+\.\d+\.\d+\.\d+$/.test(host) || host.includes(":");
  if (isIpLiteral && isPrivateIp(host))
    throw new UnsafeUrlError("endereço de rede interna não é permitido");
  return url;
}

export type LookupFn = (hostname: string) => Promise<{ address: string }[]>;

async function defaultLookup(hostname: string): Promise<{ address: string }[]> {
  const { lookup } = await import("node:dns/promises");
  return lookup(hostname, { all: true });
}

const TEXT_TYPES = [
  "text/html",
  "text/plain",
  "application/xhtml+xml",
  "application/xml",
  "text/xml",
  "application/rss+xml",
  "application/atom+xml",
  "application/json",
];

export type SafeFetchOptions = {
  fetchImpl?: typeof fetch;
  lookup?: LookupFn;
  maxBytes?: number;
  timeoutMs?: number;
  maxRedirects?: number;
  allowHttp?: boolean;
  /** Cabeçalhos extras (ex.: chave de uma API gratuita). Nunca sobrescrevem o user-agent. */
  headers?: Record<string, string>;
};

export type SafeFetchResult = {
  url: string;
  contentType: string;
  text: string;
  truncated: boolean;
};

async function readCapped(
  res: Response,
  maxBytes: number,
  contentType: string,
): Promise<{ text: string; truncated: boolean }> {
  const charset = /charset=([\w-]+)/i.exec(contentType)?.[1] ?? "utf-8";
  let decoder: TextDecoder;
  try {
    decoder = new TextDecoder(charset);
  } catch {
    decoder = new TextDecoder("utf-8");
  }
  const reader = res.body?.getReader();
  if (!reader)
    return {
      text: decoder.decode(new Uint8Array(await res.arrayBuffer()).slice(0, maxBytes)),
      truncated: false,
    };
  const parts: Uint8Array[] = [];
  let total = 0;
  let truncated = false;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (total + value.length > maxBytes) {
      parts.push(value.slice(0, maxBytes - total));
      total = maxBytes;
      truncated = true;
      await reader.cancel().catch(() => undefined);
      break;
    }
    parts.push(value);
    total += value.length;
  }
  const all = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    all.set(p, off);
    off += p.length;
  }
  return { text: decoder.decode(all), truncated };
}

export async function safeFetchText(
  rawUrl: string,
  opts: SafeFetchOptions = {},
): Promise<SafeFetchResult> {
  const fetchImpl = opts.fetchImpl ?? fetch;
  const lookup = opts.lookup ?? defaultLookup;
  const maxBytes = opts.maxBytes ?? 2_000_000;
  const maxRedirects = opts.maxRedirects ?? 3;
  let current = rawUrl;
  for (let hop = 0; hop <= maxRedirects; hop++) {
    const url = validateUrl(
      current,
      opts.allowHttp === undefined ? {} : { allowHttp: opts.allowHttp },
    );
    const host = url.hostname.replace(/^\[|\]$/g, "");
    if (!/^\d+\.\d+\.\d+\.\d+$/.test(host) && !host.includes(":")) {
      let addrs: { address: string }[];
      try {
        addrs = await lookup(host);
      } catch {
        throw new FetchFailedError("não consegui encontrar esse site");
      }
      if (addrs.length === 0 || addrs.some((a) => isPrivateIp(a.address)))
        throw new UnsafeUrlError("o endereço aponta para a rede interna");
    }
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), opts.timeoutMs ?? 8000);
    let res: Response;
    try {
      res = await fetchImpl(url.toString(), {
        redirect: "manual",
        signal: ctrl.signal,
        headers: {
          accept: TEXT_TYPES.join(", "),
          ...opts.headers,
          "user-agent": "ChequettoClara/1.0 (leitor de edital)",
        },
      });
    } catch {
      throw new FetchFailedError("o site demorou demais ou não respondeu");
    } finally {
      clearTimeout(timer);
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get("location");
      if (!loc) throw new FetchFailedError("o site redirecionou sem informar para onde");
      current = new URL(loc, url).toString();
      continue;
    }
    if (!res.ok) throw new FetchFailedError(`o site respondeu com erro ${res.status}`);
    const contentType = (res.headers.get("content-type") ?? "").toLowerCase();
    const base = contentType.split(";")[0]?.trim() ?? "";
    if (base === "application/pdf") throw new UnsupportedContentError("o link é um PDF");
    if (!TEXT_TYPES.includes(base))
      throw new UnsupportedContentError(
        `tipo de arquivo não suportado (${base || "desconhecido"})`,
      );
    const { text, truncated } = await readCapped(res, maxBytes, contentType);
    return { url: url.toString(), contentType: base, text, truncated };
  }
  throw new FetchFailedError("redirecionamentos demais");
}

/** Mensagem simples, em português, para explicar ao aluno por que o link não foi lido. */
export function explicarFalha(e: unknown): string {
  if (e instanceof UnsupportedContentError)
    return `${e.message}. Abra o arquivo, copie o texto do conteúdo programático e cole aqui`;
  if (e instanceof UnsafeUrlError) return "esse endereço não pode ser aberto por segurança";
  if (e instanceof FetchFailedError) return e.message;
  return "não consegui abrir o link";
}
