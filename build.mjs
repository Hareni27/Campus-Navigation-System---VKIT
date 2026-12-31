// Production bundler: builds dist/ with minified, comment-free assets and strips dev/test/source files.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const ROOT = process.cwd();
const DIST = path.join(ROOT, "dist");

fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(DIST, { recursive: true });

// Safe string/template-aware JS comment & whitespace minifier (preserves string literals, regexes, and template strings)
function minifyJS(code) {
  let out = "";
  let i = 0;
  const n = code.length;
  let prevToken = "";
  while (i < n) {
    const ch = code[i];
    const next = code[i + 1];
    // Line comment
    if (ch === "/" && next === "/") {
      i += 2;
      while (i < n && code[i] !== "\n") i++;
      continue;
    }
    // Block comment
    if (ch === "/" && next === "*") {
      i += 2;
      while (i < n && !(code[i] === "*" && code[i + 1] === "/")) i++;
      i += 2;
      continue;
    }
    // String or template literal
    if (ch === "'" || ch === '"' || ch === "`") {
      const q = ch;
      let lit = ch;
      i++;
      while (i < n) {
        const c = code[i];
        lit += c;
        if (c === "\\" && i + 1 < n) {
          i++;
          lit += code[i];
        } else if (c === q) {
          i++;
          break;
        }
        i++;
      }
      out += lit;
      prevToken = q;
      continue;
    }
    // Regex literal heuristic
    if (ch === "/" && "(=,:[!&|?{};\n".includes(prevToken || "\n")) {
      let rx = "/";
      i++;
      let inClass = false;
      while (i < n) {
        const c = code[i];
        rx += c;
        if (c === "\\" && i + 1 < n) {
          i++;
          rx += code[i];
        } else if (c === "[") {
          inClass = true;
        } else if (c === "]") {
          inClass = false;
        } else if (c === "/" && !inClass) {
          i++;
          while (i < n && /[a-z]/i.test(code[i])) {
            rx += code[i++];
          }
          break;
        }
        i++;
      }
      out += rx;
      prevToken = "/";
      continue;
    }
    // Collapse consecutive whitespace (keep single newline or space where identifiers/keywords meet)
    if (/\s/.test(ch)) {
      let hasNewline = ch === "\n";
      while (i + 1 < n && /\s/.test(code[i + 1])) {
        i++;
        if (code[i] === "\n") hasNewline = true;
      }
      const prevChar = out[out.length - 1] || "";
      const nextChar = code[i + 1] || "";
      const idChar = /[A-Za-z0-9_$]/;
      if (hasNewline && prevChar && prevChar !== ";" && prevChar !== "{" && prevChar !== "," && nextChar) {
        out += "\n";
      } else if (idChar.test(prevChar) && idChar.test(nextChar)) {
        out += " ";
      } else if ((prevChar === "+" && nextChar === "+") || (prevChar === "-" && nextChar === "-")) {
        out += " ";
      }
      i++;
      continue;
    }
    out += ch;
    prevToken = ch;
    i++;
  }
  return out.trim();
}

function minifyCSS(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([{}:;,])\s*/g, "$1")
    .replace(/;}/g, "}")
    .trim();
}

function minifyHTML(code) {
  return code
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/>\s+</g, "><")
    .trim();
}

const jsBundle = [
  fs.readFileSync(path.join(ROOT, "js/data.js"), "utf8"),
  fs.readFileSync(path.join(ROOT, "js/app.js"), "utf8"),
  fs.readFileSync(path.join(ROOT, "js/Maps.js"), "utf8"),
]
  .map(minifyJS)
  .join(";\n");

const cssBundle = [
  fs.readFileSync(path.join(ROOT, "css/style.css"), "utf8"),
  fs.readFileSync(path.join(ROOT, "css/theme.css"), "utf8"),
]
  .map(minifyCSS)
  .join("\n");

const jsHash = crypto.createHash("sha256").update(jsBundle).digest("hex").slice(0, 8);
const cssHash = crypto.createHash("sha256").update(cssBundle).digest("hex").slice(0, 8);
const jsName = `bundle.${jsHash}.js`;
const cssName = `bundle.${cssHash}.css`;

fs.writeFileSync(path.join(DIST, jsName), jsBundle, "utf8");
fs.writeFileSync(path.join(DIST, cssName), cssBundle, "utf8");

// Rewrite index.html to point to single hashed bundles (no raw js/ or css/ paths exposed)
let indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
indexHtml = indexHtml
  .replace('<link rel="stylesheet" href="css/style.css">', `<link rel="stylesheet" href="${cssName}">`)
  .replace('<link rel="stylesheet" href="css/theme.css">', "")
  .replace('<script src="js/data.js"></script>', "")
  .replace('<script src="js/app.js"></script>', "")
  .replace('<script src="js/Maps.js"></script>', `<script src="${jsName}"></script>`);
fs.writeFileSync(path.join(DIST, "index.html"), minifyHTML(indexHtml), "utf8");

const introHtml = fs.readFileSync(path.join(ROOT, "intro.html"), "utf8");
fs.writeFileSync(path.join(DIST, "intro.html"), minifyHTML(introHtml), "utf8");

const qrHtml = fs.readFileSync(path.join(ROOT, "qr.html"), "utf8");
fs.writeFileSync(path.join(DIST, "qr.html"), minifyHTML(qrHtml), "utf8");

// Copy runtime assets only (never copy .env, test-luna.mjs, .git, .netlify, .agents, or raw js/css)
fs.cpSync(path.join(ROOT, "assets"), path.join(DIST, "assets"), { recursive: true });

console.log(`Built dist/ successfully: ${jsName} (${(jsBundle.length / 1024).toFixed(1)} KB), ${cssName} (${(cssBundle.length / 1024).toFixed(1)} KB)`);
