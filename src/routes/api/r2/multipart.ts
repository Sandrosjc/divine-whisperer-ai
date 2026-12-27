import { createFileRoute } from "@tanstack/react-router";
import { isValidAdminSession } from "@/lib/admin-session.server";

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});
const enc = (value: string) => encodeURIComponent(value).replace(/[!'()*]/g, c => "%" + c.charCodeAt(0).toString(16).toUpperCase());
const hex = (bytes: ArrayBuffer) => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, "0")).join("");
const utf8 = (s: string) => new TextEncoder().encode(s);
async function hmac(key: ArrayBuffer | Uint8Array, value: string) {
  const imported = await crypto.subtle.importKey("raw", key instanceof Uint8Array ? key : new Uint8Array(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", imported, utf8(value)));
}
async function sha256(value: string) { return hex(await crypto.subtle.digest("SHA-256", utf8(value))); }
function amzDate(date: Date) { return date.toISOString().replace(/[:-]|\.\d{3}/g, ""); }
function xmlEscape(s: string) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;"); }
function xmlUnescape(s: string) { return s.replace(/&quot;/g, '"' ).replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&"); }
function getConfig() {
  const endpoint = (process.env["R2_ENDPOINT"] || process.env["R2ENDPOINT"] || "").trim().replace(/\/+$/, "");
  const bucket = (process.env["R2_BUCKET_NAME"] || "chequetto-storage").trim();
  const access = (process.env["R2_ACCESS_KEY_ID"] || process.env["R2_ACCESS_KEYID"] || "").trim();
  const secret = (process.env["R2_SECRET_ACCESS_KEY"] || process.env["Secret_Access_Key"] || "").trim();
  if (!endpoint || !bucket || !access || !secret) throw new Error("r2_env_missing");
  try { new URL(endpoint); } catch { throw new Error("r2_invalid_endpoint"); }
  return { endpoint, bucket, access, secret };
}
async function signedRequest(method: string, key: string, query: Record<string,string>, body = "", contentType = "", extraHeaders: Record<string,string> = {}) {
  const c = getConfig();
  const base = new URL(c.endpoint);
  const path = key === "" ? "/" + enc(c.bucket) : "/" + [c.bucket, ...key.split("/")].map(enc).join("/");
  const url = new URL(base.origin + path);
  const pairs = Object.entries(query).map(([k,v]) => [enc(k),enc(v)] as const).sort((a,b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0));
  const canonicalQuery = pairs.map(([k,v]) => k + "=" + v).join("&");
  const now = new Date(), date = amzDate(now), day = date.slice(0,8), region = "auto", service = "s3";
  const payloadHash = await sha256(body);
  const headers: Record<string,string> = { host: url.host, "x-amz-content-sha256": payloadHash, "x-amz-date": date, ...extraHeaders };
  if (contentType) headers["content-type"] = contentType;
  // Normalize exactly the values that will be sent. SigV4 compares the
  // canonical headers byte-for-byte; duplicate Content-Type casing below
  // previously caused fetch to combine two values and invalidate the signature.
  const normalizedHeaders = Object.fromEntries(
    Object.entries(headers).map(([name, value]) => [name.toLowerCase(), value.trim().replace(/\s+/g, " ")])
  );
  const signedHeaders = Object.keys(normalizedHeaders).sort().join(";");
  const canonicalHeaders = Object.keys(normalizedHeaders).sort().map(k => k + ":" + normalizedHeaders[k] + "\n").join("");
  const canonicalRequest = [method, url.pathname, canonicalQuery, canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const scope = day + "/" + region + "/" + service + "/aws4_request";
  const toSign = ["AWS4-HMAC-SHA256", date, scope, await sha256(canonicalRequest)].join("\n");
  const kDate = await hmac(utf8("AWS4" + c.secret), day);
  const kRegion = await hmac(kDate, region), kService = await hmac(kRegion, service), kSigning = await hmac(kService, "aws4_request");
  const signature = hex(await crypto.subtle.sign("HMAC", await crypto.subtle.importKey("raw", kSigning, {name:"HMAC",hash:"SHA-256"}, false, ["sign"]), utf8(toSign)));
  const authorization = "AWS4-HMAC-SHA256 Credential=" + c.access + "/" + scope + ", SignedHeaders=" + signedHeaders + ", Signature=" + signature;
  const response = await fetch(url.toString() + (canonicalQuery ? "?" + canonicalQuery : ""), {
    // Send each signed header exactly once. In particular, do not add a
    // second differently-cased Content-Type key (Headers merges those values).
    method, headers: { ...normalizedHeaders, authorization },
    ...(method === "GET" || method === "HEAD" ? {} : { body }),
  });
  const text = await response.text();
  if (!response.ok) throw new Error("r2_http_" + response.status + ":" + text.slice(0,500));
  return { response, text };
}
async function presignPut(key: string, uploadId: string, partNumber: number) {
  const c = getConfig(), base = new URL(c.endpoint);
  const path = "/" + [c.bucket, ...key.split("/")].map(enc).join("/");
  const url = new URL(base.origin + path);
  const now = new Date(), date = amzDate(now), day = date.slice(0,8), region = "auto", service = "s3";
  const scope = day + "/" + region + "/" + service + "/aws4_request";
  const params: Record<string,string> = {
    "X-Amz-Algorithm":"AWS4-HMAC-SHA256",
    "X-Amz-Credential":c.access + "/" + scope,
    "X-Amz-Date":date, "X-Amz-Expires":"3600", "X-Amz-SignedHeaders":"host",
    "partNumber":String(partNumber), "uploadId":uploadId,
  };
  const query = Object.entries(params).map(([k,v])=>[enc(k),enc(v)] as const).sort((a,b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0)).map(([k,v])=>k+"="+v).join("&");
  const canonical = ["PUT",url.pathname,query,"host:"+url.host+"\n","host","UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256",date,scope,await sha256(canonical)].join("\n");
  const kd=await hmac(utf8("AWS4"+c.secret),day), kr=await hmac(kd,region), ks=await hmac(kr,service), signing=await hmac(ks,"aws4_request");
  const sig=hex(await crypto.subtle.sign("HMAC",await crypto.subtle.importKey("raw",signing,{name:"HMAC",hash:"SHA-256"},false,["sign"]),utf8(toSign)));
  return url.toString()+"?"+query+"&X-Amz-Signature="+sig;
}
export const Route = createFileRoute("/api/r2/multipart")({
  server: { handlers: {
    POST: async ({ request }) => {
      if (!(await isValidAdminSession(request))) return json(401,{error:"admin_required"});
      try {
        const body = await request.json() as { action?:string; name?:string; size?:number; type?:string; key?:string; uploadId?:string; partNumber?:number; parts?:Array<{PartNumber:number;ETag:string}>; expectedSize?:number; expectedPartCount?:number };
        const action = body.action;
        if (action === "list") {
          const c = getConfig();
          const result = await signedRequest("GET", "", { "list-type": "2", prefix: "enem/microdados/" });
          const objects = Array.from(result.text.matchAll(/<Contents>([\s\S]*?)<\/Contents>/g), match => {
            const block = match[1];
            const key = block.match(/<Key>([\s\S]*?)<\/Key>/)?.[1];
            const size = block.match(/<Size>(\d+)<\/Size>/)?.[1];
            const lastModified = block.match(/<LastModified>([\s\S]*?)<\/LastModified>/)?.[1];
            return key !== undefined && size !== undefined && lastModified !== undefined
              ? { key: xmlUnescape(key), size: Number(size), lastModified: xmlUnescape(lastModified) }
              : null;
          }).filter((object): object is { key: string; size: number; lastModified: string } => object !== null);
          return json(200, { bucket: c.bucket, endpointHost: new URL(c.endpoint).host, objects });
        }
        if (action === "initiate") {
          const name = String(body.name || "").split(/[\/]/).pop()!.replace(/[^\p{L}\p{N}._ -]/gu,"_").slice(0,180);
          const size = Number(body.size);
          if (!name || !Number.isFinite(size) || size <= 0 || size > 15 * 1024 * 1024 * 1024) return json(400,{error:"invalid_file"});
          const key = "enem/microdados/" + name;
          const result = await signedRequest("POST",key,{"uploads":""});
          const id = result.text.match(/<UploadId>([\s\S]*?)<\/UploadId>/)?.[1];
          if (!id) throw new Error("r2_upload_id_missing");
          return json(200,{key,uploadId:id,partSize:16*1024*1024});
        }
        if (action === "part") {
          const key=String(body.key||""), id=String(body.uploadId||""), n=Number(body.partNumber);
          if (!key.startsWith("enem/microdados/") || !id || !Number.isInteger(n) || n<1 || n>10000) return json(400,{error:"invalid_part"});
          return json(200,{url:await presignPut(key,id,n)});
        }

        if (action === "list-parts") {
          const key=String(body.key||""), id=String(body.uploadId||"");
          if (!key.startsWith("enem/microdados/") || !id) return json(400,{error:"invalid_list_parts"});
          const result=await signedRequest("GET",key,{"uploadId":id});
          const parts=Array.from(result.text.matchAll(/<Part>([\s\S]*?)<\/Part>/g),match=>{
            const block=match[1];
            const number=Number(block.match(/<PartNumber>(\d+)<\/PartNumber>/)?.[1]);
            const raw=block.match(/<ETag>([\s\S]*?)<\/ETag>/)?.[1]||"";
            const etag=raw.replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">");
            return {PartNumber:number,ETag:etag};
          }).filter(p=>Number.isInteger(p.PartNumber)&&p.PartNumber>0&&/^"[A-Fa-f0-9-]+"$/.test(p.ETag));
          return json(200,{parts});
        }
        if (action === "complete") {
          const key=String(body.key||""), id=String(body.uploadId||""), parts=body.parts||[];
          const expectedSize=Number(body.expectedSize), expectedPartCount=Number(body.expectedPartCount);
          const expectedCountFromSize=Math.ceil(expectedSize/(16*1024*1024));
          if (!key.startsWith("enem/microdados/") || !id ||
              !Number.isSafeInteger(expectedSize) || expectedSize<=0 ||
              !Number.isInteger(expectedPartCount) || expectedPartCount!==expectedCountFromSize ||
              expectedPartCount<1 || expectedPartCount>10000 ||
              parts.length!==expectedPartCount ||
              parts.some((p,i)=>!Number.isInteger(p.PartNumber)||p.PartNumber!==i+1||!/^"[A-Fa-f0-9-]+"$/.test(p.ETag))) {
            return json(400,{error:"invalid_completion",detail:"partes ou tamanho esperado não correspondem ao arquivo original"});
          }
          const xml="<CompleteMultipartUpload>"+parts.map(p=>"<Part><PartNumber>"+p.PartNumber+"</PartNumber><ETag>"+xmlEscape(p.ETag)+"</ETag></Part>").join("")+"</CompleteMultipartUpload>";
          const completion=await signedRequest("POST",key,{"uploadId":id},xml,"application/xml");
          if (/<(?:[A-Za-z0-9_-]+:)?Error(?:\s|>)/i.test(completion.text)) {
            throw new Error("r2_complete_xml_error:"+completion.text.slice(0,300));
          }
          if (!/<CompleteMultipartUploadResult(?:\s|>)/i.test(completion.text)) {
            throw new Error("r2_complete_result_missing:"+completion.text.slice(0,300));
          }
          const verified=await signedRequest("HEAD",key,{});
          const headLength=verified.response.headers.get("content-length");
          let storedSize = headLength !== null && /^\d+$/.test(headLength) ? Number(headLength) : NaN;
          // Some R2/proxy responses omit Content-Length on HEAD. Confirm the
          // object size with a one-byte ranged GET; Content-Range carries the
          // authoritative total without downloading the full microdata file.
          if (!Number.isSafeInteger(storedSize)) {
            const ranged=await signedRequest("GET",key,{},"","",{range:"bytes=0-0"});
            const contentRange=ranged.response.headers.get("content-range") || "";
            const match=contentRange.match(/^bytes\s+0-0\/(\d+)$/i);
            if (ranged.response.status!==206 || !match) {
              throw new Error("r2_size_unverifiable:head_content_length="+String(headLength)+",content_range="+contentRange);
            }
            storedSize=Number(match[1]);
          }
          if (!Number.isSafeInteger(storedSize) || storedSize!==expectedSize) {
            throw new Error("r2_size_mismatch:expected="+expectedSize+",actual="+String(storedSize));
          }
          const c = getConfig();
          return json(200,{ok:true,verified:true,key,size:storedSize,parts:expectedPartCount,bucket:c.bucket,endpointHost:new URL(c.endpoint).host});
        }
        if (action === "abort") {
          const key=String(body.key||""), id=String(body.uploadId||"");
          if (!key.startsWith("enem/microdados/") || !id) return json(400,{error:"invalid_abort"});
          await signedRequest("DELETE",key,{"uploadId":id});
          return json(200,{ok:true});
        }
        return json(400,{error:"unknown_action"});
      } catch (error) {
        const message=error instanceof Error?error.message:"unknown";
        console.error("[r2-multipart]",message);
        return json(message==="r2_env_missing"?503:502,{error:message==="r2_env_missing"?"r2_environment_incomplete":message==="r2_invalid_endpoint"?"r2_invalid_endpoint":"r2_upload_failed",detail:message.slice(0,300)});
      }
    }
  }}
});
