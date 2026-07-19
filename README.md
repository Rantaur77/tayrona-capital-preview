# Tayrona Capital Financial Group — Website

Static marketing site for Tayrona Capital. Plain HTML, CSS, and JavaScript, no build step.

## Structure

- `index.html` — Homepage (entry point)
- The Group: `about.html`, `history.html`, `governance.html`, `principles.html`
- Maisons: `tayrona-maisons.html`, `qvinto.html`, `ameria-riva.html`, `tayrona-cacao.html`, `rudis-sylva.html`, `sagana.html`
- Global Finance & Development: `global-finance-development.html`, `project-finance.html`, `sovereign-finance.html`, `joint-venture.html`, `capital-enhancement.html`, `strategic-investment.html`
- Ventures: `tayrona-ventures.html`, `tayrona-emeralds.html`, `tayrona-mgo.html`, `tayrona-entertainment-group.html`
- `enquire.html` — Contact / enquiries
- `assets/` — Images and logos
- `.image-slots.state.json` — Persisted images for `<image-slot>` placeholders. Keep this committed; the live site reads it to display filled imagery.

## Local preview

Serve the folder with any static server, for example:

```
npx serve .
```

Then open the printed URL. Opening `index.html` directly via `file://` also works, but a server is recommended so relative asset paths and the image-slot sidecar load correctly.

## Deployment (Vercel)

This is a static site. No framework, no build command, no output directory.
When connected to Git, every push to the production branch redeploys automatically,
and every branch/PR gets its own preview URL.
