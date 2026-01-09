import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { StockPrice } from '@/types';
import { formatNumber, formatPercent } from '@/utils/formatters';
import { ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/outline';

interface ScreenerResultsProps {
  results: StockPrice[];
  loading: boolean;
}

const ScreenerResults: React.FC<ScreenerResultsProps> = ({ results, loading }) => {
  const [sortField, setSortField] = useState<string>('code');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const sortedResults = [...results].sort((a, b) => {
    let aValue: any = a[sortField as keyof StockPrice];
    let bValue: any = b[sortField as keyof StockPrice];

    if (typeof aValue === 'string') {
      aValue = aValue.toUpperCase();
      bValue = bValue.toUpperCase();
    }

    if (sortDirection === 'asc') {
      return aValue > bValue ? 1 : -1;
    } else {
      return aValue < bValue ? 1 : -1;
    }
  });

  if (loading) {
    return (
      <div className="card">
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Hasil ({results.length} saham)
        </h2>
      </div>

      {results.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-600">Tidak ada hasil yang ditemukan</p>
          <p className="text-sm text-gray-500 mt-2">
            Coba ubah filter Anda untuk mendapatkan hasil
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th
                  className="text-left py-3 px-4 text-sm font-semibold text-gray-700 cursor-pointer hover:text-primary-600"
                  onClick={() => handleSort('code')}
                >
                  Kode {sortField === 'code' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
                <th
                  className="text-left py-3 px-4 text-sm font-semibold text-gray-700 cursor-pointer hover:text-primary-600"
                  onClick={() => handleSort('name')}
                >
                  Nama {sortField === 'name' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
                <th
                  className="text-right py-3 px-4 text-sm font-semibold text-gray-700 cursor-pointer hover:text-primary-600"
                  onClick={() => handleSort('price')}
                >
                  Harga {sortField === 'price' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
                <th
                  className="text-right py-3 px-4 text-sm font-semibold text-gray-700 cursor-pointer hover:text-primary-600"
                  onClick={() => handleSort('changePercent')}
                >
                  Perubahan {sortField === 'changePercent' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
                <th
                  className="text-right py-3 px-4 text-sm font-semibold text-gray-700 cursor-pointer hover:text-primary-600"
                  onClick={() => handleSort('volume')}
                >
                  Volume {sortField === 'volume' && (sortDirection === 'asc' ? '↑' : '↓')}
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedResults.map((stock) => {
                const isPositive = stock.change >= 0;
                const ChangeIcon = isPositive ? ArrowUpIcon : ArrowDownIcon;
                return (
                  <tr
                    key={stock.code}
                    className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    <td className="py-3 px-4">
                      <Link
                        to={`/stock/${stock.code}`}
                        className="font-semibold text-primary-600 hover:text-primary-700"
                      >
                        {stock.code}
                      </Link>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-700">{stock.name}</td>
                    <td className="py-3 px-4 text-right font-semibold text-gray-900">
                      Rp {formatNumber(stock.price)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className={`flex items-center justify-end space-x-1 ${isPositive ? 'text-success-600' : 'text-danger-600'}`}>
                        <ChangeIcon className="h-4 w-4" />
                        <span className="font-semibold">
                          {isPositive ? '+' : ''}{formatPercent(stock.changePercent)}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right text-sm text-gray-700">
                      {formatNumber(stock.volume)}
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

export default ScreenerResults;