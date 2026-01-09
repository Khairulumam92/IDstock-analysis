import React from 'react';
import { formatNumber, formatPercent } from '@/utils/formatters';
import {
  ChartBarIcon,
  ArrowTrendingUpIcon,
  ArrowTrendingDownIcon,
  CurrencyDollarIcon,
} from '@heroicons/react/24/outline';

interface PerformanceAnalyticsProps {
  performance: {
    total_trades: number;
    winning_trades: number;
    losing_trades: number;
    win_rate: number;
    total_profit: number;
    total_loss: number;
    net_profit: number;
    average_profit: number;
    average_loss: number;
    profit_factor: number;
    largest_win: number;
    largest_loss: number;
    average_holding_period: number;
  };
}

const PerformanceAnalytics: React.FC<PerformanceAnalyticsProps> = ({ performance }) => {
  const isProfitable = performance.net_profit >= 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {/* Net Profit */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600 mb-1">Net Profit</p>
            <p className={`text-2xl font-bold ${isProfitable ? 'text-success-600' : 'text-danger-600'}`}>
              {isProfitable ? '+' : ''}Rp {formatNumber(performance.net_profit)}
            </p>
          </div>
          <CurrencyDollarIcon className={`h-8 w-8 ${isProfitable ? 'text-success-600' : 'text-danger-600'}`} />
        </div>
      </div>

      {/* Win Rate */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600 mb-1">Win Rate</p>
            <p className="text-2xl font-bold text-gray-900">
              {performance.win_rate.toFixed(1)}%
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {performance.winning_trades}W / {performance.losing_trades}L
            </p>
          </div>
          <ChartBarIcon className="h-8 w-8 text-primary-600" />
        </div>
      </div>

      {/* Total Trades */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600 mb-1">Total Trades</p>
            <p className="text-2xl font-bold text-gray-900">
              {performance.total_trades}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              Avg: {performance.average_holding_period.toFixed(1)} hari
            </p>
          </div>
          <ArrowTrendingUpIcon className="h-8 w-8 text-primary-600" />
        </div>
      </div>

      {/* Profit Factor */}
      <div className="card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600 mb-1">Profit Factor</p>
            <p className={`text-2xl font-bold ${
              performance.profit_factor > 1.5 ? 'text-success-600' :
              performance.profit_factor > 1 ? 'text-warning-600' :
              'text-danger-600'
            }`}>
              {performance.profit_factor === Infinity ? '∞' : performance.profit_factor.toFixed(2)}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              {performance.profit_factor > 1 ? 'Profitable' : 'Loss'}
            </p>
          </div>
          {performance.profit_factor > 1 ? (
            <ArrowTrendingUpIcon className="h-8 w-8 text-success-600" />
          ) : (
            <ArrowTrendingDownIcon className="h-8 w-8 text-danger-600" />
          )}
        </div>
      </div>

      {/* Detailed Stats */}
      <div className="card md:col-span-2 lg:col-span-4">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Statistik Detail</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-sm text-gray-600">Total Profit</p>
            <p className="text-lg font-semibold text-success-600">
              Rp {formatNumber(performance.total_profit)}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total Loss</p>
            <p className="text-lg font-semibold text-danger-600">
              -Rp {formatNumber(performance.total_loss)}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Avg Profit</p>
            <p className="text-lg font-semibold text-gray-900">
              Rp {formatNumber(performance.average_profit)}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Avg Loss</p>
            <p className="text-lg font-semibold text-gray-900">
              -Rp {formatNumber(performance.average_loss)}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Largest Win</p>
            <p className="text-lg font-semibold text-success-600">
              Rp {formatNumber(performance.largest_win)}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Largest Loss</p>
            <p className="text-lg font-semibold text-danger-600">
              -Rp {formatNumber(Math.abs(performance.largest_loss))}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PerformanceAnalytics;