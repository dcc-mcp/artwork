---
name: dcc-admin-ui-assets
description: Design and review DCC Buddy conversation portraits, controls, service listings, icons, galleries and Admin or Marketplace UI assets using Studio themes and accessibility tokens.
---

# Work from the component and the state

Before design work, follow the [Artwork source and cross-platform checks](references/studio.md).

1. Identify the product, surface, state and smallest placement. Read the [component checks](references/admin-ui-contract.md). Write **DCC Buddy** wherever the product name is displayed. Preserve API contracts and existing command names.
2. Use the matching Studio master for product identity. For integration cards, use an original workflow icon and visible host name. Omit vendor marks by default. Reuse the local button and semantic icon components for ordinary actions.
3. Use **human portraits in chat**. Pick `classic`, `fold` or `chick` and the real state, including neutral, thinking, searching, executing, waiting, success, failed, speaking and blink. Pets belong only to explicitly dispatched, active MCP or CUA work. Keep their separate skin and role contracts.
4. In an embedded panel, use the [host extension checks](references/admin-ui-contract.md#extending-a-dcc-host). Resolve the live native theme first, then the documented defaults for that host. Match its control density, keyboard scope, colors, hover and focus. For standalone views resolve semantic colors and typography from the pinned system. Pair each action with its label, focus, failure and recovery path. Provide a static equivalent for motion.
5. Test the narrowest and widest supported layouts, both themes and keyboard operation. Report the checks actually performed. For UI evidence use the [bound capture route](references/studio.md#evidence). A rendered fixture or design mockup remains an illustration.
