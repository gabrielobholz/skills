#!/usr/bin/env node
// Checks every mechanical convention of this repository. Zero dependencies.
// Usage: node scripts/lint.mjs [--base <git-ref>]
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SKILLS = join(ROOT, "skills");
const errors = [];
const fail = (msg) => errors.push(msg);

export function parseFrontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n/);
  if (!match) return null;
  const fields = {};
  for (const line of match[1].split("\n")) {
    const kv = line.match(/^([A-Za-z_-]+):\s*(.*)$/);
    if (kv) fields[kv[1]] = kv[2].replace(/^"(.*)"$/, "$1");
  }
  return { fields, body: text.slice(match[0].length) };
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    fail(`${path}: not valid JSON (${error.message})`);
    return null;
  }
}

function skillNames() {
  if (!existsSync(SKILLS)) return [];
  return readdirSync(SKILLS).filter((name) => statSync(join(SKILLS, name)).isDirectory());
}

function lintSkill(name, readme) {
  const dir = join(SKILLS, name);
  const entry = join(dir, "SKILL.md");
  const where = `skills/${name}/SKILL.md`;
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) || name.length > 64) {
    fail(`skills/${name}: directory name must be kebab-case, at most 64 characters`);
  }
  if (!existsSync(entry)) return fail(`skills/${name}: SKILL.md is missing`);

  const text = readFileSync(entry, "utf8");
  const parsed = parseFrontmatter(text);
  if (!parsed) return fail(`${where}: frontmatter is missing`);
  const { fields, body } = parsed;

  if (fields.name !== name) fail(`${where}: name "${fields.name}" must equal the directory name`);
  const description = fields.description ?? "";
  if (!description) fail(`${where}: description is missing`);
  if (description.length > 1024) fail(`${where}: description is longer than 1024 characters`);
  for (const key of Object.keys(fields)) {
    if (!["name", "description", "disable-model-invocation"].includes(key)) {
      fail(`${where}: unexpected frontmatter key "${key}"`);
    }
  }
  if (/\{\{[a-z]+\}\}/.test(text)) fail(`${where}: template placeholder left in the file`);
  if (/<!--[\s\S]*?-->/.test(body)) fail(`${where}: template comment left in the file`);
  if (!/^# .+/m.test(body)) fail(`${where}: needs one top-level heading`);

  for (const link of body.matchAll(/\]\((?!https?:|#|mailto:)([^)#\s]+)(#[^)]*)?\)/g)) {
    if (!existsSync(join(dir, link[1]))) fail(`${where}: link to "${link[1]}" does not resolve`);
  }

  const openai = join(dir, "agents", "openai.yaml");
  if (!existsSync(openai)) fail(`skills/${name}/agents/openai.yaml is missing`);
  else if (/\{\{[a-z]+\}\}/.test(readFileSync(openai, "utf8"))) {
    fail(`skills/${name}/agents/openai.yaml: template placeholder left in the file`);
  }

  if (!readme.includes(`(skills/${name}/SKILL.md)`)) {
    fail(`README.md: no line links to skills/${name}/SKILL.md`);
  }
}

function lintManifests() {
  const plugin = readJson(join(ROOT, ".claude-plugin", "plugin.json"));
  const market = readJson(join(ROOT, ".claude-plugin", "marketplace.json"));
  if (!plugin || !market) return;
  if (!/^\d+\.\d+\.\d+$/.test(plugin.version ?? "")) fail("plugin.json: version must be MAJOR.MINOR.PATCH");
  if (!market.plugins?.some((entry) => entry.name === plugin.name)) {
    fail("marketplace.json: no plugin entry matches plugin.json name");
  }
}

function lintVersionBump(base) {
  const git = (...args) => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" });
  let changed;
  try {
    changed = git("diff", "--name-only", `${base}...HEAD`).split("\n").filter(Boolean);
  } catch {
    return fail(`--base: cannot diff against "${base}"`);
  }
  if (!changed.some((path) => path.startsWith("skills/"))) return;
  let before;
  try {
    before = JSON.parse(git("show", `${base}:.claude-plugin/plugin.json`)).version;
  } catch {
    return;
  }
  const after = readJson(join(ROOT, ".claude-plugin", "plugin.json"))?.version;
  if (before === after) fail("skills/ changed but plugin.json version did not: bump it, or plugin users never get the update");
}

function main() {
  const readme = readFileSync(join(ROOT, "README.md"), "utf8");
  const names = skillNames();
  for (const name of names) lintSkill(name, readme);
  for (const link of readme.matchAll(/\(skills\/([^/)]+)\/SKILL\.md\)/g)) {
    if (!names.includes(link[1])) fail(`README.md: links to skills/${link[1]}, which does not exist`);
  }
  lintManifests();
  const baseIndex = process.argv.indexOf("--base");
  if (baseIndex !== -1) lintVersionBump(process.argv[baseIndex + 1]);

  if (errors.length) {
    for (const message of errors) console.error(`✗ ${message}`);
    console.error(`\n${errors.length} problem(s).`);
    process.exit(1);
  }
  console.log(`✓ ${names.length} skill(s) checked, no problems.`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
