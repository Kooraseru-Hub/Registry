# Execution reports

`execution.md` is the layout, `style.json` owns ShieldCN labels, icons and gradients, and the workflow JSON files define operation-specific repair instructions. Reports use the shared CI-Packages collectors but render one repository-owned Markdown summary. Status and diagnostics come from job results and verified artifacts, not from inferred credential failures. `example.md` is generated from the renderer fixture.

Tables use centered HTML with separate Logs cells. Remediation badges are centered outside Markdown alerts. Badge labels favor blunt commentary over forced misspellings; report punctuation uses no em dashes or middle-dot separators.
