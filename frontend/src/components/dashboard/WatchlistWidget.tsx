import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import { WatchlistItem } from '@/types';
import { formatNumber } from '@/utils/formatters';
import { HeartIcon } from '@heroicons/react/24/outline';

const WatchlistWidget: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<WatchlistItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isAuthenticated) {
      fetchWatchlist();
    }
  }, [isAuthenticated]);

  const fetchWatchlist = async () => {
    try {
      const response = await api.get('/watchlist');
      const watchlists = response.data.watchlists;
      
      if (watchlists.length === 0) {
        setLoading(false);
        return;
      }

      const defaultWatchlist = watchlists.find((w: any) => w.is_default) || watchlists[0];
      const itemsRes = await api.get(`/watchlist/${defaultWatchlist.id}`);
      setItems(itemsRes.data.items || []);
    } catch (error) {
      console.error('Watchlist error:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!isAuthenticated) return null;

  if (loading) {
    return (
      <div className="card">
        <div className="animate-pulse space-y-3">
          <div className="h-4 bg-gray-200 rounded w-1/2"></div>
          <div className="space-y-2">
            <div className="h-10 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card-hover">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-base font-semibold text-gray-900 flex items-center space-x-2">
          <div className="p-1.5 rounded bg-gray-900">
            <HeartIcon className="h-4 w-4 text-white" />
          </div>
          <span>Watchlist</span>
        </h2>
        <Link
          to="/watchlist"
          className="text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors"
        >
          Lihat Semua →
        </Link>
      </div>

      <div className="space-y-1">
        {items.length === 0 ? (
          <div className="text-center py-6">
            <p className="text-sm text-gray-500 mb-3">Watchlist kosong</p>
            <Link
              to="/watchlist"
              className="text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors"
            >
              Tambah saham →
            </Link>
          </div>
        ) : (
          items.slice(0, 5).map((item) => (
            <Link
              key={item.id}
              to={`/stock/${item.stock_code}`}
              className="flex items-center justify-between p-3 rounded-md hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-200"
            >
              <div className="flex items-center space-x-2">
                <div className="w-7 h-7 rounded bg-gray-100 text-gray-700 flex items-center justify-center font-semibold text-xs">
                  {item.stock_code.substring(0, 2)}
                </div>
                <span className="font-semibold text-gray-900">{item.stock_code}</span>
              </div>
              {item.target_price && (
                <span className="text-xs text-gray-600">
                  Rp {formatNumber(item.target_price)}
                </span>
              )}
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

export default WatchlistWidget;