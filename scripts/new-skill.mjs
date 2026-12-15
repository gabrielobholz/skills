#!/usr/bin/env node
// Creates a new skill from templates/skill and adds its line to README.md.
// Usage: node scripts/new-skill.mjs <name> "<one-sentence description>" [--user-invoked]
import { cpSync, existsSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2).filter((arg) => !arg.startsWith("--"));
const userInvoked = process.argv.includes("--user-invoked");
const [name, description] = args;

if (!name || !description || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name)) {
  console.error('Usage: node scripts/new-skill.mjs <kebab-case-name> "<one-sentence description>" [--user-invoked]');
  process.exit(1);
}

const target = join(ROOT, "skills", name);
if (existsSync(target)) {
  console.error(`skills/${name} already exists.`);
  process.exit(1);
}

const title = name.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());
const short = description.length > 60 ? `${description.slice(0, 57).trimEnd()}...` : description;
const fill = (text) =>
  text
    .replaceAll("{{name}}", name)
    .replaceAll("{{title}}", title)
    .replaceAll("{{description}}", description)
    .replaceAll("{{short}}", short.replaceAll('"', "'"));

cpSync(join(ROOT, "templates", "skill"), target, { recursive: true });
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else {
      let text = fill(readFileSync(path, "utf8"));
      if (userInvoked && entry === "SKILL.md") {
        text = text.replace(/^(description: .*\n)/m, "$1disable-model-invocation: true\n");
      }
      writeFileSync(path, text);
    }
  }
};
walk(target);

const readmePath = join(ROOT, "README.md");
const readme = readFileSync(readmePath, "utf8");
const marker = "<!-- skills:end -->";
const line = `- [**${name}**](skills/${name}/SKILL.md): ${description}${userInvoked ? " User-invoked." : ""}\n`;
if (!readme.includes(marker)) {
  console.error("README.md has no <!-- skills:end --> marker; add the line by hand:\n" + line);
} else {
  writeFileSync(readmePath, readme.replace(marker, line + marker));
}

console.log(`Created skills/${name}. Fill in SKILL.md, remove the template comments, then run: node scripts/lint.mjs`);
