"""Check the exported CVs. Run with pdftotext on PATH and pypdf + pdfplumber installed."""
from pathlib import Path
from subprocess import check_output
from urllib.parse import urlparse

import pdfplumber
from pypdf import PdfReader

HERE = Path(__file__).resolve().parent
PUBLIC = HERE.parent / "public" / "cv"
WRITEUP = "https://kronosdp.github.io/projects/sequence-model-capacity-regular-languages/"
VERSIONS = {"resume-ai": 2, "resume-ml": 1, "resume-research": 1}


def check(name, pages):
    pdf = PUBLIC / f"{name}.pdf"
    txt = pdf.with_suffix(".txt")
    assert pdf.read_bytes() == (HERE / pdf.name).read_bytes(), f"Stale public PDF: {name}"
    assert txt.read_text("utf8") == (HERE / txt.name).read_text("utf8"), f"Stale public text: {name}"
    reader = PdfReader(pdf)
    assert len(reader.pages) == pages, f"Unexpected page count: {name}"
    text = check_output(["pdftotext", "-raw", "-enc", "UTF-8", "-nopgbrk", str(pdf), "-"]).decode("utf8")
    words = text.split()
    with pdfplumber.open(pdf) as doc:
        for engine, source in (("pdfplumber", doc), ("pypdf", reader)):
            parsed = " ".join(page.extract_text() for page in source.pages).split()
            assert parsed == words, f"Check word boundaries and order in {name} with {engine}"
        assert min(c["size"] for p in doc.pages for c in p.chars if c["text"].strip()) >= 10, name
    expected = " ".join(words).replace("Darrel Danadyaksa Poli AI Engineer • 2 / 2 ", "")
    assert " ".join(txt.read_text("utf8").split()) == expected.replace("Research write-up", WRITEUP), name
    assert "Research Experience NVIDIA AI Research Intern" in expected, name
    assert expected.index("NVIDIA") < expected.index("PT Omni") < expected.index("Meeting.ai"), name
    links = {a.get_object()["/A"]["/URI"] for page in reader.pages for a in page.get("/Annots", [])}
    assert WRITEUP in links and "mailto:darrel.danadyaksa19@gmail.com" in links, name
    for link in links:
        url = urlparse(link)
        assert url.scheme in ("https", "mailto"), link
        if url.hostname == "kronosdp.github.io":
            path = HERE.parent / "dist" / url.path.lstrip("/")
            assert (path / "index.html").is_file() or path.is_file(), f"Missing site link: {link}"
    print(f"{name}: {pages} page(s), {len(words)} tokens matched in three readers, {len(links)} links")


if __name__ == "__main__":
    assert (HERE / "resume.pdf").read_bytes() == (PUBLIC / "resume-ai.pdf").read_bytes()
    for version, page_count in VERSIONS.items():
        check(version, page_count)
