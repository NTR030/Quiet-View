"""Build the standalone userscript and an offline, self-contained installation guide."""
from hashlib import sha256
from html import escape, unescape
from pathlib import Path
import re
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parent
SCRIPT = "quiet-view.user.js"
GUIDE = "quiet-view-install.html"
URL = f"https://github.com/NTR030/Quiet-View/releases/latest/download/{SCRIPT}"


def build():
    subprocess.run(["node", "--check", SCRIPT], cwd=ROOT, check=True)
    source = (ROOT / SCRIPT).read_text(encoding="utf-8")
    header, end, _ = source.partition("// ==/UserScript==")
    if not end or not header.startswith("// ==UserScript==\n"):
        raise ValueError("Invalid userscript header")

    def field(name):
        values = re.findall(rf"^// @{name}[ \t]+(.+)$", header, re.M)
        if len(values) != 1:
            raise ValueError(f"Expected a single @{name}")
        return values[0].strip()

    version = field("version")
    if not re.fullmatch(r"(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)\.(?:0|[1-9][0-9]*)", version):
        raise ValueError("Use a three-part numeric @version")
    if field("namespace") != "local.quiet-view" or field("name") != "静看 · B站 / 斗鱼 / 虎牙 / 抖音":
        raise ValueError("A changed identity could install a duplicate userscript")
    if any(field(key) != URL for key in ("updateURL", "downloadURL")):
        raise ValueError("Review the stable release URLs")
    template = (ROOT / "install.template.html").read_text(encoding="utf-8")
    if template.count("@@SOURCE@@") != 1 or template.count("@@VERSION@@") != 1:
        raise ValueError("Check the template slots")
    guide = template.replace("@@VERSION@@", version).replace("@@SOURCE@@", escape(source, quote=False))
    embedded = re.search(r'<textarea\b[^>]*>(.*?)</textarea>', guide, re.S)
    if not embedded or unescape(embedded.group(1)) != source:
        raise ValueError("The offline guide must contain the exact script")

    out = ROOT / "dist"
    out.mkdir(exist_ok=True)
    assets = {SCRIPT: source.encode(), GUIDE: guide.encode()}
    for name, data in assets.items():
        (out / name).write_bytes(data)
    bundle = f"Quiet-View-v{version}.zip"
    with ZipFile(out / bundle, "w") as archive:
        for name, data in assets.items():
            item = ZipInfo(name)
            item.external_attr = 0o100644 << 16
            archive.writestr(item, data, compress_type=ZIP_DEFLATED)
    with ZipFile(out / bundle) as archive:
        if any(archive.read(name) != data for name, data in assets.items()):
            raise ValueError("Archive mismatch")
    names = [*assets, bundle]
    sums = "".join(f"{sha256((out / n).read_bytes()).hexdigest()}  {n}\n" for n in names)
    (out / "SHA256SUMS.txt").write_bytes(sums.encode())
    return version


if __name__ == "__main__":
    print(build())
