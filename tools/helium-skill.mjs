// Publishes the Helium skill from its one source, helium/skill/SKILL.md:
//   1. helium/helium-skill.zip, the download (a "helium" folder with SKILL.md inside, as Claude expects)
//   2. the copy-by-hand text in helium/guides/claude-skill.html
// Run after editing the skill: node tools/helium-skill.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { crc32, deflateRawSync } from "node:zlib";

const root = new URL("..", import.meta.url);
const file = (p) => new URL(p, root);
const text = readFileSync(file("helium/skill/SKILL.md"), "utf8").replace(/\r\n/g, "\n");

const meta = text.match(/^---\nname: (.+)\ndescription: (.+)\n---\n/);
if (!meta) throw new Error("SKILL.md must start with name and description.");
if (meta[1] !== "helium") throw new Error("The folder in the zip must match the skill's name.");
if (meta[2].length > 200) throw new Error(`The description is ${meta[2].length} characters; Claude allows 200.`);
if (/[\u2013\u2014]/.test(text)) throw new Error("No long dashes in the skill.");

// A zip with one file. Fixed date, so the same text always gives the same zip.
const name = Buffer.from("helium/SKILL.md");
const data = Buffer.from(text);
const packed = deflateRawSync(data, { level: 9 });
const DATE = ((2026 - 1980) << 9) | (12 << 5) | 13;
const common = Buffer.alloc(26);
common.writeUInt16LE(20, 0); // version needed
common.writeUInt16LE(0x0800, 2); // UTF-8 names
common.writeUInt16LE(8, 4); // deflate
common.writeUInt16LE(0, 6);
common.writeUInt16LE(DATE, 8);
common.writeUInt32LE(crc32(data), 10);
common.writeUInt32LE(packed.length, 14);
common.writeUInt32LE(data.length, 18);
common.writeUInt16LE(name.length, 22);
const sig = (n) => { const b = Buffer.alloc(4); b.writeUInt32LE(n); return b; };
const local = Buffer.concat([sig(0x04034b50), common, name, packed]);
const madeBy = Buffer.alloc(2); madeBy.writeUInt16LE(20);
const central = Buffer.concat([sig(0x02014b50), madeBy, common, Buffer.alloc(14), name]);
const end = Buffer.alloc(18);
end.writeUInt16LE(1, 4); end.writeUInt16LE(1, 6);
end.writeUInt32LE(central.length, 8); end.writeUInt32LE(local.length, 12);
writeFileSync(file("helium/helium-skill.zip"), Buffer.concat([local, central, sig(0x06054b50), end]));

const page = file("helium/guides/claude-skill.html");
const html = readFileSync(page, "utf8");
const esc = text.trim().replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const slot = /(<!-- helium:skill -->)[\s\S]*?(<!-- \/helium:skill -->)/;
if (!slot.test(html)) throw new Error("claude-skill.html has no helium:skill markers.");
writeFileSync(page, html.replace(slot, (_, a, b) => `${a}<pre class="skill-text" id="skill-text" tabindex="0"><code>${esc}</code></pre>${b}`));
console.log(`helium-skill.zip and the copy text are up to date (${text.split(/\s+/).length} words).`);
