# art

Two landing pages with a shared project index.

| Project | Source branch | Page in the assembled site |
| --- | --- | --- |
| Sillage · Cocktails & Vinyl | `sillage-cocktail-bar` | `projects/sillage/index.html` |
| Still & Stem · Floral Boutique | `still-and-stem` | `projects/still-and-stem/index.html` |

`main` contains the index and the assembly script. Each landing page is maintained on its own branch.

## Preview both projects

From `main`, run `./assemble-site.sh` and open `site-preview/index.html` in a browser. The script reads the committed versions of both project branches. To use remote-tracking refs after fetching, run:

```sh
./assemble-site.sh ./site-preview origin/sillage-cocktail-bar origin/still-and-stem
```

Choose a new output directory for subsequent builds. The assembled folder is ready to serve with any static file server.
