# AGENTS.md

The single source of guidance for agents working in this repository. `CLAUDE.md` imports it and adds nothing.

This is the public skill collection of Gabriel Obholz, a design engineer. One skill lives in each directory under `skills/`. It ships through `npx skills add gabrielobholz/skills` and as the Claude Code plugin `gabriel`, so skills-CLI users type `/<skill>` and plugin users `/gabriel:<skill>`.

## Everything here is public

- Everything in this repository is written fresh, in Gabriel's own words, from his own practice. Values that come from someone else's published work are credited with a link.
- Never copy from private notes or from other people's skills into this repository.
- No summaries of paid content, no reverse-engineered code, no personal data, no tokens, no internal planning.
- Never publish a release, change the repository's settings or post about it on your own.

## Layout

```
skills/<name>/SKILL.md        entry file, the only file an agent always reads
skills/<name>/<topic>.md      supporting files, linked from SKILL.md at the point of need
skills/<name>/agents/openai.yaml   display name and one-line description for Codex
templates/skill/              starting point for a new skill
scripts/new-skill.mjs         creates a skill from the template and adds its README line
scripts/lint.mjs              checks every mechanical convention
.claude-plugin/               plugin and marketplace manifests
```

## Add a skill

```bash
node scripts/new-skill.mjs <name> "<one-sentence description>" [--user-invoked]
```

Fill in `SKILL.md`, delete every template comment, then run the checks.

## Run the checks before you finish

```bash
node scripts/lint.mjs --base origin/main
```

The linter enforces the mechanical conventions: frontmatter, the README line, links, leftover template text and the manifests. `--base` fails when `skills/` changed and `version` in `.claude-plugin/plugin.json` did not, because plugin users only receive an update when that number changes.

A mistake you see twice becomes a check in `scripts/lint.mjs`, not a new sentence here.

## Two kinds of skill

- **A knowledge skill** holds what is true about a topic, such as motion or mobile web. It applies whenever the topic comes up, so the model may invoke it.
- **A procedure skill** holds steps, such as auditing a page or building variants. Make it user-invoked with `disable-model-invocation: true` when only a person knows it is wanted. That covers a skill that writes throwaway code, runs unattended or commits.

## One rule, one skill

Each rule lives in exactly one skill. Before adding a rule, check which skill owns the topic and put it there. Other skills point to the owner by name in backticks, because each directory ships on its own and cannot link across.

## What an entry file says

- **Frontmatter** with `name`, equal to the directory name, and `description`. The description is one or two plain sentences on what the skill does for the user.
- **A two-sentence opener** on what the skill is and what it does. Never why the topic matters.
- **A calibration section** on how hard to press. It says which values are exact, what is a finding and what is a preference, and when the right answer is to change nothing.
- **Headings that state the rule**, such as `Exits are quieter than enters` over `Exit animations`.
- **Exact values.** Properties, numbers and units, with the context each value applies in.
- **A `Before you finish` table** whose left column is something to search the code for.

Keep `SKILL.md` short enough to read in full. Longer recipes and code go in a supporting file, linked where they are needed. A supporting file never repeats a principle, and `SKILL.md` never repeats a recipe.

## How the prose reads

- English, plain and prescriptive.
- Skills tell agents to match the target project's styling system and component library, never to impose one.
- Prefer wording that cannot go stale, such as "every skill in this repository" over a count.
- After an edit, read each sentence and ask what it changes. Cut any sentence that is not an instruction, a fact or a number.
