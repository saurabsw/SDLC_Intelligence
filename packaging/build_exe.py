import gzip
import pathlib
import subprocess
import sys
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
DIST_HTML = ROOT / "dist" / "index.html"
WV2_CORE = ROOT / "packaging" / "wv2" / "lib" / "net462" / "Microsoft.Web.WebView2.Core.dll"
WV2_WINFORMS = ROOT / "packaging" / "wv2" / "lib" / "net462" / "Microsoft.Web.WebView2.WinForms.dll"
WV2_LOADER = ROOT / "packaging" / "wv2" / "runtimes" / "win-x64" / "native" / "WebView2Loader.dll"
RES_DIR = ROOT / "packaging" / "res"
RES_DIR.mkdir(parents=True, exist_ok=True)

CSC = r"C:\Windows\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
OUT_EXE = ROOT / "PulseFlow_SDLC_Intelligence.exe"
OUT_ZIP = ROOT / "PulseFlow_SDLC_Intelligence.zip"


def compress_gz(src: pathlib.Path, dst: pathlib.Path) -> None:
    data = src.read_bytes()
    with gzip.open(dst, "wb", compresslevel=9) as f:
        f.write(data)


def main() -> int:
    for p in (DIST_HTML, WV2_CORE, WV2_WINFORMS, WV2_LOADER):
        if not p.exists():
            print(f"Missing required file: {p}", file=sys.stderr)
            return 1

    compress_gz(DIST_HTML, RES_DIR / "index.html.gz")
    compress_gz(WV2_CORE, RES_DIR / "Microsoft.Web.WebView2.Core.dll.gz")
    compress_gz(WV2_WINFORMS, RES_DIR / "Microsoft.Web.WebView2.WinForms.dll.gz")
    compress_gz(WV2_LOADER, RES_DIR / "WebView2Loader.dll.gz")

    cmd = [
        CSC,
        "/nologo",
        "/target:winexe",
        "/platform:x64",
        "/optimize+",
        f"/out:{OUT_EXE}",
        "/reference:System.dll",
        "/reference:System.Drawing.dll",
        "/reference:System.Windows.Forms.dll",
        f"/reference:{WV2_CORE}",
        f"/reference:{WV2_WINFORMS}",
        f"/resource:{RES_DIR / 'index.html.gz'},index.html.gz",
        f"/resource:{RES_DIR / 'Microsoft.Web.WebView2.Core.dll.gz'},Microsoft.Web.WebView2.Core.dll.gz",
        f"/resource:{RES_DIR / 'Microsoft.Web.WebView2.WinForms.dll.gz'},Microsoft.Web.WebView2.WinForms.dll.gz",
        f"/resource:{RES_DIR / 'WebView2Loader.dll.gz'},WebView2Loader.dll.gz",
        str(ROOT / "packaging" / "Launcher.cs"),
    ]
    res = subprocess.run(cmd, check=False)
    if res.returncode != 0:
        return res.returncode

    with zipfile.ZipFile(OUT_ZIP, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        zf.write(OUT_EXE, arcname=OUT_EXE.name)

    print(f"Built {OUT_EXE.name}: {OUT_EXE.stat().st_size:,} bytes")
    print(f"Built {OUT_ZIP.name}: {OUT_ZIP.stat().st_size:,} bytes")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
