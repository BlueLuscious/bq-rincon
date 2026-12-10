# Home page

## Responsibility

The initial home page is the public entry point for BQ Baños Químicos. It introduces the business, communicates the approved service catalogue and explains the operational principles that distinguish the service. It does not publish prices, capacity claims, exact coverage or an unselected contact channel.

The route is statically rendered in Argentinian Spanish (`es-AR`). Its title and description describe the actual service scope without placeholder or launch language.

## Document metadata

The home page supplies its own descriptive title and summary to the shared layout. The layout adds Open Graph and X preview metadata and uses the approved sports-site photograph as the default large preview image. Absolute canonical, page and image URLs remain absent until the production origin is configured, preventing a development or preview host from becoming public metadata.

The document and generated `robots.txt` are non-indexable by default. Public indexing requires an explicit release opt-in together with the configured production origin. The primary brand mark is available at the stable `/favicon.svg` path and the document declares the approved teal as its browser theme colour.

## Document structure

The shared document layout renders, in order:

1. a skip link for keyboard users;
2. the site header and primary navigation;
3. the page-owned main content;
4. the site footer;
5. a progressively enhanced return-to-top action.

The home page owns one primary heading. Its content then proceeds through:

1. a hero introducing solutions for construction, industrial and project-based work;
2. a service section containing the six approved portable-sanitation categories followed by a distinct featured block for surveillance-cabin hire;
3. a workflow section describing planning, preparation, scheduled service and final inspection;
4. a safety section describing protective equipment, procedures and continuous training, followed by a full-width callout about operations in Vaca Muerta;
5. an about section covering the family business, its history, its operating principles and location-dependent service in Vaca Muerta from the Rincón de los Sauces base;
6. a compact selection of field photographs with a link to the complete gallery;
7. a client section containing approved references to previous work, with supplied logos where authorised, directly before the footer.

Heading levels follow that hierarchy. Section navigation uses same-page fragments so it remains functional without a client runtime.

On wide viewports, the hero occupies the viewport height remaining beneath the sticky header. On narrower screens it retains that value as a minimum and grows when the complete text, actions and media require additional space.

## Calls to action

The hero calls to action continue to navigate to relevant information within the page. A persistent WhatsApp action uses the approved `+54 9 299 615-7699` Rincón de los Sauces destination as the primary direct-contact channel, without a prefilled message. The approved Villa Constitución telephone and WhatsApp destination, email and Instagram channels remain published in the footer.

The Vaca Muerta callout describes BQ's preparation for operations in the area, including oil industry safety standards, personnel and vehicle authorisations, and the use of document control platforms required by customers. It does not assert blanket authorisation for all sites. Project enquiries use the same approved Rincón de los Sauces WhatsApp destination. The callout stays within the safety section and introduces no new page or navigation item.

The explanatory copy and document icon reuse the teal and amber gradients of the logistics service cards. On wide screens, the dark brand panel containing the closing statement and WhatsApp action shares the right-hand column with the safety principles card above. On narrow screens, the panel stacks below the copy.

The initial home page has no separate contact section. The footer is the canonical contact boundary; if primary navigation gains a `Contacto` destination later, its fragment must target the footer rather than introduce a duplicate section.

## Images

The hero uses footage of BQ's transport equipment and units lined up in the depot, with a still from the transport clip. The about section uses a separate installation in an open project setting. The home-page gallery presents a rural portrait, two landscape installations and an urban portrait. The surveillance-cabin feature uses supplied photography of an individual unit and a field installation with two modules. Informative photographs have descriptive alternative text, while the decorative hero backdrop is concealed from assistive technology.

Photography is imported through the source asset boundary. Astro generates responsive WebP variants during the static build, supplies intrinsic dimensions and defers the below-the-fold photograph until it approaches the viewport. Source photographs remain the canonical inputs and generated variants are rebuildable.

Fotos and Videos are separate static views with their own metadata. The switch marks the current view without linking back to it; only the other option navigates. Both media collections share the gallery heading's content width and the same square-card grid: one column on the narrowest screens, two on phones and four on medium and wide screens. Opening a photo thumbnail loads an optimised, uncropped photograph in a modal sized to the available viewport. The modal supports buttons, arrow keys and touch swipes, and returns the visitor to the selected thumbnail on close. Larger variants are requested only when their photograph is selected; without JavaScript, the thumbnail links to the original photograph instead.

The video view uses square WebP posters with a play icon, opening the selected clip in the same modal as the photographs. The player displays the full portrait frame, uses native controls and remains paused until the visitor starts it. A horizontal swipe on the video area changes clips, while gestures near the player controls are left to the browser. Only the selected silent, same-origin H.264 MP4 is assigned to the player; changing clips or closing the modal pauses and releases it. Without JavaScript, each thumbnail links directly to its clip.

The home mosaic selects its four photographs from the gallery catalogue, which owns their image references and alternative text. One controller per gallery dialog owns the selected item, loaded media and focus return; no gallery state is shared across pages. In the dark appearance, a neutral backdrop and a subtle outline distinguish the viewer from the page without changing the media surface.

## Interaction boundary

The header remains visible while the document scrolls. Its fragment destinations follow the page order, and each semantic section boundary uses a sticky-header offset for fragment alignment. Active-location calculation uses that same alignment line so the destination and current-section state share one authority.

On narrow viewports, the primary navigation is progressively enhanced into a compact disclosure controlled by a native button. While scripting is enabled but the control has not initialised, the links remain scrollable within the compact header so the page does not shift when the button appears. The control exposes its state and relationship to assistive technology, supports Escape with focus restoration, and closes after a destination is selected or a pointer interaction begins outside the navigation boundary. Without browser-side JavaScript, the same navigation links remain visible and usable in the normal document flow.

A frame-coalesced scroll controller evaluates ordered section boundaries for wheel, keyboard, touch and scrollbar-thumb movement. The corresponding primary-navigation link receives `aria-current="location"` and a visible underline in addition to its colour change. Same-page navigation applies the matching state immediately while smooth fragment scrolling proceeds.

The return-to-top action is a native fragment link fixed to the lower-left safe area. It is available without JavaScript. With JavaScript enabled, the action starts hidden without a transition and is revealed after scrolling past the home hero or the gallery introduction. Only subsequent visibility changes are animated. A native footer link remains usable if the observer cannot initialise. The approved WhatsApp action remains visible in the lower-right safe area and uses the Simple Icons brand path without loading an external asset or browser runtime. The footer reserves enough lower space to keep both actions clear of its content.

The footer contains business identity, legal attribution, both approved operating locations, telephone and WhatsApp numbers, email and Instagram. The BQ logo links to the home hero from every page; on the home page it uses the existing top fragment without reloading the document. Each approved address links to its Google Maps search without embedding a third-party map or requiring an API credential. The legal row also includes a linked `Developed by Quinoto` credit using the supplied Quinoto artwork. The footer does not duplicate primary section navigation or claim that the listed locations define an exact service area.

## Site appearance

The shared header provides a sun and moon button on every page. It sits at the trailing edge after the full navigation, or beside the menu button when the navigation is compact. The site follows the system preference by default. An explicit choice is saved locally for this browser and origin; when storage is unavailable, the change applies to the current document only. The [brand system](brand.md#appearance-modes) defines which colours adapt and which stay fixed.

One catalogue defines valid theme identifiers. A small, hash-authorised script in the document head applies a valid stored choice before the page is displayed. The theme manager then owns interaction and persistence for the current document. Without JavaScript the button is hidden and supported browsers still follow the system through CSS. Browsers without the required CSS colour support retain the light appearance.

## Motion

The hero shows the backdrop still immediately and introduces the text and actions through an opacity-and-translation stagger. Its two decorative clips alternate in a loop with a short crossfade, play muted and inline, and run only while the hero is visible and motion is permitted. One control pauses the active clip and any ongoing fade. The still or last visible frame remains in place if playback is unavailable or autoplay is blocked. Where motion is permitted, the visitor can start blocked playback manually. Remaining sections enter once from below or alternating inline directions with a slower deceleration curve. Content is visible by default; JavaScript adds the concealed preparation state only after the document is available, so a missing or failed client runtime does not remove information.

When motion is allowed, a subtle amber halo pulses around the Vaca Muerta callout's perimeter once every 3.2 seconds without moving surrounding content. When reduced motion is requested, the halo does not animate, all reveal boundaries remain immediately visible, transforms and reveal transitions are absent, smooth scrolling is disabled and the client carousel cannot rotate automatically.

## Client carousel

Approved client references are presented as a continuously moving multi-item carousel. Every displayed client uses supplied logo artwork without a repeated visible name; Chapa Naval remains omitted until its artwork is supplied. A second `aria-hidden` and inert visual sequence follows the semantic sequence so movement can wrap without a visible end or accessibility duplication.

Both edges of the client carousel viewport fade into the page. The mask only affects the moving cards, leaving the toolbar, focus indicators and pointer interactions unchanged. The native scrollbar variant and the gallery viewer do not use the mask.

Wide artwork uses larger landscape cards, while square and portrait marks use compact square cards. Pause, previous and next controls precede the moving content in keyboard order. Each arrow advances to exactly one adjacent client using the measured position of each variable-width card. Pointer-initiated arrow navigation, a tap or a completed horizontal drag holds automatic movement for four seconds before it resumes; an explicit pause remains authoritative and is never overridden by that timer. The viewport supports captured mouse, pen and touch dragging across the seamless sequence while preserving vertical page gestures on touch screens. Time-based animation advances by sub-pixel distances and stops during mouse hover, active dragging, keyboard focus or a hidden document. Reduced-motion preference disables the rotation control and automatic movement altogether. Manual changes announce their resulting client without announcing continuous movement. Native horizontal scrolling and its scrollbar are a component option and are disabled for the home-page instance.
