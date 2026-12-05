# Audit notes — offline HTML inventory

## Scope and baseline

- Project: `digital-product-ops-kit` (selected from `output/omega-ascension/inventory.json`, not PIX Pro).
- Audited component: `audit_html_batch.py` and its shell wrapper/tests on top of `review/offline-inventory-hardening` commit `402e39d341db59ecb3d74e18cf968b8b85cc30e9`.
- GitHub `main` at review time: `a4d567c1840e0d9d134ceccbd2a02bbcc5d655fb`. Work is isolated on `review/external-resource-audit`; main is unchanged.

## What works (verified)

- Standard-library-only, offline scan of local `.html` files; the code parses markup as text and does not execute scripts or make network requests.
- Existing safeguards retained: skips symlinks, rejects oversized/unreadable files rather than claiming a complete scan, avoids overwriting prior output, escapes spreadsheet-formula-like cells and report paths, and redacts titles matching a limited credential-word pattern.
- This branch adds a static count for selected external fetch locations (script/frame/image/media/embed `src`, object `data`, and selected resource-bearing `link` relations), retains a separate remote-script count, and flags files for human review. Ordinary anchors and data URLs are not counted.
- Automated verification: `python3 -m unittest -v test_audit_html_batch` — 15 tests passed; `py_compile` and `git diff --check` also passed locally.

## Security and privacy boundaries

This is a triage aid, not a security audit or release approval. It does not inspect `srcset`, CSS URLs, dynamic JavaScript imports, runtime-generated requests, all HTML resource attributes, obfuscation, or unusual encodings; external-resource counts are therefore incomplete. Credential detection is heuristic, not secret scanning. Scanning assumes a trusted filesystem without concurrent malicious changes. CSV/Markdown outputs can still contain sensitive file paths and titles; review them before sharing. Forms, external resources, and credential markers require human assessment.

## Rights and sale readiness

- GitHub identifies the repository as a non-fork owned by the account; reviewed recent main-branch commits are attributed to that account. This is useful provenance evidence, not a complete chain-of-title or third-party-rights review.
- No `LICENSE` file is present in the audited `main` root. Commercial redistribution/sale rights and any third-party component/content provenance are therefore not established by this audit. Confirm authorship and all incorporated rights, then add an appropriate license before distributing or selling.
- Not sale-ready: no rights clearance/license, packaged release or installation QA, real-project acceptance testing, support/maintenance terms, privacy review for customer files, or validated listing/claims. No product release, pricing change, or sale was made.
