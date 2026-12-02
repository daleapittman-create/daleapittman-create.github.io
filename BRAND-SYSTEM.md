# Dale Pittman Designs / web masters

- Header and navigation: `_includes/dpd-header.html`
- Footer and product shortcuts: `_includes/dpd-footer.html`
- Font and stylesheet links: `_includes/dpd-head.html`
- Brand palette, typography, header/footer appearance, and app skins: `assets/dpd.css`

GitHub Pages renders the includes at build time. Main pages opt in with YAML front matter (`layout: null`) and the three includes. Use `overlay=true` only when a dark hero sits under the header. Set `active` to `portfolio`, `studio`, `about`, or `contact` where appropriate. Keep local page and workbench styles for workflow-specific controls. Use Source Sans 3, Cormorant italic display accents, deep teal, warm paper, peach status accents, thin edges, and restrained surface depth. Change global navigation in the master, not individual pages.

The Noir, Design, personal Zora and Corridor families remain intentionally unlisted and keep their own styling. Do not add inbound links to them from the main site. Their public direct URLs are not authentication, and robots metadata is only a search-engine request. The synthetic TAM review is a separate app and is included in the branded family.
