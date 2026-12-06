# Release Desk (local MVP)

A small, offline-first review tracker for static digital products. It records projects, versions, review dates, source references, checklist results, and follow-up notes. The summary distinguishes reviewed, open, and HOLD records.

## Run locally

Requires Python 3 and a modern browser. From the repository root:

```sh
python3 -m http.server 8765 --bind 127.0.0.1 --directory release_desk
```

Open `http://127.0.0.1:8765/` on the same device. Stop the server with Ctrl+C. This serves only local static files; it is not a hosted SaaS, has no accounts, backend, synchronization, analytics, third-party requests, or publishing integration.

## Data and safeguards

- Project records are stored in the browser's local storage for this local origin.
- Use Export JSON for a backup and Import JSON to restore it; importing replaces existing records after confirmation.
- Do not store credentials, personal data, confidential evidence, or secrets. Treat backups and project notes as potentially sensitive.
- User-provided text is rendered as text, not HTML. The page uses a restrictive Content Security Policy and makes no network requests.
- The checklist is an aide-mémoire only. It cannot establish legal rights, security, accessibility compliance, product quality, or sale readiness.
- It does not publish, send outreach, change prices, spend money, or submit external forms. Human review and approval remain required.

## Tests

From this directory, run:

```sh
node --test test_core.js
```

The repository's Python HTML inventory tests run from the repository root with:

```sh
python3 -m unittest -v test_audit_html_batch
```

## Scope

This MVP is a local workflow tool, not a multi-user SaaS service. No public deployment or hosting is included or implied.
