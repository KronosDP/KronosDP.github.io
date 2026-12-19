# CV exports

Edit shared typography, contact information and reusable bullets in `common.tex`. Each document selects the evidence and order for its audience.

| Source | Public download | Length |
| --- | --- | --- |
| `resume-ai.tex` | Full CV at `/cv/resume-ai.pdf` | 2 pages |
| `resume-ml.tex` | Machine Learning Engineer at `/cv/resume-ml.pdf` | 1 page |
| `resume-research.tex` | Research Engineer at `/cv/resume-research.pdf` | 1 page |

Run `./cv/build.ps1` from the repository root with pdfLaTeX, pdfinfo, pdftotext and pdftoppm on PATH. This refreshes the PDFs, matching text downloads, first-page preview and legacy `cv/resume.pdf` alias. Pass `-IncludeLetters` to refresh the dated cover letters too.

Run `npm run build`, then `python cv/check.py` with pypdf and pdfplumber installed. The check compares text extraction across three readers, checks page counts, font size, site links and agreement between public and local files. Run `npm run check:links` and `npm run test:site` for the website. Check the rendered pages after editing. Employer portals may interpret fields differently.

To change the length of a version, update the page count in the build script, extraction check and download label in `src/pages/cv.astro`. Keep phone numbers and private application materials out of this public repository.
