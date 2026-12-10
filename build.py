"""Build the standalone InkRelay website in dist/ with Python 3."""
from pathlib import Path
from tempfile import TemporaryDirectory
import shutil
import zipfile

from seo import generate

ROOT = Path(__file__).resolve().parent


def build():
    with TemporaryDirectory(dir=ROOT) as temporary:
        site = Path(temporary) / "site"
        shutil.copytree(ROOT / "site", site)
        for archive in sorted((ROOT / "media").glob("*.zip")):
            with zipfile.ZipFile(archive) as bundle:
                for item in bundle.infolist():
                    relative = Path(item.filename)
                    if (relative.parent.as_posix() not in {"art/manga", "art/revoy"}
                            or relative.suffix not in {".avif", ".webp"}):
                        raise ValueError(f"Unexpected asset path in {archive.name}: {relative}")
                    target = site / relative
                    target.parent.mkdir(parents=True, exist_ok=True)
                    with bundle.open(item) as source, target.open("xb") as dest:
                        shutil.copyfileobj(source, dest)
        # Check every image listed in the reader before replacing any previous build.
        import json
        source = (site / "comics.js").read_text(encoding="utf-8")
        series, _ = json.JSONDecoder().raw_decode(source.split("=", 1)[1].lstrip())
        pages = [page for title in series for chapter in title["episodes"] for page in chapter["pages"]]
        for page in pages:
            if not (site / page).is_file():
                raise FileNotFoundError(page)
        generate(site)
        output = ROOT / "dist"
        if output.exists():
            output.rename(Path(temporary) / "previous")
        site.rename(output)
        print(f"Built {len(pages):,} comic pages in {output.name}/")


if __name__ == "__main__":
    build()
