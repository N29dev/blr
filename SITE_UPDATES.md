# Automatic site updates

The versioned GitHub Pages workflow builds a static artifact from tracked files.
It stamps HTML with the commit SHA, versions recognized local JS/CSS references,
and generates /site-build.json. Large media assets keep their original URLs.
The updater polls every 30 seconds while visible, on return, and on demand.
It never reloads automatically. Reloading Replay Studio may clear loaded matches.

Activation: after merging, open repository Settings > Pages > Build and deployment
> Source > GitHub Actions. Run the Versioned GitHub Pages workflow manually once.
It will deploy automatically on subsequent main pushes. Preserve the existing
custom domain setting. Until the source is switched, the workflow builds and
tests but skips deployment; the current branch-based website remains unchanged.

The checker does not provide offline caching or CDN purging. Dynamic URLs that
are not literal local code references retain their original cache behavior.
