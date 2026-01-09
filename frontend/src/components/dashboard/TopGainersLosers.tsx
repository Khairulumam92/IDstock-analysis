import React from 'react';
import { Link } from 'react-router-dom';
import { TopGainerLoser } from '@/types';
import { formatNumber } from '@/utils/formatters';
import { ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/outline';

interface TopGainersLosersProps {
  title: string;
  stocks: TopGainerLoser[];
  type: 'gainers' | 'losers';
}

const TopGainersLosers: React.FC<TopGainersLosersProps> = ({ title, stocks, type }) => {
  const isGainers = type === 'gainers';
  const ChangeIcon = isGainers ? ArrowUpIcon : ArrowDownIcon;
  const colorClass = isGainers ? 'text-success-600' : 'text-danger-600';

  return (
    <div className="card-hover">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">{title}</h2>
        <Link
          to="/screener"
          className="text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors"
        >
          Lihat Semua →
        </Link>
      </div>

      <div className="space-y-1">
        {stocks.length === 0 ? (
          <p className="text-sm text-gray-500 text-center py-6">Tidak ada data</p>
        ) : (
          stocks.map((stock) => (
            <Link
              key={stock.code}
              to={`/stock/${stock.code}`}
              className="flex items-center justify-between p-3 rounded-md hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-200"
            >
              <div className="flex-1">
                <div className="flex items-center space-x-3">
                  <div className={`w-8 h-8 rounded flex items-center justify-center font-semibold text-xs ${
                    isGainers 
                      ? 'bg-green-100 text-green-700' 
                      : 'bg-red-100 text-red-700'
                  }`}>
                    {stock.code.substring(0, 2)}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900">{stock.code}</p>
                    <p className="text-sm text-gray-600">{stock.name}</p>
                  </div>
                </div>
              </div>
              <div className="text-right">
                <p className="font-semibold text-gray-900">
                  Rp {formatNumber(stock.price)}
                </p>
                <div className={`flex items-center justify-end space-x-1 text-sm font-medium ${colorClass}`}>
                  <ChangeIcon className="h-4 w-4" />
                  <span>
                    {isGainers ? '+' : ''}{stock.change} ({isGainers ? '+' : ''}{stock.changePercent}%)
                  </span>
                </div>
              </div>
            </Link>
          ))
        )}
      </div>
    </div>
  );
};

export default TopGainersLosers;