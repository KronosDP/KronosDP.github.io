# Run with PowerShell, pdfLaTeX, pdfinfo, pdftotext and pdftoppm on PATH.
param([switch]$IncludeLetters)
$ErrorActionPreference = 'Stop'
$public = Join-Path $PSScriptRoot '../public'
$work = Join-Path ([IO.Path]::GetTempPath()) ('darrel-cv-' + [guid]::NewGuid())
$versions = [ordered]@{ 'resume-ai' = 2; 'resume-ml' = 1; 'resume-research' = 1 }

function Build-LatexDocument([string]$name, [int]$pages) {
    foreach ($pass in 1..2) {
        pdflatex -halt-on-error -interaction=nonstopmode "-output-directory=$work" "$name.tex" | Out-Null
        if ($LASTEXITCODE) { throw "Check $work/$name.log" }
    }
    if (Select-String -LiteralPath "$work/$name.log" -Pattern 'Overfull \\[hv]box') {
        throw "Text overflow in $work/$name.log"
    }
    if (!(pdfinfo "$work/$name.pdf" | Select-String "^Pages:\s+$pages$")) {
        throw "Expected $pages page(s) in $work/$name.pdf"
    }
}

New-Item -ItemType Directory -Path $work | Out-Null
Push-Location $PSScriptRoot
try {
    foreach ($name in $versions.Keys) {
        Build-LatexDocument $name $versions[$name]
        $txt = "$work/$name.txt"
        pdftotext -raw -enc UTF-8 -nopgbrk "$work/$name.pdf" $txt
        if ($LASTEXITCODE) { throw "Could not extract $name text." }
        $text = [IO.File]::ReadAllText($txt).Replace("`r`n", "`n")
        if ($text -notmatch 'Research Experience\nNVIDIA AI Research Intern ' -or
            $text -notmatch 'PT Omni Solutions Indonesia September\u2013December 2026') {
            throw "Check title, order and spacing in $txt"
        }
        $text = $text -replace '(?m)^Darrel Danadyaksa Poli AI Engineer . 2 / 2\n', ''
        $text = $text -replace '(?m)^(Research Experience|Engineering Experience|Technical Skills|Education|Selected Projects.*|Selected Project and Teaching|Additional Engineering and Leadership|Teaching and Technical Training)$', ("`n" + '$1' + "`n")
        $text = $text -replace '(?m)^(Meeting\.ai July|Video-based parking detection|Indonesian headline classification|Tak Sendiri |BEM Fakultas |SIKAP |Candidate College |BNI University |COMPFEST 18 |University of Indonesia . Calculus practice)', ("`n" + '$1')
        $text = $text -replace '\n{3,}', "`n`n"
        $text = $text.Replace('Research write-up', 'https://kronosdp.github.io/projects/sequence-model-capacity-regular-languages/')
        [IO.File]::WriteAllText($txt, $text.Trim() + "`n", [Text.UTF8Encoding]::new($false))
    }
    pdftoppm -png -singlefile -f 1 -l 1 -scale-to-x 700 -scale-to-y -1 "$work/resume-ai.pdf" "$work/resume-preview"
    if ($LASTEXITCODE) { throw 'Could not render CV preview.' }
    if ($IncludeLetters) {
        foreach ($letter in Get-ChildItem -Filter 'cover-letter-*.tex') {
            Build-LatexDocument $letter.BaseName 1
        }
    }
    # Refresh the portfolio only after all requested documents passed.
    foreach ($name in $versions.Keys) {
        foreach ($ext in 'pdf','txt') {
            Copy-Item -LiteralPath "$work/$name.$ext" -Destination "$name.$ext" -Force
            Copy-Item -LiteralPath "$work/$name.$ext" -Destination "$public/cv/$name.$ext" -Force
        }
    }
    Copy-Item -LiteralPath "$work/resume-ai.pdf" -Destination 'resume.pdf' -Force
    Copy-Item -LiteralPath "$work/resume-preview.png" -Destination "$public/images/cv/resume-preview.png" -Force
    if ($IncludeLetters) {
        Get-ChildItem -LiteralPath $work -Filter 'cover-letter-*.pdf' | Copy-Item -Destination $PSScriptRoot -Force
    }
    Get-ChildItem -LiteralPath $work -File | Remove-Item -Force
    Remove-Item -LiteralPath $work
} finally {
    Pop-Location
}
