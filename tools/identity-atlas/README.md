# Identity Atlas 0.4.0

[Open the browser app](https://ekaterinasycheva.com/identity-atlas/). Core features need no installation or account. Product and methodology: Ekaterina Sycheva. Companion course: https://stepik.org/course/249772/promo.

The maintained source is in `public/identity-atlas/`. Astro copies this directory as static assets. Each module, font, worker and export component is served from the same path. Research stays in the browser's IndexedDB; updating these assets preserves the project format and database name. Keep .iatlas backups when moving to another browser or device.

This version adds a six-stage research plan, checks for gaps before report export, accessible names for header actions and consistent material selection when searching or filtering. Completion tracks data coverage, not design quality. Missing or outdated values and not-applicable answers stay distinct.

## Development checks

From this directory, with Node.js 22 or newer, install the exact development dependencies in package.json and run `npm test` and `npm run check`. These commands are for maintainers; visitors open the app URL. The tests cover palettes, missing and revised assessments, archive checksums, searchable Cyrillic PDFs, editable PPTX objects, SVG geometry, AI request privacy and zero-price routing, workflow coverage, and initialization and filtering using the actual emitted HTML. The browser adapters used by the automated suite do not replace interactive browser QA.

`npm test` writes an ignored single-file regression fixture to test-results and checks its embedded scripts. The builder uses function replacements so JavaScript dollar signs and spreadsheet strings survive HTML assembly.

## Optional AI

DeepSeek analysis uses the visitor's OpenRouter key, held only in session memory. The provider's free quotas and model availability apply. Selected research text is sent only when the visitor requests analysis; images are processed on the device. Drafts must be reviewed before addition to findings. No API key is embedded in this source.

## Components

Inter: SIL OFL 1.1; JSZip 3.10.1: MIT option; PptxGenJS 4.0.1: MIT. Their notices are in the fonts and vendor directories. No public license for the original code or course methodology is assigned by this publication.
