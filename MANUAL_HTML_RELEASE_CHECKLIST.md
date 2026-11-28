# Manual HTML release checklist

A human-operated record sheet for reviewing a static HTML project before release. This checklist is not an automated feature of the repository script and is not a security audit. Work only on a copy you are authorized to inspect. Do not put secrets or personal data in evidence.

## Review record

- Project / version:
- Reviewer and date:
- Source or commit reviewed:
- Target browsers and viewport sizes:
- Decision: PASS / HOLD / NOT REVIEWED

For each item, record PASS, FAIL, or N/A with a short note or evidence reference. Hold release-critical failures or unreviewed items until resolved or explicitly accepted by the responsible owner.

## Checklist

- [ ] Confirm distribution rights and attribution requirements for source, copy, fonts, images, and other assets.
- [ ] Open every delivered page; check titles, visible content, placeholders, links, and that files match the release description.
- [ ] Follow local links and fragment links from the delivered folder layout; confirm targets exist.
- [ ] Check that local images and assets load and that images have appropriate alternative text.
- [ ] Test representative narrow and wide layouts in each target browser; check clipping, overflow, and usable controls.
- [ ] Exercise interactive elements and JavaScript-generated links; review the browser console for errors.
- [ ] Identify intentional third-party requests. Test offline or with those services unavailable; use safe test data for forms and never submit real personal data.
- [ ] Keyboard-test controls; check visible focus, labels, heading order, and readability.
- [ ] Remove test files and unintended private data. A pass here does not prove security or readiness to sell.

## Follow-up

- Failures / accepted limitations and owner:
- Retest date and version:
- Final decision and reviewer:

Prepared with AI assistance for Miqueias B Werlich. See the [README](README.md) for repository scope and disclosures.
