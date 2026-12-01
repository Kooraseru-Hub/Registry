## Persistent publication state

Google Drive is the authoritative state backend. The immutable journal at `state/live/revisions` records verified, numbered snapshots and pending publication intents. Receipts are persisted before external side effects and the public branch update is recoverable by comparing its before/after commit IDs. The source and public main branches contain no active state.

The first accepted Publish run imports the exact legacy ci-state commit if the journal is empty, validates its contents, restores it and compares every file byte-for-byte. Later runs refuse a changed legacy branch. Only delete ci-state after an accepted Publish run succeeds, including verify publication state, and the journal is visible in Drive. No replacement ref is created. The previous branch is not automatically deleted by this migration.

PR builds and validation use a read-only fixture with no production credentials. The fixture models public destination identities and example artwork references, never pending receipts or active state. Trusted manual delivery and publication load the authoritative journal. The top-level Publish and DevForum workflows share a repository-wide concurrency group; no other workflow may mutate state. The journal is single-writer, not a distributed transaction service.

Raw benchmark history and build artifacts remain immutable Drive objects. Public chart SVGs, source, documentation and public artwork remain on main. The journal never contains OAuth credentials. No automatic deletion or billing changes.
