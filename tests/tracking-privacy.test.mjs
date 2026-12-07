import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

/**
 * La página de revelación de códigos (/scan/<código>) nunca debe cargar
 * rastreadores ni enviar su URL a terceros: los códigos son dinero.
 */
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "src");

function resolveImport(from, specifier) {
  let base;
  if (specifier.startsWith("@/")) base = join(src, specifier.slice(2));
  else if (specifier.startsWith(".")) base = resolve(dirname(from), specifier);
  else return null; // paquete npm
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")]) {
    if (existsSync(candidate) && !candidate.endsWith("/")) {
      try { readFileSync(candidate); return candidate; } catch { /* directorio */ }
    }
  }
  return null;
}

function moduleGraph(entries) {
  const seen = new Set();
  const packages = new Set();
  const queue = [...entries];
  while (queue.length) {
    const file = queue.pop();
    if (seen.has(file)) continue;
    seen.add(file);
    const code = readFileSync(file, "utf8");
    for (const match of code.matchAll(/(?:import|export)\s[^'"]*?from\s*["']([^"']+)["']|import\(\s*["']([^"']+)["']\s*\)/g)) {
      const specifier = match[1] ?? match[2];
      const resolved = resolveImport(file, specifier);
      if (resolved) queue.push(resolved);
      else if (!specifier.startsWith(".") && !specifier.startsWith("@/")) packages.add(specifier);
    }
  }
  return { files: [...seen], packages: [...packages] };
}

test("el árbol de /scan/[uuid] no importa medición, píxeles ni tracking", () => {
  const scanDir = join(src, "app", "scan", "[uuid]");
  const { files, packages } = moduleGraph([join(scanDir, "page.tsx"), join(scanDir, "layout.tsx")]);
  assert.ok(files.length > 3, "el grafo debe incluir la vista de canje");
  const forbidden = files.filter((file) => /components\/marketing\/|components\/brand\/|app\/\(brand\)\/|lib\/marketing\/browser-analytics|lib\/tracking\//.test(file));
  assert.deepEqual(forbidden, []);
  for (const file of files) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /googletagmanager|connect\.facebook\.net|fbevents|snap\.licdn|lintrk|gtag\(|fbq\(|cal\.com/, file);
  }
  assert.deepEqual(packages.filter((name) => /analytics|gtm|pixel|tag-manager|@vercel\/analytics/.test(name)), []);
});

test("la página de canje responde con una CSP que bloquea a Google, Meta y LinkedIn", async () => {
  const { default: config } = await import("../next.config.ts");
  const rules = await config.headers();
  const scan = rules.find((rule) => rule.source === "/scan/:path*");
  const csp = scan.headers.find((header) => header.key === "Content-Security-Policy")?.value ?? "";
  const directive = (name) => csp.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${name} `)) ?? "";
  for (const name of ["script-src", "connect-src", "frame-src"]) {
    assert.ok(directive(name), `${name} presente`);
    assert.doesNotMatch(directive(name), /\*(\s|$)|google|facebook|fbcdn|licdn|linkedin|https:(\s|$)/, name);
  }
  assert.equal(scan.headers.find((header) => header.key === "Referrer-Policy")?.value, "no-referrer");
});

test("la consulta pública de bonos (/bono) no carga medición y tiene la misma CSP", async () => {
  const bonoDir = join(src, "app", "bono");
  const { files, packages } = moduleGraph([join(bonoDir, "page.tsx"), join(bonoDir, "layout.tsx")]);
  const forbidden = files.filter((file) => /components\/marketing\/|components\/brand\/|app\/\(brand\)\/|lib\/marketing\/browser-analytics|lib\/tracking\//.test(file));
  assert.deepEqual(forbidden, []);
  for (const file of files) {
    assert.doesNotMatch(readFileSync(file, "utf8"), /googletagmanager|connect\.facebook\.net|fbevents|snap\.licdn|lintrk|gtag\(|fbq\(|cal\.com/, file);
  }
  assert.deepEqual(packages.filter((name) => /analytics|gtm|pixel|tag-manager|@vercel\/analytics/.test(name)), []);

  const { default: config } = await import("../next.config.ts");
  const rules = await config.headers();
  const bono = rules.find((rule) => rule.source === "/bono");
  const scan = rules.find((rule) => rule.source === "/scan/:path*");
  const header = (rule, key) => rule.headers.find((item) => item.key === key)?.value;
  assert.equal(header(bono, "Content-Security-Policy"), header(scan, "Content-Security-Policy"));
  assert.equal(header(bono, "Referrer-Policy"), "no-referrer");
  assert.equal(header(bono, "Cache-Control"), "no-store");
});
