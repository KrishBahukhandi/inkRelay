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

To use your own domain, add the exact hostname to the hosting project. At your DNS provider, set the record requested by that host. The site uses hash-based routes and relative asset paths and can also run under a subdirectory.

## Repository contents

- `site/` contains the HTML, CSS, JavaScript, fonts, catalogue data and interface art.
- `media/` contains the licensed comic page images grouped into ZIP archives. These are build inputs. The published site serves ordinary image files on demand.
- `dist/` is the generated website.

## Credits and publication

*Give My Regards to Black Jack* by **SHUHO SATO** uses images derived from the official English PDFs. The reader hosts volumes 1, 3, 4, 5, 6, 8, 9, 10, 12 and 13. See the [publisher’s terms and post-publication notice requirement](https://densho810.com/free/).

*Pepper&Carrot* and three short comics credit David Revoy and the relevant contributors. The reader carries each work’s source, attribution, licence and image conversion notice. See [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).

Other publisher listings link to official editions. The site contains no advertising integration.
