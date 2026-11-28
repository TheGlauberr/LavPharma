// Builds the gated "Central America, country by country" checklist PDFs.
//
//   node scripts/build-checklist.mjs
//
// Source data: content/checklist/central-america.json (every fact traces to a numbered official
// source, the same sources used by the country guides and the _facts ledgers).
// Output: content/checklist/central-america.<locale>.html (the printable source) and
// public/downloads/<file>.pdf, printed with headless Chrome or Edge. Set CHROME_PATH to override.
// Not part of `npm run build`: run it by hand after changing the data and commit both outputs.
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const DATA = path.join(ROOT, "content", "checklist", "central-america.json");
const OUT_DIR = path.join(ROOT, "public", "downloads");
const LOCALES = ["en", "es"];
const DASHES = /[\u2013\u2014]/;

const BROWSERS = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function cite(numbers) {
  return numbers && numbers.length ? `<sup>${numbers.join(", ")}</sup>` : "";
}

// Items Laura still has to confirm carry a "check" note. Draft PDFs (no reviewedBy) show it in a
// yellow tag; a final build refuses to run while any note is left.
let checkLabel = "";

function check(item) {
  return item.check ? ` <mark>${escapeHtml(checkLabel)}: ${escapeHtml(item.check)}</mark>` : "";
}

function row(label, item) {
  return `<tr><th>${escapeHtml(label)}</th><td>${escapeHtml(item.text)}${cite(item.src)}${check(item)}</td></tr>`;
}

function countryPage(country, t, updated) {
  const documents = country.documents
    .map((d) => `<li>${escapeHtml(d.text)}${cite(d.src)}${check(d)}</li>`)
    .join("");
  const sources = country.sources
    .map((s) => `<li value="${s.n}"><span>${escapeHtml(s.title)}</span><br><a href="${escapeHtml(s.url)}">${escapeHtml(s.url)}</a></li>`)
    .join("");
  return `
<section class="page">
  <header class="bar"><span>LavPharma</span><span>${escapeHtml(t.shortTitle)}</span></header>
  <p class="eyebrow">${escapeHtml(t.labels.country)}</p>
  <h2>${escapeHtml(country.name)}</h2>
  <table class="facts">
    ${row(t.labels.regulator, country.regulator)}
    ${row(t.labels.holder, country.holder)}
    ${row(t.labels.timeline, country.timeline)}
    ${row(t.labels.validity, country.validity)}
    ${row(t.labels.fee, country.fee)}
  </table>
  <h3>${escapeHtml(t.labels.documents)}</h3>
  <ul class="docs">${documents}</ul>
  ${country.guide ? `<p class="guide">${escapeHtml(t.labels.guide)} <a href="${escapeHtml(country.guide)}">${escapeHtml(country.guide)}</a></p>` : ""}
  <h3 class="src-title">${escapeHtml(t.labels.sources)}</h3>
  <ol class="sources">${sources}</ol>
  <footer class="foot">${escapeHtml(t.labels.verified)} ${escapeHtml(updated)} · ${escapeHtml(t.disclaimer)}</footer>
</section>`;
}

function coverPage(t, updated, countries) {
  const list = countries.map((c) => `<li>${escapeHtml(c.name)}</li>`).join("");
  return `
<section class="page cover">
  <p class="brand">LavPharma</p>
  <h1>${escapeHtml(t.title)}</h1>
  <p class="intro">${escapeHtml(t.intro)}</p>
  <ul class="cover-list">${list}</ul>
  <div class="how">
    <h3>${escapeHtml(t.howTitle)}</h3>
    ${t.how.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}
  </div>
  <div class="contact">
    <p><strong>${escapeHtml(t.ctaTitle)}</strong></p>
    <p>${escapeHtml(t.ctaBody)}</p>
    <p>info@lavpharma.com · +503 7238 4539 · +502 3185 9189 · lavpharma.com</p>
  </div>
  <footer class="foot">${escapeHtml(t.labels.verified)} ${escapeHtml(updated)} · ${escapeHtml(t.disclaimer)}</footer>
</section>`;
}

const STYLES = `
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { margin: 0; font-family: "Segoe UI", "Helvetica Neue", Arial, sans-serif; color: #131826; font-size: 9.6pt; line-height: 1.4; }
.page { width: 210mm; height: 297mm; padding: 13mm 16mm 20mm; position: relative; page-break-after: always; overflow: hidden; }
.page:last-child { page-break-after: auto; }
.bar { display: flex; justify-content: space-between; font-size: 8.5pt; letter-spacing: .06em; text-transform: uppercase; color: #5d6679; border-bottom: 1px solid #e4e8f0; padding-bottom: 3mm; margin-bottom: 6mm; }
.bar span:first-child { color: #1E4FAA; font-weight: 700; }
.eyebrow { font-size: 8.5pt; letter-spacing: .08em; text-transform: uppercase; color: #1E4FAA; margin: 0 0 1mm; font-weight: 600; }
h1 { font-size: 30pt; line-height: 1.08; letter-spacing: -.02em; margin: 0 0 6mm; }
h2 { font-size: 22pt; letter-spacing: -.02em; margin: 0 0 4mm; }
h3 { font-size: 10.5pt; margin: 4.5mm 0 1.5mm; }
sup { font-size: 6.5pt; color: #1E4FAA; margin-left: 1px; }
mark { background: #fff3b0; color: #5c4400; font-size: 8pt; padding: 0 1mm; border-radius: 2px; }
a { color: #1E4FAA; text-decoration: none; word-break: break-all; }
.facts { width: 100%; border-collapse: collapse; }
.facts th { width: 32%; text-align: left; vertical-align: top; font-weight: 600; color: #3D4456; background: #f3f5f9; padding: 1.6mm 3mm; border-top: 1px solid #e4e8f0; }
.facts td { padding: 1.6mm 3mm; border-top: 1px solid #e4e8f0; vertical-align: top; }
.facts tr:last-child th, .facts tr:last-child td { border-bottom: 1px solid #e4e8f0; }
.docs { margin: 0; padding-left: 5mm; }
.docs li { margin: .5mm 0; }
.guide { margin: 4mm 0 0; font-size: 9.5pt; }
.src-title { font-size: 8.5pt; color: #5d6679; margin-top: 4mm; }
.sources { margin: 0; padding-left: 5mm; font-size: 7pt; color: #5d6679; line-height: 1.3; }
.sources li { margin: .3mm 0; }
.foot { position: absolute; left: 17mm; right: 17mm; bottom: 8mm; font-size: 7pt; color: #9aa3b5; border-top: 1px solid #e4e8f0; padding-top: 2mm; }
.cover { background: #2a2f3d; color: #f2f4f8; }
.cover .brand { font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: #7fb0f2; margin: 10mm 0 24mm; }
.cover .intro { font-size: 12.5pt; color: #d5dbe6; max-width: 150mm; }
.cover-list { list-style: none; padding: 0; margin: 8mm 0; display: flex; flex-wrap: wrap; gap: 2mm; }
.cover-list li { border: 1px solid #4a5268; border-radius: 99px; padding: 1.2mm 4mm; font-size: 10pt; }
.cover .how { margin-top: 10mm; color: #d5dbe6; max-width: 160mm; }
.cover .how h3 { color: #f2f4f8; }
.cover .how p { margin: 1.5mm 0; }
.cover .contact { margin-top: 12mm; border-top: 1px solid #4a5268; padding-top: 5mm; color: #d5dbe6; }
.cover .contact p { margin: 1mm 0; }
.cover .foot { color: #8f99ad; border-color: #4a5268; }
`;

function renderHtml(t, updated, lang) {
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<title>${escapeHtml(t.title)}</title>
<style>${STYLES}</style>
</head>
<body>
${coverPage(t, updated, t.countries)}
${t.countries.map((c) => countryPage(c, t, updated)).join("\n")}
</body>
</html>
`;
}

// Source lists are written once in "en"; other locales may say "__SAME_AS_EN__" to reuse them.
function withSharedSources(t, en) {
  const countries = t.countries.map((c, i) => ({
    ...c,
    sources: c.sources === "__SAME_AS_EN__" ? en.countries[i].sources : c.sources,
  }));
  return { ...t, countries };
}

function findBrowser() {
  const found = BROWSERS.find((p) => fs.existsSync(p));
  if (!found) {
    throw new Error("No Chrome or Edge found. Set CHROME_PATH to a Chromium based browser.");
  }
  return found;
}

function printPdf(browser, htmlFile, pdfFile) {
  execFileSync(browser, [
    "--headless=new",
    "--disable-gpu",
    "--no-pdf-header-footer",
    `--print-to-pdf=${pdfFile}`,
    pathToFileURL(htmlFile).href,
  ], { stdio: "ignore" });
  if (!fs.existsSync(pdfFile)) throw new Error(`PDF was not written: ${pdfFile}`);
}

function main() {
  const raw = fs.readFileSync(DATA, "utf8");
  if (DASHES.test(raw)) throw new Error(`${DATA} contains an em or en dash; use a comma, colon or period`);
  const data = JSON.parse(raw);
  const pending = (raw.match(/"check":/g) ?? []).length;
  if (data.reviewedBy && pending > 0) {
    throw new Error(`reviewedBy is set but ${pending} "check" note(s) remain in ${DATA}`);
  }
  const browser = findBrowser();
  fs.mkdirSync(OUT_DIR, { recursive: true });

  for (const locale of LOCALES) {
    const t = withSharedSources(data[locale], data.en);
    checkLabel = data.reviewedBy ? "" : t.labels.check;
    const htmlFile = path.join(ROOT, "content", "checklist", `central-america.${locale}.html`);
    const pdfFile = path.join(OUT_DIR, t.file);
    fs.writeFileSync(htmlFile, renderHtml(t, data.updated, locale));
    printPdf(browser, htmlFile, pdfFile);
    console.log(`build-checklist: ${path.relative(ROOT, pdfFile)}`);
  }
}

main();
