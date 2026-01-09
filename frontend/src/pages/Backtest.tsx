import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import toast from 'react-hot-toast';
import StrategyBuilder from '@/components/backtest/StrategyBuilder';
import BacktestResults from '@/components/backtest/BacktestResults';

const Backtest: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [results, setResults] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [strategies, setStrategies] = useState<any[]>([]);

  React.useEffect(() => {
    if (isAuthenticated) {
      fetchStrategies();
    }
  }, [isAuthenticated]);

  const fetchStrategies = async () => {
    try {
      const response = await api.get('/backtest/strategies');
      setStrategies(response.data.strategies);
    } catch (error: any) {
      console.error('Strategies error:', error);
    }
  };

  const handleRunBacktest = async (backtestConfig: any) => {
    try {
      setLoading(true);
      const response = await api.post('/backtest', backtestConfig);
      setResults(response.data.result);
      toast.success('Backtest selesai!');
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Gagal menjalankan backtest');
      console.error('Backtest error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Backtesting</h1>
          <p className="mt-2 text-sm text-gray-600">
            Silakan login untuk mengakses backtesting
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Backtesting</h1>
        <p className="mt-2 text-sm text-gray-600">
          Uji strategi trading dengan data historis
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-1">
          <StrategyBuilder
            strategies={strategies}
            onRun={handleRunBacktest}
            loading={loading}
          />
        </div>
        <div className="lg:col-span-2">
          {results ? (
            <BacktestResults results={results} />
          ) : (
            <div className="card">
              <p className="text-gray-600 text-center py-12">
                Pilih strategi dan konfigurasi, lalu klik "Run Backtest" untuk melihat hasil
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Backtest;