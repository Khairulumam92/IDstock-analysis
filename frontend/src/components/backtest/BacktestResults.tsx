import React from 'react';
import { formatNumber, formatPercent } from '@/utils/formatters';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface BacktestResultsProps {
  results: {
    totalTrades: number;
    winningTrades: number;
    losingTrades: number;
    winRate: number;
    totalProfit: number;
    totalLoss: number;
    netProfit: number;
    profitFactor: number;
    maxDrawdown: number;
    sharpeRatio: number;
    trades: any[];
    equityCurve: { date: string; equity: number }[];
  };
}

const BacktestResults: React.FC<BacktestResultsProps> = ({ results }) => {
  const isProfitable = results.netProfit >= 0;

  // Format equity curve for chart
  const chartData = results.equityCurve.map((point) => ({
    date: new Date(point.date).toLocaleDateString('id-ID', { month: 'short', day: 'numeric' }),
    equity: point.equity,
  }));

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="card">
          <p className="text-sm text-gray-600 mb-1">Net Profit</p>
          <p className={`text-2xl font-bold ${isProfitable ? 'text-success-600' : 'text-danger-600'}`}>
            {isProfitable ? '+' : ''}Rp {formatNumber(results.netProfit)}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {formatPercent((results.netProfit / 10000000) * 100)} ROI
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-gray-600 mb-1">Win Rate</p>
          <p className="text-2xl font-bold text-gray-900">
            {results.winRate.toFixed(1)}%
          </p>
          <p className="text-xs text-gray-500 mt-1">
            {results.winningTrades}W / {results.losingTrades}L
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-gray-600 mb-1">Profit Factor</p>
          <p className={`text-2xl font-bold ${
            results.profitFactor > 1.5 ? 'text-success-600' :
            results.profitFactor > 1 ? 'text-warning-600' :
            'text-danger-600'
          }`}>
            {results.profitFactor === Infinity ? '∞' : results.profitFactor.toFixed(2)}
          </p>
        </div>

        <div className="card">
          <p className="text-sm text-gray-600 mb-1">Max Drawdown</p>
          <p className="text-2xl font-bold text-danger-600">
            {formatPercent(results.maxDrawdown)}
          </p>
        </div>
      </div>

      {/* Equity Curve Chart */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Equity Curve</h3>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip
              formatter={(value: any) => `Rp ${formatNumber(value)}`}
            />
            <Legend />
            <Line
              type="monotone"
              dataKey="equity"
              stroke="#3b82f6"
              strokeWidth={2}
              name="Equity"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Detailed Stats */}
      <div className="card">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Statistik Detail</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <p className="text-sm text-gray-600">Total Trades</p>
            <p className="text-lg font-semibold text-gray-900">{results.totalTrades}</p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total Profit</p>
            <p className="text-lg font-semibold text-success-600">
              Rp {formatNumber(results.totalProfit)}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Total Loss</p>
            <p className="text-lg font-semibold text-danger-600">
              -Rp {formatNumber(results.totalLoss)}
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-600">Sharpe Ratio</p>
            <p className="text-lg font-semibold text-gray-900">
              {results.sharpeRatio.toFixed(2)}
            </p>
          </div>
        </div>
      </div>

      {/* Trades List */}
      {results.trades.length > 0 && (
        <div className="card">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Trades ({results.trades.length})</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-2 px-3">Entry</th>
                  <th className="text-left py-2 px-3">Exit</th>
                  <th className="text-right py-2 px-3">Entry Price</th>
                  <th className="text-right py-2 px-3">Exit Price</th>
                  <th className="text-right py-2 px-3">P/L</th>
                  <th className="text-right py-2 px-3">Days</th>
                </tr>
              </thead>
              <tbody>
                {results.trades.slice(0, 20).map((trade, index) => (
                  <tr key={index} className="border-b border-gray-100">
                    <td className="py-2 px-3 text-xs">
                      {new Date(trade.entryDate).toLocaleDateString('id-ID')}
                    </td>
                    <td className="py-2 px-3 text-xs">
                      {new Date(trade.exitDate).toLocaleDateString('id-ID')}
                    </td>
                    <td className="py-2 px-3 text-right">
                      Rp {formatNumber(trade.entryPrice)}
                    </td>
                    <td className="py-2 px-3 text-right">
                      Rp {formatNumber(trade.exitPrice)}
                    </td>
                    <td className={`py-2 px-3 text-right font-semibold ${
                      trade.profit >= 0 ? 'text-success-600' : 'text-danger-600'
                    }`}>
                      {trade.profit >= 0 ? '+' : ''}Rp {formatNumber(trade.profit)}
                    </td>
                    <td className="py-2 px-3 text-right text-gray-600">
                      {trade.holdingPeriod}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {results.trades.length > 20 && (
              <p className="text-sm text-gray-500 mt-4 text-center">
                Menampilkan 20 dari {results.trades.length} trades
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BacktestResults;