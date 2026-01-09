import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import { StockPrice, StockFundamental, AIAnalysis } from '@/types';
import StockHeader from '@/components/stock/StockHeader';
import PriceChart from '@/components/stock/PriceChart';
import AdvancedPriceChart from '@/components/stock/AdvancedPriceChart';
import BasicInfo from '@/components/stock/BasicInfo';
import AIAnalysisCard from '@/components/stock/AIAnalysis';
import toast from 'react-hot-toast';

const StockDetail: React.FC = () => {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [stockPrice, setStockPrice] = useState<StockPrice | null>(null);
  const [fundamental, setFundamental] = useState<StockFundamental | null>(null);
  const [analysis, setAnalysis] = useState<AIAnalysis | null>(null);
  const [loading, setLoading] = useState(true);
  const [analysisLoading, setAnalysisLoading] = useState(false);

  useEffect(() => {
    if (code) {
      fetchStockData(code.toUpperCase());
    }
  }, [code]);

  const fetchStockData = async (stockCode: string) => {
    try {
      setLoading(true);
      
      // TODO: Replace with actual API endpoints
      // const [priceRes, fundamentalRes] = await Promise.all([
      //   api.get(`/stocks/${stockCode}`),
      //   api.get(`/stocks/${stockCode}/fundamental`),
      // ]);
      // setStockPrice(priceRes.data);
      // setFundamental(fundamentalRes.data);
      
      // Placeholder
      setStockPrice({
        code: stockCode,
        name: `Stock ${stockCode}`,
        price: 1000,
        change: 10,
        changePercent: 1,
        volume: 1000000,
        value: 1000000000,
        high: 1050,
        low: 950,
        open: 990,
        prevClose: 990,
        timestamp: new Date().toISOString(),
      });

      setFundamental({
        code: stockCode,
        name: `Stock ${stockCode}`,
        sector: 'Financial Services',
        marketCap: 50000000000,
        peRatio: 15.5,
        pbRatio: 2.3,
        roe: 12.5,
        roa: 8.2,
        debtToEquity: 0.3,
        dividendYield: 3.5,
        eps: 100,
        bookValue: 500,
        updatedAt: new Date().toISOString(),
      });

      // Fetch latest analysis
      await fetchAnalysis(stockCode);
    } catch (error: any) {
      toast.error('Gagal memuat data saham');
      console.error('Stock detail error:', error);
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnalysis = async (stockCode: string, forceRefresh = false) => {
    try {
      setAnalysisLoading(true);
      
      if (forceRefresh) {
        // Create new analysis
        toast.success('Membuat analisis baru...');
        const response = await api.post(`/analysis/${stockCode}`, { 
          type: 'combined',
          refresh: true 
        });
        setAnalysis(response.data.analysis);
      } else {
        // Get existing analysis
        const response = await api.get(`/analysis/${stockCode}`, {
          params: { type: 'combined' }
        });
        setAnalysis(response.data.analysis);
      }
    } catch (error: any) {
      console.error('Analysis error:', error);
      // Don't show error toast if analysis is just not available yet
      if (error.response?.status !== 404) {
        toast.error('Gagal memuat analisis AI');
      }
    } finally {
      setAnalysisLoading(false);
    }
  };

  const handleAddToWatchlist = async () => {
    if (!isAuthenticated) {
      toast.error('Silakan login terlebih dahulu');
      navigate('/login');
      return;
    }

    if (!code) return;

    try {
      // Get default watchlist first
      const watchlistsRes = await api.get('/watchlist');
      const watchlists = watchlistsRes.data.watchlists;
      const defaultWatchlist = watchlists.find((w: any) => w.is_default) || watchlists[0];
      
      if (!defaultWatchlist) {
        toast.error('Silakan buat watchlist terlebih dahulu');
        navigate('/watchlist');
        return;
      }

      await api.post(`/watchlist/${defaultWatchlist.id}/items`, { 
        stock_code: code.toUpperCase() 
      });
      toast.success('Ditambahkan ke watchlist');
    } catch (error: any) {
      if (error.response?.status === 409) {
        toast.error('Saham sudah ada di watchlist');
      } else {
        toast.error('Gagal menambahkan ke watchlist');
        console.error('Watchlist error:', error);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  if (!stockPrice) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Data saham tidak ditemukan</p>
        <button
          onClick={() => navigate('/')}
          className="mt-4 text-primary-600 hover:text-primary-700"
        >
          Kembali ke Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <StockHeader
        stock={stockPrice}
        onAddToWatchlist={handleAddToWatchlist}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Price Chart */}
          <PriceChart stockCode={stockPrice.code} />
          
          {/* Advanced Price Chart with Indicators */}
          <AdvancedPriceChart stockCode={stockPrice.code} showIndicators={true} />

          {/* AI Analysis */}
          <AIAnalysisCard
            analysis={analysis}
            loading={analysisLoading}
            onRefresh={() => fetchAnalysis(stockPrice.code, true)}
          />
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Basic Info */}
          {fundamental && <BasicInfo fundamental={fundamental} />}
        </div>
      </div>
    </div>
  );
};

export default StockDetail;