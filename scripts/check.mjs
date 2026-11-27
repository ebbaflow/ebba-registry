// Checks registry.json against registry.schema.json and the rules the schema
// cannot state. With --preview, it also asks a running Ebba to fetch and
// validate each entry's source.
//
//   npm run check
//   npm run check -- --preview http://127.0.0.1:8080 [--base old-registry.json]
//
// With --base, only the entries that differ from that file are previewed, so a
// pull request is checked for the entries it touches.

import { readFile } from "node:fs/promises";
import { parseArgs } from "node:util";
import Ajv from "ajv/dist/2020.js";

const { values: args } = parseArgs({
  options: {
    preview: { type: "string" },
    base: { type: "string" },
    file: { type: "string", default: "registry.json" },
  },
});

const registry = JSON.parse(await readFile(args.file, "utf8"));
const schema = JSON.parse(await readFile("registry.schema.json", "utf8"));
const validate = new Ajv({ allErrors: true, strict: true }).compile(schema);
if (!validate(registry)) {
  for (const e of validate.errors)
    console.error(`error: ${e.instancePath || "/"} ${e.message}`);
  process.exit(1);
}

const entries = registry.integrations;
const problems = [];

const names = Object.keys(entries);
const sorted = [...names].sort();
if (names.join("\n") !== sorted.join("\n")) {
  problems.push("integrations: keep the entries in alphabetical order by id");
}

for (const [id, e] of Object.entries(entries)) {
  // Ebba replaces the ref it finds in the URL with `ref`, so a URL naming a
  // different ref would install something other than what the entry reads.
  if (typeof e.url === "string" && !e.url.includes(e.ref)) {
    problems.push(`${id}: url does not contain ref ${e.ref}`);
  }
}

if (args.preview) {
  let base = {};
  if (args.base) {
    try {
      base = JSON.parse(await readFile(args.base, "utf8")).integrations ?? {};
    } catch (err) {
      console.log(
        `reading ${args.base} failed (${err.message}); previewing every entry`,
      );
    }
  }
  const changed = names.filter(
    (id) => JSON.stringify(entries[id]) !== JSON.stringify(base[id]),
  );
  if (changed.length === 0) console.log("no entry changed; nothing to preview");

  for (const id of changed) {
    const e = entries[id];
    const res = await fetch(
      new URL("/api/integrations/preview", args.preview),
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: e.url, ref: e.ref, path: e.path ?? "" }),
      },
    );
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      const detail = [
        body.detail,
        ...(body.errors ?? []).map((x) =>
          `${x.location ?? ""} ${x.message ?? ""}`.trim(),
        ),
      ]
        .filter(Boolean)
        .join("; ");
      problems.push(
        `${id}: Ebba refused the source (HTTP ${res.status}): ${detail || JSON.stringify(body)}`,
      );
      continue;
    }
    if (body.id !== id) {
      problems.push(`${id}: the manifest's id is "${body.id}", not "${id}"`);
    }
    if (body.version !== e.version) {
      problems.push(
        `${id}: package.json at ${e.ref} has version "${body.version ?? ""}", not "${e.version}"`,
      );
    }
    for (const w of body.warnings ?? []) console.log(`${id}: warning: ${w}`);
    console.log(
      `${id}: ${body.name} ${body.version} validates (${body.dependency_count} dependencies)`,
    );
  }
}

if (problems.length > 0) {
  for (const p of problems) console.error(`error: ${p}`);
  process.exit(1);
}
console.log(`${args.file}: ${names.length} entries OK`);
