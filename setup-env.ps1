# Script Setup Environment Variables untuk IDStock Analysis
# Script ini akan membantu membuat file .env dari template

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "IDStock Analysis - Environment Setup" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Function untuk copy file jika belum ada
function Copy-EnvFile {
    param(
        [string]$Source,
        [string]$Destination
    )
    
    if (Test-Path $Destination) {
        Write-Host "⚠️  File $Destination sudah ada. Melewati..." -ForegroundColor Yellow
        return $false
    } else {
        Copy-Item $Source $Destination
        Write-Host "✅ File $Destination berhasil dibuat" -ForegroundColor Green
        return $true
    }
}

# Function untuk generate random JWT secret
function Generate-RandomSecret {
    $bytes = New-Object byte[] 32
    $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    $rng.GetBytes($bytes)
    return [System.Convert]::ToBase64String($bytes) -replace '[+/=]', ''
}

Write-Host "📋 Membuat file .env dari template..." -ForegroundColor Blue
Write-Host ""

# Root .env
$rootEnvCreated = Copy-EnvFile ".env.example" ".env"

# Backend .env
$backendEnvCreated = Copy-EnvFile "backend\.env.example" "backend\.env"

# Frontend .env
$frontendEnvCreated = Copy-EnvFile "frontend\.env.example" "frontend\.env"

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Setup API Keys" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Tanya apakah user ingin mengisi API keys sekarang
$fillNow = Read-Host "Apakah Anda ingin mengisi API keys sekarang? (y/n)"

if ($fillNow -eq "y" -or $fillNow -eq "Y") {
    Write-Host ""
    Write-Host "📝 Silakan masukkan API keys Anda:" -ForegroundColor Blue
    Write-Host "(Tekan Enter untuk skip dan isi manual nanti)" -ForegroundColor Gray
    Write-Host ""
    
    # DeepSeek API Key (WAJIB)
    Write-Host "🔑 DeepSeek API Key (WAJIB untuk AI Analysis):" -ForegroundColor Yellow
    Write-Host "   Dapatkan di: https://platform.deepseek.com/" -ForegroundColor Gray
    $deepseekKey = Read-Host "   Masukkan DeepSeek API Key"
    
    # IDX API Key (OPSIONAL)
    Write-Host ""
    Write-Host "📊 IDX API Key (OPSIONAL):" -ForegroundColor Yellow
    Write-Host "   Dapatkan di: https://www.idx.co.id/" -ForegroundColor Gray
    $idxKey = Read-Host "   Masukkan IDX API Key (atau tekan Enter untuk placeholder)"
    
    # Yahoo Finance API Key (OPSIONAL)
    Write-Host ""
    Write-Host "📈 Yahoo Finance API Key (OPSIONAL):" -ForegroundColor Yellow
    Write-Host "   Dapatkan di: https://rapidapi.com/apidojo/api/yahoo-finance1" -ForegroundColor Gray
    $yahooKey = Read-Host "   Masukkan Yahoo Finance API Key (atau tekan Enter untuk placeholder)"
    
    # FMP API Key (OPSIONAL)
    Write-Host ""
    Write-Host "💰 Financial Modeling Prep API Key (OPSIONAL):" -ForegroundColor Yellow
    Write-Host "   Dapatkan di: https://site.financialmodelingprep.com/developer/docs/" -ForegroundColor Gray
    $fmpKey = Read-Host "   Masukkan FMP API Key (atau tekan Enter untuk placeholder)"
    
    # News API Key (OPSIONAL)
    Write-Host ""
    Write-Host "📰 News API Key (OPSIONAL):" -ForegroundColor Yellow
    Write-Host "   Dapatkan di: https://newsapi.org/" -ForegroundColor Gray
    $newsKey = Read-Host "   Masukkan News API Key (atau tekan Enter untuk placeholder)"
    
    Write-Host ""
    Write-Host "💾 Menyimpan API keys ke file .env..." -ForegroundColor Blue
    
    # Update root .env
    if ($rootEnvCreated -or (Test-Path ".env")) {
        $rootEnvContent = Get-Content ".env" -Raw
        
        if ($deepseekKey) {
            $rootEnvContent = $rootEnvContent -replace "DEEPSEEK_API_KEY=your-deepseek-api-key", "DEEPSEEK_API_KEY=$deepseekKey"
        }
        if ($idxKey) {
            $rootEnvContent = $rootEnvContent -replace "IDX_API_KEY=placeholder", "IDX_API_KEY=$idxKey"
        } else {
            $rootEnvContent = $rootEnvContent -replace "IDX_API_KEY=placeholder", "IDX_API_KEY=placeholder"
        }
        if ($yahooKey) {
            $rootEnvContent = $rootEnvContent -replace "YAHOO_FINANCE_API_KEY=placeholder", "YAHOO_FINANCE_API_KEY=$yahooKey"
        }
        if ($fmpKey) {
            $rootEnvContent = $rootEnvContent -replace "FMP_API_KEY=placeholder", "FMP_API_KEY=$fmpKey"
        }
        if ($newsKey) {
            $rootEnvContent = $rootEnvContent -replace "NEWS_API_KEY=placeholder", "NEWS_API_KEY=$newsKey"
        }
        
        # Generate JWT secrets jika belum ada
        $jwtSecret = Generate-RandomSecret
        $jwtRefreshSecret = Generate-RandomSecret
        $rootEnvContent = $rootEnvContent -replace "JWT_SECRET=97a4ae58198099461c3d89bca6b406e0f3aabe16eaad560d1ee152f81b4ee4e2", "JWT_SECRET=$jwtSecret"
        $rootEnvContent = $rootEnvContent -replace "JWT_REFRESH_SECRET=459ece188c1f91ba235648b801f4a051bd07183628dbcc55dd712d2ed8f6ef47", "JWT_REFRESH_SECRET=$jwtRefreshSecret"
        
        Set-Content ".env" $rootEnvContent
        Write-Host "✅ Root .env updated" -ForegroundColor Green
    }
    
    # Update backend .env
    if ($backendEnvCreated -or (Test-Path "backend\.env")) {
        $backendEnvContent = Get-Content "backend\.env" -Raw
        
        if ($deepseekKey) {
            $backendEnvContent = $backendEnvContent -replace "DEEPSEEK_API_KEY=your-deepseek-api-key", "DEEPSEEK_API_KEY=$deepseekKey"
        }
        if ($idxKey) {
            $backendEnvContent = $backendEnvContent -replace "IDX_API_KEY=placeholder", "IDX_API_KEY=$idxKey"
        }
        if ($yahooKey) {
            $backendEnvContent = $backendEnvContent -replace "YAHOO_FINANCE_API_KEY=placeholder", "YAHOO_FINANCE_API_KEY=$yahooKey"
        }
        if ($fmpKey) {
            $backendEnvContent = $backendEnvContent -replace "FMP_API_KEY=placeholder", "FMP_API_KEY=$fmpKey"
        }
        if ($newsKey) {
            $backendEnvContent = $backendEnvContent -replace "NEWS_API_KEY=placeholder", "NEWS_API_KEY=$newsKey"
        }
        
        # Generate JWT secrets untuk backend
        $jwtSecret = Generate-RandomSecret
        $jwtRefreshSecret = Generate-RandomSecret
        $backendEnvContent = $backendEnvContent -replace "JWT_SECRET=your-super-secret-jwt-key-change-this-in-production-min-32-chars", "JWT_SECRET=$jwtSecret"
        $backendEnvContent = $backendEnvContent -replace "JWT_REFRESH_SECRET=your-refresh-token-secret-change-this-in-production", "JWT_REFRESH_SECRET=$jwtRefreshSecret"
        
        Set-Content "backend\.env" $backendEnvContent
        Write-Host "✅ Backend .env updated" -ForegroundColor Green
    }
    
    Write-Host ""
    Write-Host "✅ Setup selesai!" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "ℹ️  File .env sudah dibuat. Silakan edit manual dengan API keys Anda." -ForegroundColor Yellow
    Write-Host "   Lihat API_KEYS_SETUP.md untuk panduan mendapatkan API keys." -ForegroundColor Yellow
}

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "Next Steps:" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "1. Edit file .env dan backend/.env dengan API keys Anda" -ForegroundColor White
Write-Host "2. Baca API_KEYS_SETUP.md untuk panduan lengkap" -ForegroundColor White
Write-Host "3. Setup database: docker-compose up -d" -ForegroundColor White
Write-Host "4. Run migrations: cd backend && npm run migrate" -ForegroundColor White
Write-Host "5. Start dev server: npm run dev" -ForegroundColor White
Write-Host ""
