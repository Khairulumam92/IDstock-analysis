import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import { MarketSummary, TopGainerLoser, StockPrice } from '@/types';
import MarketSummaryCard from '@/components/dashboard/MarketSummary';
import TopGainersLosers from '@/components/dashboard/TopGainersLosers';
import PortfolioSummary from '@/components/dashboard/PortfolioSummary';
import WatchlistWidget from '@/components/dashboard/WatchlistWidget';
import toast from 'react-hot-toast';

const Dashboard: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [marketSummary, setMarketSummary] = useState<MarketSummary | null>(null);
  const [topGainers, setTopGainers] = useState<TopGainerLoser[]>([]);
  const [topLosers, setTopLosers] = useState<TopGainerLoser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // TODO: Replace with actual API endpoints when backend is ready
      // For now, using placeholder data
      
      // Simulate API calls
      await Promise.all([
        fetchMarketSummary(),
        fetchTopGainers(),
        fetchTopLosers(),
      ]);
    } catch (error: any) {
      toast.error('Gagal memuat data dashboard');
      console.error('Dashboard error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMarketSummary = async () => {
    try {
      const response = await api.get<{ summary: MarketSummary }>('/stocks/market/summary');
      setMarketSummary(response.data.summary);
    } catch (error) {
      console.error('Market summary error:', error);
      setMarketSummary(null);
    }
  };

  const fetchTopGainers = async () => {
    try {
      const response = await api.get<{ gainers: TopGainerLoser[] }>('/stocks/market/top-gainers');
      setTopGainers(response.data.gainers);
    } catch (error) {
      console.error('Top gainers error:', error);
      setTopGainers([]);
    }
  };

  const fetchTopLosers = async () => {
    try {
      const response = await api.get<{ losers: TopGainerLoser[] }>('/stocks/market/top-losers');
      setTopLosers(response.data.losers);
    } catch (error) {
      console.error('Top losers error:', error);
      setTopLosers([]);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-gray-300 border-t-gray-900"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-1 text-sm text-gray-600">
          Ringkasan pasar saham Indonesia hari ini
        </p>
      </div>

      {/* Market Summary */}
      {marketSummary && (
        <MarketSummaryCard summary={marketSummary} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Top Gainers */}
          <TopGainersLosers
            title="Top Gainers"
            stocks={topGainers}
            type="gainers"
          />

          {/* Top Losers */}
          <TopGainersLosers
            title="Top Losers"
            stocks={topLosers}
            type="losers"
          />
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Portfolio Summary */}
          {isAuthenticated && (
            <PortfolioSummary />
          )}

          {/* Watchlist Widget */}
          {isAuthenticated && (
            <WatchlistWidget />
          )}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;