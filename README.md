# InkRelay

A static manga reader and discovery catalogue. Readers can open licensed comic pages, jump to a page, save a series, and resume reading in the same browser. Publisher listings open the official editions.

## Build and run

From the repository root, run these commands with Python 3.

```sh
python3 build.py
python3 -m http.server 8000 --directory dist
```

Open http://localhost:8000. The build unpacks the included comic images, verifies the reader's page paths, and produces a self-contained static website. It requires no package installation, credentials, or downloads.

## Host the website

Connect this repository to a static host with Python 3 available. Use the repository root as the working directory, `python3 build.py` as the build command, and `dist` as the publish directory. You can also build locally and upload the contents of `dist/` to an ordinary web server.

The production hostname is `inkrelay.bahukhandi-labs.com`. Add it to the host and point its DNS record to the value supplied by the host. Enable HTTPS, choose this hostname as the primary domain, and redirect any public deployment aliases to it. Serve directory indexes normally and configure the generated `404.html` with a real HTTP 404 status for missing paths.

## Search and sharing

The build generates HTML for each series, hosted reading unit, guide and directory page. Links work on a static host without rewrite rules. The search and personal library run under `app/`. Legacy hash bookmarks resolve to the corresponding new page in a browser.

- The production build writes canonical URLs, social previews, structured data, `robots.txt` and `sitemap.xml`. Original and editorial pages are eligible for indexing. Basic publisher listings are searchable within InkRelay and carry a `noindex` directive.
- To build for a different production URL or a subdirectory, set `SITE_URL` to the complete public address before running the build. Use `SITE_INDEXING=off` for preview builds.
- Once the domain is serving the production build, verify ownership in Google Search Console and submit `https://inkrelay.bahukhandi-labs.com/sitemap.xml`. Use URL Inspection on the homepage, a guide and a hosted comic to check what Google can fetch.

## Repository contents

- `site/` contains the HTML, CSS, JavaScript, fonts, catalogue data and interface art.
- `media/` contains the licensed comic page images grouped into ZIP archives. These are build inputs. The published site serves ordinary image files on demand.
- `dist/` is the generated website.

## Credits and publication

*Give My Regards to Black Jack* by **SHUHO SATO** uses images derived from the official English PDFs. The reader hosts volumes 1, 3, 4, 5, 6, 8, 9, 10, 12 and 13. See the [publisher’s terms and post-publication notice requirement](https://densho810.com/free/).

*Pepper&Carrot* and three short comics credit David Revoy and the relevant contributors. The reader carries each work’s source, attribution, licence and image conversion notice. See [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).

Other publisher listings link to official editions. The site contains no advertising integration.
