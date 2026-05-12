# Design System Specification

## 1. Overview & Creative North Star: "The Digital Agronomist"

This design system is built to transform the mundane task of price comparison into a high-end, editorial experience. We are moving away from the "cluttered coupon" aesthetic and toward a **"Digital Agronomist"** North Star. This concept blends the precision of fintech with the freshness of a premium organic market.

To break the "template" look, we utilize **intentional asymmetry**. For example, product imagery should never be perfectly centered in a square; it should be slightly offset, bleeding off the edge of a container to create a sense of movement. We eschew rigid grids in favor of **Tonal Layering**, where hierarchy is defined by the weight of color and typography rather than containment lines. The result is a UI that feels "breathable" yet authoritative—efficient enough for a data-driven power user, yet tactile enough for a daily shopper.

---

## 2. Colors & Surface Philosophy

The palette is a sophisticated interplay of deep, "Forest" greens and technical "Navy" blues, rooted in a neutral foundation of "Stone" grays.

### The "No-Line" Rule
**Explicit Instruction:** Designers are prohibited from using 1px solid borders to section content. Boundaries must be defined solely through background color shifts. 
*   Use `surface_container_low` for the main page background.
*   Use `surface_container_lowest` (pure white) for primary content cards.
*   The transition between these two tokens is the only "border" allowed.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers. 
*   **Base:** `surface` (#f8f9fa)
*   **Secondary Sections:** `surface_container` (#edeeef)
*   **Floating Elements/Cards:** `surface_container_lowest` (#ffffff)
This nesting creates depth without visual noise, mimicking the way high-end stationery is layered.

### The "Glass & Gradient" Rule
To inject "soul" into the data:
*   **Main CTAs:** Use a subtle linear gradient from `primary` (#00450d) to `primary_container` (#065f18) at a 135-degree angle.
*   **Floating Navigation:** Apply `surface_container_lowest` with a 85% opacity and a `backdrop-filter: blur(12px)` to create a frosted glass effect that allows grocery colors to peek through.

---

## 3. Typography: Editorial Precision

We use a dual-typeface system to balance character with readability.

*   **Display & Headlines (Manrope):** This geometric sans-serif provides a "tech-forward" feel. Use `display-lg` and `headline-md` for savings milestones and category headers. The wider aperture of Manrope communicates transparency and trust.
*   **Body & Data (Inter):** Chosen for its exceptional legibility at small sizes. All price lists, unit comparisons (e.g., "$0.22/oz"), and nutritional data must use `body-md` or `label-md`.
*   **The Pricing Signature:** Prices should never be just "text." Use `title-lg` with a `font-weight: 600` in `primary` (#00450d) to make the "save" value the most prominent editorial element on the page.

---

## 4. Elevation & Depth

We define "up" through tone, not lines.

*   **The Layering Principle:** Rather than adding a stroke to a card, place a `surface_container_lowest` card on top of a `surface_container_low` background. The subtle contrast is enough for the human eye to perceive a change in elevation.
*   **Ambient Shadows:** For high-priority floating elements (like a "Price Drop" alert), use a shadow with a blur of `24px` and an opacity of `6%`. Use a tint of the `on_surface` color (#191c1d) to ensure the shadow feels like a natural obstruction of light, not a "drop shadow" effect.
*   **The Ghost Border:** If a boundary is required for accessibility (e.g., an input field), use `outline_variant` (#c0c9bb) at **15% opacity**. It should be felt, not seen.

---

## 5. Components

### Buttons
*   **Primary:** Gradient of `primary` to `primary_container`. Corner radius: `md` (0.375rem). Use `on_primary` (#ffffff) for text.
*   **Tertiary:** No background or border. Use `secondary` (#005faf) for text. These are for low-priority actions like "View Details."

### Input Fields
*   **Style:** No background color. Only a bottom "Ghost Border" using `outline_variant` at 20% opacity. 
*   **Focus State:** The bottom border transitions to 2px solid `secondary` (#005faf).

### Price Comparison Cards
*   **Structure:** No dividers. Use **Spacing Scale 4** (0.9rem) to separate the "Store Name" from the "Price."
*   **Asymmetry:** Place the product image in the top left, overlapping the edge of the card by `spacing-2` (0.4rem) to create a premium, editorial feel.

### Lists & Dividers
*   **Rule:** Standard horizontal rules (`<hr>`) are banned. 
*   **Alternative:** Use a background shift of `surface_container_high` (#e7e8e9) for every other row in a price list to create a "Zebra" effect that guides the eye without cluttering the interface.

---

## 6. Do’s and Don’ts

### Do
*   **Do** use `tertiary_container` (#40555f) for "Old Prices" that are being compared. It provides enough contrast to be readable but enough "dimming" to feel like the past.
*   **Do** utilize the **Roundedness Scale `xl`** (0.75rem) for main product cards to make the app feel approachable.
*   **Do** lean into white space. If a list feels cramped, increase the padding to **Spacing Scale 6** (1.3rem).

### Don’t
*   **Don't** use pure black (#000000) for text. Always use `on_surface` (#191c1d) to maintain a high-end, soft-contrast feel.
*   **Don't** use standard "Success Green." Only use the system's `primary` and `primary_fixed` greens. They are curated to look like "Fresh Produce," not "Traffic Lights."
*   **Don't** stack more than three levels of surface hierarchy. If you need more depth, use a backdrop blur instead of a fourth gray tone.