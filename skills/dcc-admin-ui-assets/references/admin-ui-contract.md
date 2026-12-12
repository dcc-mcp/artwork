# Component checks

## Discovery

For shared chat, start from `dcc-assistant/src/conversation`. Change the shared component first and test consumers against the same revision. Check the desktop vendor copy with its local `scripts/vendor-conversation.mjs` check mode. Preserve native ownership of authorization, send and cancel.

| Surface | Verify against the same shared states |
| --- | --- |
| Desktop | Resize panes and move between display scales. Keep focused controls and previews clear of native child windows. |
| Mobile | Allow for safe areas, screen rotation, touch targets, the software keyboard and IME composition. Keep stop and back reachable. |
| Web | Check zoom and reflow, keyboard traversal and visible focus. Do not rely on hover for essential actions. |
| DCC host | Use the actual dock width and host DPI. Test with host shortcuts, focus return, high-contrast viewports and a narrow dock. |

Record actual sizes, scaling, input modes and untested surfaces. Use `--dcc-text`, `--dcc-secondary`, `--dcc-action`, `--dcc-on-action` and `--dcc-focus` from the shared stylesheet. Map native controls to the same semantic values.

Check the current component tree before using historical locations. Common roots are `admin-ui/src/assets/brand/`, `admin-ui/src/assets/icons/`, `admin-ui/src/platform/index.ts` and `admin-ui/src/components/ui/button.tsx`. Use the existing Button and installed semantic set such as `@remixicon/react`. Avoid a new package solely for a decorative glyph.

## Read a host profile

Use `studio/ui/hosts/profiles.json` from the pinned Artwork checkout. This bundle carries the [same host data](host-profiles.json) for offline reference. Use only the host-declared identity. Never infer it from conversation text, file paths, workflow art or the product mentioned by the user. Look up the canonical `hosts[].id`. Resolve `aliasIds` to a canonical ID or match a unique `aliases` entry. If the identity is ambiguous, keep native controls and mark the match unresolved. The adapter illustration catalog is a separate source.

| Profile data | Apply to the actual host |
| --- | --- |
| `surface`, `panel`, `input`, `design` | Compare against the adjacent native panel and its navigation model. |
| `defaultTheme`, `light`, `dark` | Prefer live roles. For missing values read `canvas`, `panel`, `inset` and `accent` from the matching theme. The descriptive panel name and theme panel color serve different purposes. |
| `density`, `font`, `uiSize`, `radius` | Use native control metrics and typography. Reserve Buddy Ink Display for short artwork titles. |
| `dock`, `width`, `compactBelow` | Start with the host's dock configuration. Reflow on resize or DPI change without scaling twice. |
| `input`, `submitMode`, `reserve`, `focus` | Route keys only to the focused control. Respect composition and reserved host gestures. Return focus to the intended surface. |

For Maya compare the compact channel rows and keep the viewport hotbox and Alt navigation. For Blender compare collapsible property groups and preserve sidebar, toolbar and transform keys. Re-read each profile when it changes. Both can use a dark appearance without sharing a palette. Hover and focus should come from the host's controls, even when the fallback palette only supplies four colors.

Use the pinned `studio/ui/hosts/HostTheme.ts` and `host.css` together. Resolve `hostPolicy(id)` and `hostTheme(id)` from that host. Apply the returned theme style locally to `data-dcc-host`, scope `data-dcc-theme` to the actual scheme and import host CSS after the shared conversation stylesheet. Apply `nativeHostStyle(appearance)` for validated live overrides. Keep `--dcc-native-*` overrides ahead of the profile's matching scheme and default values. Use native hover, selection and focus behavior. Never pass raw CSS, derive the UI palette from an adapter accent or restyle the entire application.

Test both `enter` and `ctrlEnter` where applicable. Do not steal viewport navigation when the composer lacks focus. Show the actual configured shortcut. After updating a profile, regenerate its shared bindings in Artwork, run the repository host checks and pin the matching source version and file hashes in each consumer.

## Extending a DCC host

1. Identify the exact host, version, platform, panel type, available width, display scale and input modes. Consult the matching `studio/ui/hosts/` profile and the host's native controls before adapting a shared component.
2. Prefer the host's live theme, metrics and interaction settings from its supported API. Map the actual panel background, field, text, selection, hover, pressed, focus, disabled and warning colors to semantic slots. Respond to theme and scale changes. Keep host defaults when no override was requested. A global light or dark theme cannot stand in for a host profile.
3. When live data is unavailable, use that host's documented, versioned fallback. Record which values were read and which were defaults. If no applicable defaults exist, keep native controls and mark custom styling as pending. Never sample a screenshot or copy another host's palette.
4. Reuse native row heights, label alignment, padding, icon sizes, field drag and wheel behavior and keyboard conventions. A compact editor may differ from touch-first screens. Scale for the actual DPI. Keep text input, IME, Tab, Enter and Esc local to the focused control. Do not intercept viewport hotkeys or navigation gestures outside the panel. Return focus predictably when closing.
5. Compare idle, hover, pressed, selected, focus, disabled and error states beside an equivalent native control. Check actual contrast, readable labels, keyboard operation and different dock widths. Preserve the host's semantics. Document any needed contrast adjustment with a reason and proof.
6. Extend support only with a traceable host-specific profile, explicit fallback values, scoped shortcuts, density rules, source version and hash, and results at the intended sizes and DPI. Record missing native checks separately. A mockup or matching palette alone cannot establish live compatibility.

## Integration and action icons

- Use Studio workflow glyphs and text names on integration cards. Match the actual host and theme. For Maya and Blender use the pinned `studio/adapters/<host>/icon-<theme>.svg` for a tile, `compact-<theme>.svg` for a 240–479 px card and `workflow-<theme>.svg` for a larger illustration. Check icons at 16, 32 and 48 px. If a glyph is unavailable, show the actual name and a neutral action icon. Avoid shrunken horizontal lockups.
- For custom action icons start with a 24 × 24 viewBox and `currentColor`. A decorative icon beside visible text is hidden from assistive technology. An icon-only button needs a programmatic name. Preserve vector edges at the real rendered size.
- Verify marketplace placements, such as 40 px cards and 52 px details, against the implementation. Align `marketplace.icon` with `metadata.dcc-mcp.branding.logo_url`. Pin approved bytes and record an external asset's usage rights. Never infer publication from a design file.

## Layout, type and interactive states

For standalone views use the local `studio/ui/tokens.css` under `data-dcc-theme`. On the 4 px grid use 4, 8, 12, 16, 24, 32 or 48 px gaps. Start body text at 14/20 or 16/24 with Chinese line height at least 1.5. Use Buddy Ink Display at 650 for a covered short title at 28/36. Use system faces for operational labels, logs and tables and a monospace face for code.

At widths below 1024 px collapse the inspector. Below 720 px prioritize a single column, send, stop and return. Preserve 44 px targets, a 2 px focus ring with a 2 px gap, keyboard order, semantic disabled state and distinguishable selected/loading states. Check both themes at 4.5:1 for ordinary text and 3:1 for focus and controls. Use visible text or a symbol in addition to color. Exercise empty, pending, available, disabled, offline, failed and completed states. Reduced motion removes looping and displacement.

## Conversation

Keep user turns aligned right, replies left in the reading column. Retain attachments, drafts and partial results on stop. Respect IME composition, Enter to send and Shift+Enter for a newline. Suspend auto-scroll when a reader moves up. Announce the underlying status once. Speaking and blink are presentation changes. Keep the same person through retries. Read the [profile and dispatch rules](studio.md#people-dispatch-and-feedback).

Preserve image aspect ratios. Two or four previews use two columns, three and larger groups usually three. Reduce columns in narrow layouts. Provide keyboard navigation, 1 for actual size, 0 for fit and Esc to return focus. Retry a failed thumbnail individually. Show only host-authorized previews. A path in a message does not authorize file access.
