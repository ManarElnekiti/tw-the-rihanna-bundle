# Rihanna Bundle

Independent Salla landing-page sections for product and service campaigns.

New components start with empty Arabic and English text fields. Add your own headings, descriptions,
button text and list items. To remove earlier example text from a saved template, clear the relevant
fields in each language and save. Existing template content is preserved.

## Local preview

Use pnpm 9.15.9, as pinned in `package.json`. From a checkout of the development branch, run:

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Vite opens the Salla local editor. If it does not open automatically, append
`/node_modules/.salla-temp/index.html` to the local URL printed by Vite.
The editor also loads Salla-hosted preview and form assets.

Open the settings gear beside the section. Under **ألوان القسم → ألوان المتجر**, FAQ headings and questions and Featured Cards headings follow the store primary color.
**ألوان المتجر** gives paragraphs and FAQ answers neutral gray in light mode and
off-white in dark mode. Footer links follow the host link color and icons follow
the store secondary color. Without a host link color, footer links use the secondary
color too. The primary color provides the fallback for stores with a single accent.

**ألوان مخصصة** shows only the color roles each section uses. Page Start has
an icon picker, Page End has paragraph, link and icon pickers, and FAQ has
separate heading (**لون عنوان القسم**), question (**لون الأسئلة**), paragraph/answer,
and disclosure icon pickers. An untouched heading or question picker uses the store
primary. The native color input can display a black swatch while its saved value
is empty. The CTA and background have their own controls.
In dark mode, dark custom paragraph and answer colors become pale tints of the selected color.
Headings, questions, links and icons also lighten when needed. Switching back restores the light palette.
Sections with a standalone CTA also offer **نمط الزر** for a filled or outlined button.
Turning off the CTA in Page Start or FAQ also hides its color picker and preserves its saved color.
Save with **حفظ التغييرات**. A CTA needs both a label and a destination.

Card borders, glass container edges, footer dividers and carousel arrow rims share a subtle one-pixel tint.
In **ألوان المتجر** the tint comes from the store primary color. In **ألوان مخصصة** it uses the saved
heading color first, then the button color, then the text color (icon color in Page Start).
The store primary is the fallback. All sections mix the tint with their current surface in light and dark mode,
including the Page Start and Page End frames and the divider above the footer links.

| Section | Merchant settings |
|---|---|
| بداية الصفحة · `rihanna-page-start` | Regular and dark logos at the start or center, optional CTA, language and appearance controls, and section colors. An empty logo upload falls back to the store logo. |
| نهاية الصفحة · `rihanna-page-end` | Optional store logo, short bilingual message, one campaign button, up to three important links and one store contact. Each instance has its own colors. |
| الأسئلة الشائعة · `rihanna-faq` | Three to twelve bilingual questions, split/stack/two-column layouts, first-answer and heading alignment switches, and an optional contact button. |
| بطاقــات مميزة · `rihanna-visual-links` | Two to eight cards with bilingual copy, an optional image, link label and destination. Seven card layouts share the same collection. |
| بانر رئيسي · `rihanna-hero-banner` | One static banner, or up to five slides. Each slide has its own desktop image, optional mobile image, bilingual heading and description, and one optional button. |
| مزايا المنتج · `rihanna-product-features` | Up to four bilingual features with optional thumbnails, a product image, and one optional button. Choose features around the product, a grid beside it, or a list beside it. |
| قالوا عنا · `rihanna-testimonials` | Up to twelve customer quotes with names, optional photos, a short line of context and an optional section button. |
| خطوات · `rihanna-process-steps` | Three to six numbered steps with bilingual titles, optional descriptions, an optional supporting image and one section button. |
| مزايـــا المتجر · `rihanna-benefits` | Three to six store benefits, each with a title, optional description, detail link and image or icon. The four layouts share the same list. |
| حكايتنا في أرقام · `rihanna-story-metrics` | A store story, an image with a story, or a statistics grid. Each of the four available figures has a label and an optional suffix such as + or %. |
| اكتشف المجموعة · `rihanna-collection-hotspots` | A landscape photo with up to six product hotspots beside the complete set’s catalogue details and purchase button. |
| شبكة الصور · `rihanna-inspiration-board` | A seven-tile desktop mosaic. On phones, swipe between two sections. A small edge of the adjacent section shows where to swipe. |
| مقارنة المنتجات · `rihanna-product-comparison` | Compare two to four store products using a simple table, a photo-led table, or individual cards. All three layouts support up to ten specifications and horizontal scrolling on phones. |

In **مقارنة المنتجات**, select distinct store products under **منتجات المقارنة**. Choose a layout under
**نمط المقارنة**. **جدول بسيط** is the default for new and existing comparisons. **جدول مميز** places a
larger product photo, name, price and rating on the section background. The table has no outer border. Its rows alternate between
neutral greys in light and dark mode, with a distinct shade behind row labels. Both tables pin the
label column when at least one displayed row has a title. With no row titles, the products use the full table width. **بطاقات** groups the photo, details and specifications in a card
for each product. On mobile it shows one full card and a quarter of the next. To highlight a card, choose a product already in the comparison under
**تمييز بطاقة منتج — اختياري**. The highlight follows that product when reordered. Enable
**توسيط عناوين العناصر وقيمها** to center each item’s title above its value.

Use **عدد عناصر المقارنة** to choose how many rows to edit (0–10). Enter a value for each product.
The label for each row is optional. Reducing the count hides the extra rows and keeps their saved values.
You can also center the section title or clear it. All layouts share these settings and omit rows
with no values for the available products.

Names, images, prices and ratings come from the catalog. The comparison appears when at least two
selected products are available. Each **عرض المنتج** button opens its product’s page. Choose a filled
or outlined button. In custom color mode, the button uses the saved product link color until you
choose a button color.

In **شبكة الصور**, use **الصورة الأولى** for the wider photo below the headline, **الصورة الثانية**
for the narrower photo beside it, and **الصورة الثالثة** for the tall photo below the offer.
On mobile, the first section keeps the headline above the first two photos. The second pairs the feature
with its details card and the offer with its tall photo. A section appears when it has content.
The feature, details and offer cards can each link to their own destination. The headline, details and offer cards
use shades of the store’s primary color. Under **ألوان القسم → ألوان مخصصة**, set the three backgrounds
individually or leave a field empty to keep its theme shade. Dark mode blends the card colors with
charcoal and adjusts the text and link colors for contrast.

In **اكتشف المجموعة**, upload the required collection photo. Under **نقاط الصورة**,
choose a store product for each point. Coordinates are percentages from the photo’s physical left and top
in both languages. An existing template keeps its photo and coordinates. Pick the corresponding product
for each point that previously had a manually entered title.

Hover over a dot with a mouse or select it with touch or a keyboard to open the product card inside
the photo. The card shows the product’s name, available price, and link. Idle dots pulse gently
when motion is enabled. Under **منتج المجموعة**, choose **منتج** and select the product that represents
the complete set. Its name, rating and review count (when available), and price appear
beside the photo. Enter **نص زر شراء المجموعة** to display the purchase button. For a sale, the current price appears on its own line, with the original price and
savings together beneath it when the catalogue provides a comparable regular price.
An existing custom purchase URL still works. The collection uses the same side spacing as the other bundle sections.
The same upload uses a square frame below 600px and a 16:9 frame on tablets.
On mobile, the photo appears above the details. In a desktop container (64rem or wider), the collection
and hero banner share the same minimum height. The photo fills 65% of the card and the details occupy 35%.
The desktop crop shifts as needed to keep marked products visible. If they cannot all fit, it shows the whole photo.
The default light background is white, and the section colors
include a background setting for the collection information panel.

In **حكايتنا في أرقام**, enter your own figures under **الأرقام والمؤشرات**. The two story layouts can
include a button. The image layout accepts one optional photo.
Choose **إحصائيات** for a full-width grid, and enable centering to align both its heading and its figures.
Count-up is optional. With reduced motion enabled, shoppers see the saved figures immediately.

In **مزايـــا المتجر**, enter three to six benefits. Choose the icon row, image with benefits,
editorial cards or balanced grid. The image layout uses the grid when its main photo is unavailable.
An uploaded thumbnail takes priority over its card’s icon. A detail link makes the whole card clickable.
The cards use the bundle’s shared colors, adaptive border and inset shadow.

In **خطوات**, add three to six steps and an optional heading. The connected layout runs horizontally
on tablet and desktop and vertically on mobile. The image layout keeps the steps in a list and places the photo
beside them on desktop. Clearing the image restores the connected layout. Blank step titles are skipped.

In **قالوا عنا → آراء العملاء**, enter **اسم العميل** and **رأي العميل** to display the first card. Add a second complete quote to enable the rail.
Cards stay in the order you enter them. Shoppers can swipe or use the keyboard when the cards overflow.
Autoplay is off by default. To link to more reviews, set both **نص الزر** and **رابط الزر**.

In **مزايا المنتج → المزايا**, fill the first feature to show the section. The product photo fills its rounded frame. Use **موضع تركيز الصورة** to choose which side stays visible when the photo is cropped.
For a feature that consists only of an image, describe the benefit in the upload’s alt text so screen readers can announce it.
Leaving it empty lets the features use the available width. The centered layout places up to two features on
either side of the image on desktop. On mobile the image appears first, followed by the features in the order you saved.

In **بانر رئيسي → الشرائح**, fill the first row to create a static banner.
Use **عرض البانر** for full width or a centered container. In **تنسيق المحتوى**, the split layout gives the image and text
equal halves on larger screens and puts the image above the text on mobile. The overlay layout places the text on the
photo and exposes **قوة التظليل فوق الصورة**, initially medium. Inside each slide, **موضع تركيز الصورة** sets the
physical left, center, or right crop for both its desktop and mobile images.
Add a second slide with content to enable centered pagination and swipe. On desktop, arrows appear
halfway down the sides on hover or keyboard focus and stop at the first and last slides. Set both **نص الزر** and
**رابط الزر** on a slide to show its button. Autoplay is off by default.
When enabled, rotation pauses on hover and stops when the shopper taps the banner, focuses it, or navigates manually.
Reduced-motion preferences keep navigation manual.

In **بطاقــات مميزة → البطاقات**, add your cards, then choose **تنسيق البطاقات**.
The four-across compact and portrait layouts and the three-across landscape layout offer **طريقة العرض**.
Choosing **شريط متحرك** reveals **عرض البطاقات على الجوال** and **تشغيل الشريط تلقائياً**.
Autoplay pauses on hover and stops when a visitor touches the rail or moves keyboard focus into it.
The mobile options **بطاقة** and **بطاقتان** both show a preview of the next card.
**توسيط المحتوى** centers the section heading, description and incomplete rows in a fixed grid.
Mosaic uses six or eight cards and falls back to the compact grid for other counts.
Linked cards have one focusable destination. A card with no destination displays as content.
Image cards place their title, description and link over a soft fade at the bottom of the photo.
Mini horizontal cards place the text beside the thumbnail. Cards without an image use the section text colors.

The FAQ stays hidden until at least one complete question and answer is available.
Add your questions in **الأسئلة**. Question rows have a flat fill and a fine border.

Page Start and Page End offer **المظهر**. **كامل الصفحة** colors the full section.
FAQ, Featured Cards and Product Features share the same side spacing as contained Page Start, Page End
and Hero Banner. The spacing follows the width available to the component, including when embedded in a theme.
Product feature cards, testimonial cards and FAQ questions share the inset shadow used by the number badges in **خطوات**.
Their **خلفية القسم** picker colors the full section in light mode. Dark mode uses Rihanna charcoal.

In **نهاية الصفحة**, enabling **إظهار شعار المتجر** reveals the optional dark-mode
logo upload. Dark mode falls back to the store logo if the upload is empty or
fails to load. In both **بداية الصفحة** and **نهاية الصفحة**, the displayed logo
links to the homepage URL supplied by the store.

Set **عدد الروابط المهمة (٠–٣)**. Each visible link
has a translated label and a Salla destination picker. **وسيلة التواصل** uses
the selected WhatsApp, email or phone contact from the store. Missing content
collapses automatically. A WhatsApp campaign button takes precedence over a
support link to the same recipient. The default message is empty. Existing
templates keep their saved text.

Rihanna supplies readable fallback colors when store colors are unavailable. Each
section styles its own content. In dark mode, the landing page and its gaps use
Rihanna charcoal, and glass containers have a deeper inset surface. This
page background applies in the Salla bundle preview and when the SDK identifies
a `landing-page`. On other storefront pages the host controls the page background.
The visitor's optional mode switch updates all
Rihanna sections in the current document. Older templates open in store colors
until a merchant chooses a custom palette for an instance.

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
`twilight-bundle.json`. Shared presentation and section color rules live under
`src/shared/`. Salla's Vite plugins handle registration, preview and production builds.

```sh
pnpm check
pnpm test
pnpm build
```

The build produces the component entries and their shared module in `dist/`.
With the local preview running, open `/tests/storefront-compatibility.html`
to check host light/dark classes and hex, RGB, HSL, and named store colors in a browser.
Keep these files together when testing a production build. Review changes on a
feature branch targeting `dev`.
