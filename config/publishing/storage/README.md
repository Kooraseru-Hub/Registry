## Persistent storage

The accepted-source Publish workflow archives the current model, built documentation and any fresh private benchmark measurement as a verified immutable archive. The temporary GitHub artifacts remain in place for downstream jobs. Historical release staging, generated branch state and publication receipts remain on GitHub and are intentionally not copied wholesale.

The archive includes source SHA, run ID and attempt metadata. Its key is `artifacts/<commit>/<run>/<attempt>/<sha256>/registry-artifacts.tar.gz` inside this repository's organization storage namespace. The workflow exposes a receipt artifact and step summary; the reusable package supports retrieving by receipt key and SHA-256. No public Drive links are generated.

After merging the organization policy and reviewed storage package, merge this consumer. A trusted push runs the archive job automatically. To exercise only the storage publication path manually, dispatch Publish on `source` with target `storage`; validation and builds still run, but the other publication targets are not selected. No Roblox measurement is requested by this manual target. Failure does not alter existing remote objects.

Required organization bindings: `RCLONE_OAUTH`, `RCLONE_CLIENT_SECRET` (secrets) and `RCLONE_CLIENT_ID` (variable). The storage job receives them only in its transfer step. Organization secrets remain accessible to repository workflows according to GitHub's secret policy; protect write access and do not run untrusted same-repository workflow changes. The folder is private and no billing is enabled. Retention is review-only and the per-object policy is not an aggregate quota limit.


## Moving internal state out of main

The public distribution branch should retain source code, public documentation and published benchmark results. Operational state, upload receipts and DevForum rendering caches do not belong there.

As a migration preflight, accepted pushes and the explicit Publish storage target additionally take a complete snapshot of the current generated main tree at an immutable commit, including state, caches and public files. It uploads and reads it back with SHA-256 verification under `migration/main/<main-commit>/<sha256>/legacy-main.tar.gz`. A separate receipt identifies the exact snapshot. This step is non-destructive and does not change the live state backend. Accepted pushes require both the previous main backup and fresh artifact archive before the topic publication can prune raw benchmark history. The forum job verifies the archived main head matches its input; public chart SVGs and latest measurement metadata are retained. After publication, a separate job archives the resulting state tree under state/snapshots/<main-commit>/<sha256>/publication-state.tar.gz, including pending receipts on failed publication attempts.

Do not remove the active state or caches until the new state readers and writers are in place. The existing provisioning and upload receipt stores rely on conditional writes against GitHub blob identities; replacing them with unconditional rclone copies would break reconciliation. Untrusted PR validation currently reads public state without cloud credentials. Any migration must preserve that trust boundary, provide an equivalent transaction/recovery model for publication receipts, and verify restoration before removing the originals. A backup of a previous main revision is not authorization to remove newer state.
