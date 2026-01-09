import React from 'react';
import { MarketSummary as MarketSummaryType } from '@/types';
import { ArrowTrendingUpIcon, ArrowTrendingDownIcon } from '@heroicons/react/24/outline';
import { formatNumber } from '@/utils/formatters';

interface MarketSummaryProps {
  summary: MarketSummaryType;
}

const MarketSummary: React.FC<MarketSummaryProps> = ({ summary }) => {
  const isPositive = summary.change >= 0;
  const ChangeIcon = isPositive ? ArrowTrendingUpIcon : ArrowTrendingDownIcon;

  return (
    <div className="card-hover">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-sm font-medium text-gray-500 uppercase tracking-wide mb-1">{summary.indexName}</h2>
          <p className="text-3xl font-bold text-gray-900">
            {formatNumber(summary.value)}
          </p>
        </div>
        <div className={`flex items-center space-x-2 px-4 py-2.5 rounded-lg ${
          isPositive 
            ? 'bg-green-50 text-green-700' 
            : 'bg-red-50 text-red-700'
        }`}>
          <ChangeIcon className={`h-5 w-5 ${isPositive ? 'text-green-600' : 'text-red-600'}`} />
          <div className="text-right">
            <p className="text-base font-semibold">
              {isPositive ? '+' : ''}{summary.change} ({isPositive ? '+' : ''}{summary.changePercent}%)
            </p>
            <p className="text-xs text-gray-500">Hari ini</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 pt-6 border-t border-gray-200">
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Volume</p>
          <p className="text-lg font-semibold text-gray-900">
            {formatNumber(summary.volume)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">Nilai Transaksi</p>
          <p className="text-lg font-semibold text-gray-900">
            Rp {formatNumber(summary.valueTraded)}
          </p>
        </div>
      </div>
    </div>
  );
};

export default MarketSummary;