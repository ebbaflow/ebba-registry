# Ebba registry

The curated list of integrations that [Ebba](https://github.com/ebbaflow/ebba)
offers under **Integrations → Install**. It is one file,
[`registry.json`](registry.json), published at
<https://registry.ebbaflow.com/registry.json>, with its schema beside it at
<https://registry.ebbaflow.com/registry.schema.json>.

Being listed is a way to be found. Ebba installs any integration by URL whether
it is listed or not, and the install screen previews what an integration
declares before anything is written. A listing is not a security audit: read the
source at the ref you install.

## The format

`integrations` maps each install id to one entry:

```json
{
  "$schema": "https://registry.ebbaflow.com/registry.schema.json",
  "integrations": {
    "pushover": {
      "title": "Pushover",
      "description": "Sends push notifications through Pushover to a user or group key, and offers a push channel that asks and notifies people on their own Pushover keys.",
      "categories": ["notifications"],
      "url": "https://github.com/ebbaflow/ebba-contrib/archive/39eee9a4d6e1d59e3d5f5bf656da6b8517c4fcad.tar.gz",
      "ref": "39eee9a4d6e1d59e3d5f5bf656da6b8517c4fcad",
      "path": "pushover",
      "version": "1.0.0"
    }
  }
}
```

| Field         | Required | Meaning                                                                                                                   |
| ------------- | -------- | ------------------------------------------------------------------------------------------------------------------------- |
| key           | yes      | The install id the integration is offered under. It must equal the `id` in the integration's `manifest.json`.             |
| `title`       | yes      | The name the install screen shows, usually the manifest's `name`.                                                         |
| `description` | yes      | One or two plain sentences on what the integration does, usually the manifest's `description`.                            |
| `categories`  |          | Lowercase words to group it by, such as `notifications`, `weather` or `energy`.                                           |
| `url`         | yes      | An https URL of the source archive at `ref`, for example `https://github.com/<owner>/<repo>/archive/<sha>.tar.gz`.        |
| `ref`         | yes      | The immutable ref the release was made from: a 40-character commit SHA, or `refs/tags/<tag>`. A branch is refused.        |
| `path`        |          | The directory inside the archive that holds the integration, for a repository with more than one.                         |
| `version`     | yes      | The `version` in the integration's `package.json` at `ref`. Ebba compares it with an install's version to offer upgrades. |

Keep the entries in alphabetical order by id.

## Submitting an integration

Open a pull request that adds or changes one entry. In the description, say in
one sentence what the integration does and which outside service it talks to.

The `Check` workflow validates the file against the schema. For every entry the
pull request adds or changes, it then starts a throwaway Ebba and asks it to
preview the source: Ebba fetches the archive at `ref`, validates the manifest
and its dependencies, and reads `package.json`. The check fails if the preview
is refused, if the manifest's `id` is not the entry's key, or if the version
differs from `version`. Run the same checks locally:

```bash
npm install
npm run check                                            # schema and file rules
npm run check -- --preview http://127.0.0.1:8080         # preview every entry
```

`--preview` needs a running Ebba with an API key or `--no-auth`. Add
`--base <file>` to preview only the entries that differ from that copy of
`registry.json`.

A release of an integration in
[`ebbaflow/ebba-contrib`](https://github.com/ebbaflow/ebba-contrib) is a pull
request here that sets the entry's `version` and points `url` and `ref` at the
merge commit that raised it.

## Publishing

The `Publish` workflow runs on every push to `main`. It runs the check, then
deploys `registry.json` and `registry.schema.json` to GitHub Pages. Pages serves
them from its CDN with an `ETag` and a ten-minute `Cache-Control`, so a merged
change reaches every Ebba within about ten minutes. Ebba fetches the file from
the control plane and revalidates with `If-None-Match`, so most fetches are
answered `304 Not Modified`.

The site needs this one-time setup:

1. In the repository's **Settings → Pages**, set **Source** to **GitHub
   Actions** and **Custom domain** to `registry.ebbaflow.com`, then tick
   **Enforce HTTPS** once the certificate is issued.
2. In DNS for `ebbaflow.com`, add `registry` as a `CNAME` to
   `ebbaflow.github.io`.
3. In the organization's **Settings → Pages**, verify `ebbaflow.com`, so no
   other GitHub account can claim a subdomain of it.

GitHub Pages on the free plan needs the repository to be public.

## License

Apache-2.0: see [LICENSE](LICENSE).
