// Build a self-contained presentation file from the same production assets.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const read = (path) => readFileSync("dist/" + path, "utf8");
const html = read("index.html")
  .replace(
    /<script[^>]*src="\/([^"]+)"[^>]*><\/script>/,
    (_, src) =>
      '<script type="module">' +
      read(src).replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
  .replace(
    /<link[^>]*href="\/([^"]+\.css)"[^>]*>/,
    (_, src) => "<style>" + read(src) + "</style>",
  );
mkdirSync("offline", { recursive: true });
writeFileSync("offline/index.html", html);
