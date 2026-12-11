# Contributing to Registry

Registry's immediate upstream scaffold is [Roblox-Scaffold](https://github.com/Kooraseru-Hub/Roblox-Scaffold), which itself tracks Template. Model paths and DataModel mounts are configured under `config/roblox/`. The upstream revision remains unset until the initial scaffold PR is merged and verified.

Use the `source` branch to propose changes. The `main` branch is generated from this checkout for distribution.

- [Public README](content/repo/README.md) is the editable source for the README published on `main`.
- [Registry.luau](source/Registry.luau) is the library.
- [Registry documentation](content/pages/index.md) is the source for GitHub Pages.
- [Studio tests](tests/registry/Studio/README.md) and [benchmarks](tests/registry/benchmarks/README.md) describe how to reproduce results.

## Native CI

CI validates pull requests; Publish calls the same reusable CI for accepted source pushes and manual dispatches, builds historical release assets, generates documentation and stages the distribution branch. Accepted source pushes automatically reconcile declared GitHub releases and deploy validated documentation to GitHub Pages. Existing release/tag conflict policies govern whether an existing version is skipped, rejected, or explicitly replaced; the default is skip. Manual Publish defaults to rehearsal; select releases, branches, pages or roblox to explicitly retry the configured operation on the default branch, without bypassing its publication policy. Publish automatically measures changes to the configured benchmark inputs using the protected benchmark environment. Unchanged inputs reuse the published measurement. Declare a private benchmark destination in `config/benchmarks.json`; measurements run automatically.

Local archive builds use the standalone CI-Packages CLI: run `node dependencies/packages/core/dependencyLoader/index.ts --only tools.ciPackages` (or set `CI_PACKAGES_DIR` to the package directory), then run `bash .github/components/source/build/archive.sh`. Local Studio tests remain opt-in.

## Verify changes

From the repository root, set up the pinned tools and run Preflight.

```sh
node dependencies/packages/core/dependencyLoader/index.ts
node dependencies/packages/checks/preflightChecker/index.ts
node dependencies/packages/checks/preflightChecker/index.ts --rules
```

For Luau editor completion, generate the ignored root sourcemap with `node .vscode/config/luau/generate-sourcemap.cjs`. Run it again after changing the test hierarchy.

For Registry behavior changes, run `bash tests/registry/Studio/run.sh Lookup` with Node.js and Windows Roblox Studio installed. The launcher supports MSYS2, Git Bash, and WSL with Windows interop. Include the checks you ran in the pull request.

### DevForum drafts

Successful CI on a push to the protected `source` branch automatically synchronizes the existing first post. Synchronization retains delivery receipts and reconciles the newly staged repository tree; unchanged topic content does not create an edit. Pull requests only generate drafts, and release replies still require manual approval.

Edit [`topic.md`](content/devforum/main/topic.md) to change the first post independently of the public GitHub README. Rendering settings are declared in [`config.json`](config/publishing/devforum/main.json). Shared artwork remains under `content/images/`. Topic identity, upload caches and durable receipts are stored in `main:/state/devforum/`.

Publish → branches → draft produces a credential-free topic draft and generated artwork. Review the artifact's `topic.md`, PNGs, and `approval.txt`; pending upload references are intentionally unresolved. To deliver the topic, choose `post` and supply the exact approval digest. Changed source, forum content or artwork invalidates approval. Only successful public verification permits generated `main` and cache publication. `disabled` skips this coupled publication target without changing the cache.

The separate **DevForum release** workflow accepts an exact already-published tag. Its default `draft` mode saves a private DevForum composer draft, converting ShieldCN buttons to native PNG uploads. `rehearse` produces a read-only reply artifact. Accepted changes to the configured 2.0.0 reply also request a private draft. Existing drafts are preserved, not overwritten. GitHub release events and the successful Publish releases job produce drafts automatically, never replies. Review the Markdown and `announcement.json` approval digest; select `post` explicitly on the default branch with that digest to deliver or update the reply. A changed release or changed reply invalidates approval. `disabled` skips delivery. Before creating a reply, the sender reserves a durable receipt in generated `main` under `state/devforum/releases/`; an ambiguous result is never automatically resent. Topic publication preserves this directory and rejects a changed generated branch head. Both live jobs serialize on the same concurrency group. Do not manually rewrite or delete the receipt directory. The native draft workflow never publishes a reply. Review and post from the forum composer when ready; automatic image conversion is currently only implemented for native draft delivery.

Release replies are discovered by filename under the configured local topic directory; this workflow currently triggers native drafting for 2.0.0 only. Edit [`content/devforum/main/replies/2.0.0.md`](content/devforum/main/replies/2.0.0.md) to revise the announcement; the separate DevForum workflow renders it into the draft artifact and appends the stable identity marker and release link. Regenerate after editing to obtain a fresh approval. No historic release backfill is scheduled.

### Roblox model publication

Configure [`config/publishing/roblox/assets/registry/`](config/publishing/roblox/assets/registry/) and set `mode` to `publish` in `settings.json`. The asset name and description are plain text; social links are separate JSON. Experience metadata is authored in [`config/publishing/roblox/experiences/testing/`](config/publishing/roblox/experiences/testing/). Experience name and description are reconciled before public activation; genre and content ratings remain manual. The existing asset ID is in `main:/state/roblox/assets/registry.json`. The exact display name must match the existing model. Use the organization Actions secret `ROBLOX_API_KEY`, available only to intended repositories; retain the `roblox-publish` environment restricted to source. Until publishing is enabled and the state contains a valid ID, automatic uploads are disabled. Remove obsolete repository/environment copies of that secret only after verifying the organization secret works (a more specific secret overrides it).

After successful CI, accepted changes under `source/` (or the model archive builder) publish the already-built RBXM to the configured existing asset. Documentation-only changes do not create revisions. To establish the first synchronized version, manually dispatch Publish on source with target `roblox`. The update does not create a new asset, change listing metadata or publish any Roblox place. The workflow checks the asset identity and verifies the new revision; the receipt includes the operation ID, model hash and moderation status. Inspect uncertain operations and the asset version history before retrying. Workflow reruns cannot send another upload; explicitly dispatch a new publication only after reconciliation. The receipt is a workflow artifact, not a permanent idempotency ledger. Roblox package auto-update requires the inserted copy to have AutoUpdate enabled, and moderation may delay availability.

### Publication configuration

Authored topic content lives under `content/devforum/main/`; render settings are in `config/publishing/devforum/main.json`; destination identity is state, not configuration. Local copies of the upstream Draft 2020-12 schemas live in `schemas/publishing/`. CI validates them with the locked AJV dependency and rejects unknown properties, invalid references and duplicate destinations. The one-time migration adopts existing identities and publication records; the state snapshot is read-only during PR checks and committed with the protected generated main publication. Once committed, legacy paths are removed and missing state is an error.

### Documentation renderer

Registry installs the immutable upstream Documentation package via the dependency loader. Authored Pages settings and navigation live under `config/publishing/pages/`; the migration guide retains `/learn/migration/`. Run `node .github/components/documentation/pages/build/run.cjs` to build the static site locally. The renderer owns all shared styling.

Registry documentation includes a guide homepage, native API index and version-specific migrations. Release notes are generated at build time from `releases/*/notes.md`. The configured locales use authored Japanese, Spanish and Brazilian Portuguese starter pages where available; other pages fall back to the original with optional browser-local translation. No translation key or third-party service is required. Add translated content under the locale directory with a stable `translationKey` matching the English page ID.

### Shared organization credentials

The benchmark and asset publication workflows use the organization Actions secret `ROBLOX_API_KEY`, injected only into the respective credential-bearing steps. The internal benchmark and publisher environment variable names remain unchanged. DevForum uses `DEVFORUM_USER_API_KEY` and `DEVFORUM_USER_API_CLIENT_ID`. Existing environment-level credentials with the same names take precedence; retire those only after confirming the organization credential works. Benchmark universe and place IDs remain project-specific settings.

### Organization App authentication

Trusted inline review jobs use the pinned official `actions/create-github-app-token` action with organization variable `APP_ID` and secret `APP_PRIVATE_KEY`. The installation token is restricted to the current repository, with Actions read, Contents read and Pull requests write, and revoked automatically after the job. Legacy review threads remain recognized. Successful default-branch Publish runs trigger a separate read-only installation check; the ordinary PR build receives no App credentials. The App migration does not alter publication authorization.

Temporary documentation previews use the same Registry build wrapper (including generated release notes and locale configuration) as production. The trusted PR Results workflow deploys successful CI artifacts and updates the PR summary; closure retires the preview. The shared Cloudflare secret is `CLOUDFLARE_PAGES_API_TOKEN`, with `CLOUDFLARE_ACCOUNT_ID` as an organization variable. Previews remain disabled in `config/targets.toml` until Registry has its own Direct Upload Pages project and its assigned hostname is known. Do not reuse Template's project. Summary/preview comments retain GitHub Actions identity for compatibility with the existing shared comment publisher. Production GitHub Pages remains unchanged.

Creator Store listing `83203149398671` is configured for model publication and metadata reconciliation. Name, description and the GitHub/DevForum links are managed from `config/publishing/roblox/registry.json`; optional icon and preview image references may be added using existing Roblox Image asset IDs. Omitted metadata remains unchanged. The benchmark runner saves a non-live place version and runs its exact version; the public demo is a separate place and is never used for benchmark runs. Video, pricing and demo-link updates are not automated by this change.

### CI state

`main:/state/` contains adopted Roblox identities, DevForum upload provenance and release receipts, and benchmark measurements/history. It is public and never contains credentials. The initial adoption is read-only until a trusted Publish run commits the generated branch. Do not delete the old environment variables until that run has succeeded. Missing or partial identity state fails closed; the missing benchmark identity instead produces setup instructions without running a measurement. No Roblox place is automatically created. The benchmark history contains raw logs and CSV samples for newly attached benchmark runs; historic raw measurements cannot be recovered from published charts alone.

State initialization is a distinct trusted Publish job: it commits the adopted state against the observed generated-branch HEAD before any Roblox model or DevForum topic publication. Use Publish with target `state` for an explicit initialization-only operation. Existing state is validated and never overwritten by initialization. Model revision planning ignores metadata-only changes and the removal of legacy asset IDs from configuration.

New or changed public badges use a different raster resolution from the private release composer (display size is unchanged). Existing verified uploads retain their stored rendering scale; a private or inaccessible reference is never accepted as public. Exact PNG fingerprints and anonymous verification still govern reuse.

The canonical generated state directory is `main:/state/`. The first trusted initialization migrates the entire legacy `.ci-state/` tree in one expected-head commit, including release receipts. Live reply delivery is blocked during this transition. The `tryExperience` policy refers to the existing testing place by logical name; the resolved numeric ID is never authored in config. The experience must be public before the listing can link it. Moderated asset metadata remains subject to Roblox's restrictions.

The `tryExperience.visibility: public` policy explicitly authorizes the separate experience job to reconcile the adopted root place and make its existing live version public through Open Cloud. Use Publish target `experience` for experience-only reconciliation. Registry does not publish the benchmark fixture to the live place, and a new demonstration place file has not been authored. Roblox may require the experience maturity questionnaire and additional activation eligibility. Universe/place creation still requires manual adoption because Open Cloud does not expose API-key creation endpoints.

### Private benchmark setup

The legacy `state/roblox/testing.json` identity is now reserved for the public demonstration; benchmarks use `state/roblox/benchmark.json` exclusively. Create a new private Baseplate experience in Studio, publish it privately, grant the shared organization key universe read, place read, place publishing and Luau execution-session permissions for that experience, then set `destination.universeId` and `destination.placeId` in `config/benchmarks.json` and merge to `source`. The root place and private visibility are verified before adoption. Open Cloud does not provide a supported create-universe/place API, so CI cannot create the experience itself. The previous demo is not modified or deleted. The measurement is automatically attached to the current publication. Future source pushes compare `config/benchmarks.json` paths against the last published measurement; unchanged inputs are successful no-ops.

Topic artwork upload receipts in `state/devforum/uploads/` persist before and after upload. A pending receipt requires manual reconciliation rather than another upload. Do not remove it just to force a retry.
