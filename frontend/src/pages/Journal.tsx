import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import toast from 'react-hot-toast';
import TradeEntry from '@/components/journal/TradeEntry';
import TradeList from '@/components/journal/TradeList';
import PerformanceAnalytics from '@/components/journal/PerformanceAnalytics';

export interface Trade {
  id: string;
  stock_code: string;
  trade_type: 'buy' | 'sell';
  entry_price: number;
  entry_date: string;
  quantity: number;
  exit_price?: number;
  exit_date?: string;
  stop_loss?: number;
  take_profit?: number;
  fee?: number;
  notes?: string;
  status: 'open' | 'closed' | 'cancelled';
  tags?: string[];
  strategy?: string;
}

const Journal: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [trades, setTrades] = useState<Trade[]>([]);
  const [performance, setPerformance] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [showEntryForm, setShowEntryForm] = useState(false);
  const [selectedTrade, setSelectedTrade] = useState<Trade | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      fetchTrades();
      fetchPerformance();
    }
  }, [isAuthenticated]);

  const fetchTrades = async () => {
    try {
      const response = await api.get<{ trades: Trade[] }>('/journal');
      setTrades(response.data.trades);
    } catch (error: any) {
      toast.error('Gagal memuat trading journal');
      console.error('Journal error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPerformance = async () => {
    try {
      const response = await api.get<{ performance: any }>('/journal/analytics/performance');
      setPerformance(response.data.performance);
    } catch (error: any) {
      console.error('Performance error:', error);
    }
  };

  const handleTradeCreated = () => {
    fetchTrades();
    fetchPerformance();
    setShowEntryForm(false);
    toast.success('Trade berhasil ditambahkan');
  };

  const handleTradeUpdated = () => {
    fetchTrades();
    fetchPerformance();
    setSelectedTrade(null);
    toast.success('Trade berhasil diperbarui');
  };

  const handleTradeDeleted = () => {
    fetchTrades();
    fetchPerformance();
    toast.success('Trade berhasil dihapus');
  };

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Trading Journal</h1>
          <p className="mt-2 text-sm text-gray-600">
            Silakan login untuk mengakses trading journal
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Trading Journal</h1>
          <p className="mt-2 text-sm text-gray-600">
            Catat dan analisis performa trading Anda
          </p>
        </div>
        <button
          onClick={() => {
            setSelectedTrade(null);
            setShowEntryForm(true);
          }}
          className="btn-primary"
        >
          + Tambah Trade
        </button>
      </div>

      {/* Performance Analytics */}
      {performance && (
        <PerformanceAnalytics performance={performance} />
      )}

      {/* Trade Entry Form */}
      {showEntryForm && (
        <TradeEntry
          trade={selectedTrade}
          onSave={selectedTrade ? handleTradeUpdated : handleTradeCreated}
          onCancel={() => {
            setShowEntryForm(false);
            setSelectedTrade(null);
          }}
        />
      )}

      {/* Trade List */}
      <TradeList
        trades={trades}
        onEdit={(trade) => {
          setSelectedTrade(trade);
          setShowEntryForm(true);
        }}
        onDelete={handleTradeDeleted}
        onUpdate={handleTradeUpdated}
      />
    </div>
  );
};

export default Journal;