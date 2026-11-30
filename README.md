# Rihanna Bundle

Independent Salla landing-page sections for product and service campaigns.

## Local preview

Use pnpm 9.15.9, as pinned in `package.json`. From a checkout of the development branch, run:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Vite opens the Salla local editor. If it does not open automatically, append
`/node_modules/.salla-temp/index.html` to the local URL printed by Vite.
The editor also loads Salla-hosted preview and form assets.

Open the settings gear beside `rihanna-page-start` (**بداية الصفحة**). Under
**إعدادات عامة للصفحة → ألوان الصفحة**, choose **ألوان مخصصة** for the primary,
secondary and button colors. Button style applies in either palette mode.
Save each section with **حفظ التغييرات**. To see a CTA, enter its text and select a store destination or **رابط مخصص**.
Use the same destination in the closing section when repeating a campaign action.

| Section | Merchant settings |
|---|---|
| بداية الصفحة · `rihanna-page-start` | Store identity, optional logo replacements, separate language and light/dark controls, full-width or glass surface, optional CTA and shared colors. Switch off **إظهار هوية المتجر** when the page already shows the store logo. |
| نهاية الصفحة · `rihanna-page-end` | Bilingual closing message and an optional CTA. Clear both to omit the section. |

The first opening section in document order supplies the Rihanna palette. Without
one, each section uses the inherited store colors where available, then its own
light or dark defaults. The visitor's mode choice applies to the Rihanna sections
in the current document. Enable **تخصيص خلفية الصفحة في الوضع الفاتح** to set the
light canvas, including the gaps between sections. The option also works with automatic brand colors.

In the local editor, uploaded logos are kept under `rihanna-preview-media/` in this
checkout. The native drawer displays the selected image. Re-upload an old logo if
the previous mock uploader saved Salla’s sample picture. A shared or published
template needs a hosted media URL. The storefront and merchant editor continue
to use hosted media.

The local language button switches the Salla preview toolbar. On a storefront it
uses the page’s alternate-language URL when provided, then Salla’s native
localization dialog when available.

## Development

Each entry in `src/components/<name>/index.ts` has a matching declaration in
`twilight-bundle.json`. Shared presentation and page settings live under
`src/shared/`. Salla's Vite plugins handle registration, preview and production builds.

```sh
pnpm check
pnpm test
pnpm build
```

The build produces the component entries and their shared module in `dist/`.
Keep these files together when testing a production build. Review changes on a
feature branch targeting `dev`.
