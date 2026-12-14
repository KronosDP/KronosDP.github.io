# Run with PowerShell, pdflatex (MiKTeX or TeX Live) and Poppler on PATH.
$ErrorActionPreference = 'Stop'
$public = Join-Path $PSScriptRoot '../public'
$work = Join-Path ([IO.Path]::GetTempPath()) ('darrel-cv-' + [guid]::NewGuid())
New-Item -ItemType Directory -Path $work | Out-Null
Push-Location $PSScriptRoot
try {
    $pdf = Join-Path $work 'resume-ai.pdf'
    $txt = Join-Path $work 'resume-ai.txt'
    foreach ($pass in 1..2) {
        pdflatex -halt-on-error -interaction=nonstopmode "-output-directory=$work" resume-ai.tex | Out-Null
        if ($LASTEXITCODE) { throw "Check $work/resume-ai.log" }
    }
    if (!(pdfinfo $pdf | Select-String '^Pages:\s+2$')) { throw 'Expected a two-page CV.' }
    pdftotext -raw -enc UTF-8 -nopgbrk $pdf $txt
    if ($LASTEXITCODE) { throw 'Could not extract CV text.' }
    $text = [IO.File]::ReadAllText($txt)
    $text = $text -replace '(?m)^(Selected experience|Technical skills|Education|Selected projects and competitions|Engineering and leadership|Teaching and technical training)\r?$', ("`n" + '$1' + "`n")
    $text = $text -replace '(?m)^Darrel Danadyaksa Poli AI Engineer . 2 / 2\r?\n', ''
    $text = $text.Replace('Research write-up', 'https://kronosdp.github.io/projects/sequence-model-capacity-regular-languages/')
    [IO.File]::WriteAllText($txt, $text.Replace("`r`n", "`n").Trim() + "`n")
    pdftoppm -png -singlefile -f 1 -l 1 -scale-to-x 700 -scale-to-y -1 $pdf "$work/resume-preview"
    if ($LASTEXITCODE) { throw 'Could not render CV preview.' }
    foreach ($target in @('resume.pdf', 'resume-ai.pdf', "$public/cv/resume-ai.pdf")) {
        Copy-Item -LiteralPath $pdf -Destination $target -Force
    }
    Copy-Item -LiteralPath $txt -Destination 'resume-ai.txt' -Force
    Copy-Item -LiteralPath $txt -Destination "$public/cv/resume-ai.txt" -Force
    Copy-Item -LiteralPath "$work/resume-preview.png" -Destination "$public/images/cv/resume-preview.png" -Force
    Get-ChildItem -LiteralPath $work -File | Remove-Item -Force
    Remove-Item -LiteralPath $work
} finally {
    Pop-Location
}
