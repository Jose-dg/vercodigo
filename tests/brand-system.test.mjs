import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

/**
 * Sistema de marca (docs/brand.md): los colores solo viven en src/styles/tokens.css
 * y cada par de texto/fondo que usan los componentes cumple WCAG AA.
 */
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BRAND_DIRS = ["src/components/brand", "src/app/(brand)"];

function files(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : /\.(tsx?|css)$/.test(name) ? [path] : [];
  });
}

test("componentes y páginas de marca no usan colores sueltos: solo tokens", () => {
  const offenders = [];
  for (const file of BRAND_DIRS.flatMap((dir) => files(join(root, dir)))) {
    const code = readFileSync(file, "utf8");
    for (const match of code.matchAll(/#[0-9a-f]{3,8}\b|\b(?:rgba?|hsla?)\(/gi)) {
      offenders.push(`${relative(root, file)}: ${match[0]}`);
    }
    // Paleta por defecto de Tailwind (text-violet-600, bg-white, …) en lugar de tokens vc-*.
    for (const match of code.matchAll(/\b(?:text|bg|border|ring|outline|fill|stroke|from|to|via|divide|accent|decoration)-(?:white|black|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3})\b/g)) {
      offenders.push(`${relative(root, file)}: ${match[0]}`);
    }
  }
  assert.deepEqual(offenders, []);
});

function themes() {
  const css = readFileSync(join(root, "src/styles/tokens.css"), "utf8");
  const block = (selector) => {
    const start = css.indexOf(selector);
    const body = css.slice(css.indexOf("{", start) + 1, css.indexOf("}", start));
    return Object.fromEntries([...body.matchAll(/--vc-([a-z-]+):\s*(#[0-9a-f]{6})/gi)].map(([, name, hex]) => [name, hex]));
  };
  return { light: block('[data-vc-theme="light"]'), dark: block('[data-vc-theme="dark"]') };
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** Texto (4,5:1): cada combinación que aparece en src/components/brand y las páginas. */
const TEXT_PAIRS = [
  ["ink", "surface"], ["ink", "surface-raised"], ["ink", "brand-soft"],
  ["ink-muted", "surface"], ["ink-muted", "surface-raised"], ["ink-muted", "brand-soft"],
  ["brand", "surface"], ["brand", "surface-raised"], ["brand", "brand-soft"],
  ["on-brand", "brand"], ["on-accent", "accent"],
  ["success", "surface-raised"], ["danger", "surface-raised"],
];
/** Bordes de controles, íconos y anillo de foco (3:1). */
const UI_PAIRS = [
  ["ink-muted", "surface"], ["ink-muted", "surface-raised"], ["brand", "surface"], ["brand", "surface-raised"],
];

test("los pares de color de la marca cumplen el contraste mínimo en ambos temas", () => {
  const { light, dark } = themes();
  assert.equal(Object.keys(light).length, 12);
  assert.equal(Object.keys(dark).length, 12);
  const failures = [];
  for (const [name, palette] of Object.entries({ light, dark })) {
    for (const [fg, bg] of TEXT_PAIRS) {
      const ratio = contrast(palette[fg], palette[bg]);
      if (ratio < 4.5) failures.push(`${name}: ${fg}/${bg} ${ratio.toFixed(2)}`);
    }
    for (const [fg, bg] of UI_PAIRS) {
      const ratio = contrast(palette[fg], palette[bg]);
      if (ratio < 3) failures.push(`${name}: ${fg}/${bg} ${ratio.toFixed(2)} (UI)`);
    }
  }
  // Foco en oscuro y CTA de pauta: accent sobre el fondo violeta noche.
  for (const bg of ["surface", "surface-raised"]) {
    if (contrast(dark.accent, dark[bg]) < 3) failures.push(`dark: accent/${bg} (UI)`);
  }
  assert.deepEqual(failures, []);
});
