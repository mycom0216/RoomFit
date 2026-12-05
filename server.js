/** 외부 패키지 없이 정적 앱을 제공합니다. public 밖의 문서·설정 파일은 공개하지 않습니다. */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
const root = fileURLToPath(new URL("./public/", import.meta.url));
export function createApp() {
  return createServer(async (req, res) => {
    res.setHeader(
      "Content-Security-Policy",
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
    );
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "no-referrer");
    res.setHeader("Cache-Control", "no-cache");
    try {
      if (!["GET", "HEAD"].includes(req.method)) {
        res.writeHead(405);
        return res.end();
      }
      const pathname = decodeURIComponent(
        new URL(req.url, "http://localhost").pathname,
      );
      const file = resolve(
        root,
        "." + (pathname === "/" ? "/index.html" : pathname),
      );
      if (!file.startsWith(root.endsWith(sep) ? root : root + sep))
        throw new Error();
      // 정적 경로 경계 확인에 더해 브라우저에 제공할 파일 유형도 허용 목록으로 제한한다.
      const mime = {
        html: "text/html; charset=utf-8",
        css: "text/css; charset=utf-8",
        js: "text/javascript; charset=utf-8",
        svg: "image/svg+xml",
      }[file.split(".").pop()];
      if (!mime) throw new Error();
      const bytes = await readFile(file);
      res.writeHead(200, { "Content-Type": mime });
      res.end(req.method === "HEAD" ? undefined : bytes);
    } catch {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("파일을 찾을 수 없습니다.");
    }
  });
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const server = createApp();
  server.listen(Number(process.env.PORT || 3300), "127.0.0.1", () =>
    console.log("RoomFit: http://127.0.0.1:" + (process.env.PORT || 3300)),
  );
}
