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
| بداية الصفحة · `rihanna-page-start` | Optional uploads for the regular and dark-mode logos, separate language and light/dark controls, full-width or glass surface, optional CTA and shared colors. An empty upload uses the store logo when available. |
| نهاية الصفحة · `rihanna-page-end` | Bilingual closing message and an optional CTA. Clear both to omit the section. |

Under **ألوان القسم** in either section, select **النص** (or **النص والأيقونات**),
**الزر**, or **الخلفية في الوضع الفاتح** to reveal that color picker. Clear a choice
to inherit that color again. These settings apply to that instance alone.

On a landing page, unselected colors come from the first **بداية الصفحة** in page
order, then from the store colors, then from Rihanna's defaults. Its optional
**تخصيص خلفية الصفحة في الوضع الفاتح** also colors the gaps between sections.
The bundle recognizes the Salla SDK's `landing-page` page slug and the local or
public bundle preview content document. On storefront pages with any other or
unknown slug, each section works independently. The opening's saved page colors
apply only to that opening, and the storefront controls the document background.
Light background choices give way to Rihanna's charcoal surface in dark mode.
The visitor's mode choice applies to the Rihanna sections in the current document.

In the local editor, uploaded logos are kept under `rihanna-preview-media/` in this
checkout. The native drawer displays the selected image. Re-upload an old logo if
the previous mock uploader saved Salla’s sample picture. A shared or published
template needs a hosted media URL. The storefront and merchant editor continue
to use hosted media.

The globe button in the local editor switches the Salla preview toolbar. On a storefront it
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
