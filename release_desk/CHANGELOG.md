# Changelog

## 2026-12-07 — Integrity and recovery candidate

- Add browser-only SHA-256 manifest creation and verification with explicit `matched`, `missing`, `modified`, and `extra` results.
- Validate manifest schema, SHA-256 format, duplicate names, unsafe paths, file counts, and generation timestamp.
- Make backup replacement transactional: validate first, confirm in the UI, verify localStorage read-back, and attempt exact rollback on write/verification errors.
- Permit validated backup recovery when stored JSON is malformed without silently overwriting it; report a failed rollback as a manual-recovery condition.
- Add core tests for hash correctness, manifest differences, traversal/duplicates, empty selections, and backup rollback.
- No network calls, deployment, signing, or release authorization added. A manifest is not an authenticity proof.
