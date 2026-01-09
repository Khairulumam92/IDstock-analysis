import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Trade } from '@/pages/Journal';
import { formatNumber, formatDate } from '@/utils/formatters';
import { PencilIcon, TrashIcon } from '@heroicons/react/24/outline';
import api from '@/services/api';
import toast from 'react-hot-toast';

interface TradeListProps {
  trades: Trade[];
  onEdit: (trade: Trade) => void;
  onDelete: () => void;
  onUpdate: () => void;
}

const TradeList: React.FC<TradeListProps> = ({ trades, onEdit, onDelete, onUpdate }) => {
  const [filter, setFilter] = useState<'all' | 'open' | 'closed'>('all');

  const filteredTrades = trades.filter(trade => {
    if (filter === 'all') return true;
    return trade.status === filter;
  });

  const handleCloseTrade = async (trade: Trade) => {
    if (!trade.exit_price) {
      toast.error('Harap isi exit price terlebih dahulu');
      return;
    }

    try {
      await api.patch(`/journal/${trade.id}`, {
        status: 'closed',
        exit_date: new Date().toISOString(),
      });
      toast.success('Trade ditutup');
      onUpdate();
    } catch (error: any) {
      toast.error('Gagal menutup trade');
      console.error('Close trade error:', error);
    }
  };

  const handleDelete = async (tradeId: string) => {
    if (!confirm('Apakah Anda yakin ingin menghapus trade ini?')) {
      return;
    }

    try {
      await api.delete(`/journal/${tradeId}`);
      toast.success('Trade dihapus');
      onDelete();
    } catch (error: any) {
      toast.error('Gagal menghapus trade');
      console.error('Delete trade error:', error);
    }
  };

  const calculatePL = (trade: Trade) => {
    if (!trade.exit_price) return null;
    
    const pl = (trade.exit_price - trade.entry_price) * trade.quantity - (trade.fee || 0);
    const plPercent = ((trade.exit_price - trade.entry_price) / trade.entry_price) * 100;
    
    return { pl, plPercent };
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">Daftar Trades</h2>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1 text-sm rounded-lg ${
              filter === 'all' ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-700'
            }`}
          >
            Semua
          </button>
          <button
            onClick={() => setFilter('open')}
            className={`px-3 py-1 text-sm rounded-lg ${
              filter === 'open' ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-700'
            }`}
          >
            Open
          </button>
          <button
            onClick={() => setFilter('closed')}
            className={`px-3 py-1 text-sm rounded-lg ${
              filter === 'closed' ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-700'
            }`}
          >
            Closed
          </button>
        </div>
      </div>

      {filteredTrades.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-600">Belum ada trade yang dicatat</p>
          <p className="text-sm text-gray-500 mt-2">
            Mulai catat trading Anda untuk melacak performa
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Stock</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Type</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Entry</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Exit</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Qty</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">P/L</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredTrades.map((trade) => {
                const pl = calculatePL(trade);
                return (
                  <tr key={trade.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4">
                      <Link
                        to={`/stock/${trade.stock_code}`}
                        className="font-semibold text-primary-600 hover:text-primary-700"
                      >
                        {trade.stock_code}
                      </Link>
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        trade.trade_type === 'buy'
                          ? 'bg-success-100 text-success-700'
                          : 'bg-danger-100 text-danger-700'
                      }`}>
                        {trade.trade_type.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div>
                        <p className="font-semibold">Rp {formatNumber(trade.entry_price)}</p>
                        <p className="text-xs text-gray-500">{formatDate(trade.entry_date)}</p>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right">
                      {trade.exit_price ? (
                        <div>
                          <p className="font-semibold">Rp {formatNumber(trade.exit_price)}</p>
                          {trade.exit_date && (
                            <p className="text-xs text-gray-500">{formatDate(trade.exit_date)}</p>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">{formatNumber(trade.quantity)}</td>
                    <td className="py-3 px-4 text-right">
                      {pl ? (
                        <div className={pl.pl >= 0 ? 'text-success-600' : 'text-danger-600'}>
                          <p className="font-semibold">
                            {pl.pl >= 0 ? '+' : ''}Rp {formatNumber(pl.pl)}
                          </p>
                          <p className="text-xs">
                            ({pl.plPercent >= 0 ? '+' : ''}{pl.plPercent.toFixed(2)}%)
                          </p>
                        </div>
                      ) : (
                        <span className="text-gray-400 text-sm">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        trade.status === 'open'
                          ? 'bg-warning-100 text-warning-700'
                          : trade.status === 'closed'
                          ? 'bg-success-100 text-success-700'
                          : 'bg-gray-100 text-gray-700'
                      }`}>
                        {trade.status.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center justify-end space-x-2">
                        <button
                          onClick={() => onEdit(trade)}
                          className="p-1 text-gray-600 hover:text-primary-600"
                          title="Edit"
                        >
                          <PencilIcon className="h-4 w-4" />
                        </button>
                        {trade.status === 'open' && (
                          <button
                            onClick={() => handleCloseTrade(trade)}
                            className="px-2 py-1 text-xs bg-success-100 text-success-700 rounded hover:bg-success-200"
                          >
                            Close
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(trade.id)}
                          className="p-1 text-gray-600 hover:text-danger-600"
                          title="Delete"
                        >
                          <TrashIcon className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default TradeList;