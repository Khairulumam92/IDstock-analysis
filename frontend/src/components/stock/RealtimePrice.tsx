import React from 'react';
import { useRealtimePrice } from '@/hooks/useRealtimePrice';
import { formatNumber, formatPercent } from '@/utils/formatters';
import { ArrowTrendingUpIcon, ArrowTrendingDownIcon } from '@heroicons/react/24/outline';
import { WifiIcon } from '@heroicons/react/24/outline';

interface RealtimePriceProps {
  stockCode: string;
  initialPrice?: number;
}

const RealtimePrice: React.FC<RealtimePriceProps> = ({ stockCode, initialPrice }) => {
  const { price, connected } = useRealtimePrice(stockCode);
  const currentPrice = price?.price || initialPrice || 0;
  const change = price?.change || 0;
  const changePercent = price?.changePercent || 0;
  const isPositive = change >= 0;
  const ChangeIcon = isPositive ? ArrowTrendingUpIcon : ArrowTrendingDownIcon;

  return (
    <div className="flex items-center space-x-3">
      <div className={`flex items-center space-x-2 ${isPositive ? 'text-success-600' : 'text-danger-600'}`}>
        <ChangeIcon className="h-5 w-5" />
        <div>
          <p className="text-lg font-semibold">
            Rp {formatNumber(currentPrice)}
          </p>
          <p className="text-sm">
            {isPositive ? '+' : ''}{formatNumber(change)} ({isPositive ? '+' : ''}{formatPercent(changePercent)})
          </p>
        </div>
      </div>
      <div className={`flex items-center space-x-1 ${connected ? 'text-success-600' : 'text-gray-400'}`}>
        <WifiIcon className={`h-4 w-4 ${connected ? 'animate-pulse' : ''}`} />
        <span className="text-xs">{connected ? 'Live' : 'Offline'}</span>
      </div>
    </div>
  );
};

export default RealtimePrice;