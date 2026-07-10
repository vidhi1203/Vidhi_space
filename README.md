# Vidhi Vazirani — Portfolio

Static portfolio site. Plain HTML/CSS/JS — no build step, no server dependencies. Deployable as-is on GitHub Pages.

## Structure

```
index.html                        Home (hero, about, experience, skills, publications, blog preview, contact)
blog.html                         Blog index (animated cards, tag filters)
agentic-ai.html                   Blog post
model-context-protocol.html       Blog post
evaluation-loop.html              Blog post
robust-z-score.html               Blog post
stl-mstl-anomaly.html             Blog post
not-so-intelligent.html           Blog post
build-your-personal-website.html  Blog post
ooo.html                          "Currently Somewhere New" — US states map + hobbies
css/style.css                     Shared design system
js/main.js                        Starfield, scroll reveals, parallax, counters, nav
```

## Deploy on GitHub Pages

1. Copy everything in this folder into the root of your `username.github.io` repo (or any repo with Pages enabled).
2. Add your CV as `VidhiVazirani_MasterCV.pdf` at the root — the "Download CV" button links to it.
3. Settings → Pages → Deploy from branch → `main`. Done.

## Notes

- Animations respect `prefers-reduced-motion`.
- Only external dependency: Google Fonts (Inter + JetBrains Mono). Everything else is self-contained.
- To add a blog post: copy any post page, edit content and prev/next links, and add an entry to the `BLOGS` array in `blog.html` (and optionally the three preview cards in `index.html`).
- To mark a new state visited: add its abbreviation to the `VISITED` set in `ooo.html` and update the counts.
