$ErrorActionPreference = "Continue"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Target = Join-Path $Root "pdf-text"
New-Item -ItemType Directory -Force -Path $Target | Out-Null

$Files = @(
    @{
        Name = "01_POSE_Haryana_2026-27.pdf"
        Url = "https://harchhatravratti.highereduhry.ac.in/Notices/POSEGuidelinesandAnnesures2026.pdf"
    },
    @{
        Name = "02_POSE_Haryana_2025-26_HISTORICAL.pdf"
        Url = "https://harchhatravratti.highereduhry.ac.in/Notices/POSEGuidelinesandAnnesures2025.pdf"
    },
    @{
        Name = "03_CSSS_Central_Sector_Scholarship_Guidelines_2024.pdf"
        Url = "https://scholarships.gov.in/public/schemeGuidelines/CSSS_GUIDLINES_07022024_updated.pdf"
    },
    @{
        Name = "04_ST_Higher_Education_Fellowship_Guidelines.pdf"
        Url = "https://scholarships.gov.in/public/schemeGuidelines/tribalfellowshipguideline.pdf"
    },
    @{
        Name = "05_AICTE_Pragati_Saksham_FAQ_HISTORICAL.pdf"
        Url = "https://aicte-qa.aicte-india.org/sites/default/files/prasak-1920-faq.pdf"
    },
    @{
        Name = "06_Disability_Scholarship_Guidelines.pdf"
        Url = "https://scholarships.gov.in/public/schemeGuidelines/DEPDGuidelines_1.pdf"
    }
)

$Log = @()
foreach ($File in $Files) {
    $Destination = Join-Path $Target $File.Name
    Write-Host "`nDownloading $($File.Name) ..." -ForegroundColor Cyan
    try {
        Invoke-WebRequest -Uri $File.Url -OutFile $Destination -UseBasicParsing -TimeoutSec 90
        $Bytes = [System.IO.File]::ReadAllBytes($Destination)
        $Signature = [System.Text.Encoding]::ASCII.GetString($Bytes[0..([Math]::Min(4, $Bytes.Length - 1))])
        if ($Bytes.Length -lt 5 -or -not $Signature.StartsWith("%PDF-")) {
            Remove-Item $Destination -Force -ErrorAction SilentlyContinue
            throw "Downloaded response is not a valid PDF (PDF signature missing)."
        }
        $Log += [PSCustomObject]@{ File = $File.Name; Status = "DOWNLOADED"; Bytes = $Bytes.Length; URL = $File.Url }
        Write-Host "Saved and PDF signature verified." -ForegroundColor Green
    }
    catch {
        $Log += [PSCustomObject]@{ File = $File.Name; Status = "FAILED"; Bytes = 0; URL = $File.Url; Error = $_.Exception.Message }
        Write-Warning "Could not download $($File.Name): $($_.Exception.Message)"
    }
}
$Log | Export-Csv -NoTypeInformation -Encoding UTF8 -Path (Join-Path $Root "metadata\download-log.csv")
Write-Host "`nDownload summary:" -ForegroundColor Yellow
$Log | Format-Table -AutoSize
Write-Host "`nReview metadata\download-log.csv for failures. Do not treat failed or outdated sources as current policy."
