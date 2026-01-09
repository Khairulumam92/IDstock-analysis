# IDStock Analysis - Platform Analisis Saham Indonesia

Platform analisis saham Indonesia yang komprehensif dengan integrasi AI (DeepSeek) untuk analisis prediktif dan rekomendasi saham.

## 🚀 Fitur Utama

### Core Features
- **Dashboard Real-time**: Ringkasan pasar IHSG, top gainer/loser, portfolio tracking
- **AI Analysis**: Analisis teknikal dan fundamental dengan DeepSeek API
- **Stock Screener**: Screening lanjutan dengan berbagai kriteria
- **Backtesting Engine**: Uji strategi trading dengan data historis
- **Trading Journal**: Catatan dan analisis performa trading
- **Community Forum**: Diskusi dan sharing watchlist

### Premium Features (Phase 3)
- **Email Notifications**: Price alerts, analysis ready, dividend notifications
- **Advanced Charting**: Technical indicators (RSI, MA, Bollinger Bands)
- **Portfolio Performance**: Charts dan analytics
- **Export Data**: CSV, PDF, XLSX export
- **Premium Tiers**: Basic, Premium, Enterprise dengan feature limits
- **Rate Limiting**: Tier-based API rate limits

### Extended Features (Phase 4)
- **Social Features**: Follow users, share analysis
- **News Aggregation**: Stock news dengan filtering
- **Dividend Tracking**: Track dan manage dividends
- **Tax Reports**: Generate annual tax reports dengan PDF export

## 🛠️ Tech Stack

- **Frontend**: React 18 + TypeScript + Vite + Tailwind CSS
- **Backend**: Node.js + Express + TypeScript
- **Database**: PostgreSQL + Redis
- **AI Integration**: DeepSeek API
- **Charts**: TradingView Lightweight Charts / Chart.js

## 📋 Prerequisites

- Node.js >= 18.0.0
- npm >= 9.0.0
- Docker & Docker Compose (untuk PostgreSQL dan Redis)
- PostgreSQL 14+ (atau gunakan Docker)
- Redis 7+ (atau gunakan Docker)

## 🔧 Setup Development Environment

### 1. Clone Repository

```bash
git clone <repository-url>
cd IDstock-analysis
```

### 2. Install Dependencies

```bash
npm install
```

Ini akan menginstall dependencies untuk semua workspaces (frontend dan backend).

### 3. Setup Environment Variables

**Cara Otomatis (Recommended):**
```bash
# Windows PowerShell
.\setup-env.ps1

# Script akan membantu membuat .env files dan mengisi API keys
```

**Cara Manual:**
```bash
# Copy environment template
cp .env.example .env
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
```

Edit `.env` files dan isi dengan konfigurasi yang sesuai:

- Database connection string
- Redis URL
- JWT secret (akan di-generate otomatis oleh script)
- **DeepSeek API key** (WAJIB - lihat [API_KEYS_SETUP.md](./API_KEYS_SETUP.md))
- API keys untuk stock data providers (opsional)

📖 **Panduan lengkap mendapatkan API keys:** Lihat [API_KEYS_SETUP.md](./API_KEYS_SETUP.md)

### 4. Setup Database dengan Docker

```bash
# Start PostgreSQL dan Redis
docker-compose up -d

# Run database migrations
cd backend
npm run migrate
```

### 5. Start Development Servers

```bash
# Start both frontend dan backend
npm run dev

# Atau start secara terpisah:
npm run dev:frontend  # Frontend di http://localhost:5173
npm run dev:backend   # Backend API di http://localhost:3000
```

## 📁 Project Structure

```
IDstock-analysis/
├── frontend/          # React frontend application
├── backend/           # Node.js/Express backend API
├── docker/            # Docker configuration files
├── .env.example       # Environment variables template
└── package.json       # Root workspace configuration
```

## 🧪 Testing

```bash
# Run all tests
npm test

# Run integration tests
npm run test:integration

# Run E2E tests
npm run test:e2e
```

## 🏗️ Build untuk Production

```bash
# Build semua
npm run build

# Build frontend saja
npm run build:frontend

# Build backend saja
npm run build:backend
```

## 🐳 Docker Deployment

```bash
# Build dan run dengan Docker Compose
docker-compose -f docker/docker-compose.yml up -d
```

## 📚 API Documentation

API documentation tersedia di `/docs/API.md` atau di `/api/docs` saat server berjalan.

## 🔒 Security

- JWT authentication untuk protected routes
- Rate limiting untuk API protection
- Input validation dan sanitization
- CORS configuration
- Environment variables untuk sensitive data

## ⚠️ Disclaimer

Platform ini hanya untuk tujuan edukasi dan analisis. Bukan rekomendasi finansial resmi. Selalu lakukan riset sendiri sebelum membuat keputusan investasi.

## 📄 License

MIT License

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines first.

## 📧 Support

Untuk pertanyaan atau support, silakan buat issue di repository ini.