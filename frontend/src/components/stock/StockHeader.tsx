import React from 'react';
import { StockPrice } from '@/types';
import { formatNumber, formatPercent } from '@/utils/formatters';
import { HeartIcon, BellIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';

interface StockHeaderProps {
  stock: StockPrice;
  onAddToWatchlist: () => void;
  isInWatchlist?: boolean;
}

const StockHeader: React.FC<StockHeaderProps> = ({ stock, onAddToWatchlist, isInWatchlist = false }) => {
  const isPositive = stock.change >= 0;
  const Heart = isInWatchlist ? HeartIconSolid : HeartIcon;

  return (
    <div className="card">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">{stock.code}</h1>
          <p className="text-lg text-gray-600 mt-1">{stock.name}</p>
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-gray-900">
            Rp {formatNumber(stock.price)}
          </p>
          <div className={`flex items-center space-x-2 mt-1 ${isPositive ? 'text-success-600' : 'text-danger-600'}`}>
            <span className="text-lg font-semibold">
              {isPositive ? '+' : ''}{formatNumber(stock.change)} ({isPositive ? '+' : ''}{formatPercent(stock.changePercent)})
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-gray-200">
        <div>
          <p className="text-sm text-gray-600">Open</p>
          <p className="text-lg font-semibold text-gray-900 mt-1">
            Rp {formatNumber(stock.open)}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600">High</p>
          <p className="text-lg font-semibold text-success-600 mt-1">
            Rp {formatNumber(stock.high)}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Low</p>
          <p className="text-lg font-semibold text-danger-600 mt-1">
            Rp {formatNumber(stock.low)}
          </p>
        </div>
        <div>
          <p className="text-sm text-gray-600">Volume</p>
          <p className="text-lg font-semibold text-gray-900 mt-1">
            {formatNumber(stock.volume)}
          </p>
        </div>
      </div>

      <div className="mt-6 flex items-center space-x-4">
        <button
          onClick={onAddToWatchlist}
          className={`flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition-colors ${
            isInWatchlist
              ? 'bg-danger-50 text-danger-600 hover:bg-danger-100'
              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
          }`}
        >
          <Heart className="h-5 w-5" />
          <span>{isInWatchlist ? 'Hapus dari Watchlist' : 'Tambah ke Watchlist'}</span>
        </button>
        <button className="flex items-center space-x-2 px-4 py-2 rounded-lg font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors">
          <BellIcon className="h-5 w-5" />
          <span>Set Alert</span>
        </button>
      </div>
    </div>
  );
};

export default StockHeader;