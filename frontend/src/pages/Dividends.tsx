import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import toast from 'react-hot-toast';
import { formatNumber, formatDate } from '@/utils/formatters';
import { CurrencyDollarIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '@/components/common/LoadingSpinner';

interface Dividend {
  id: string;
  stock_code: string;
  dividend_per_share: number;
  ex_dividend_date: string;
  payment_date?: string;
  record_date?: string;
  dividend_type: 'cash' | 'stock' | 'property';
  currency: string;
}

interface UserDividendTracking {
  id: string;
  dividend_id: string;
  quantity: number;
  total_dividend: number;
  received: boolean;
  received_at?: string;
  stock_code: string;
  dividend_per_share: number;
  ex_dividend_date: string;
  payment_date?: string;
}

const Dividends: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [dividends, setDividends] = useState<Dividend[]>([]);
  const [myDividends, setMyDividends] = useState<UserDividendTracking[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'all' | 'my'>('all');

  useEffect(() => {
    fetchDividends();
    if (isAuthenticated) {
      fetchMyDividends();
    }
  }, [isAuthenticated]);

  const fetchDividends = async () => {
    try {
      setLoading(true);
      const response = await api.get<{ dividends: Dividend[] }>('/dividends');
      setDividends(response.data.dividends);
    } catch (error: any) {
      toast.error('Gagal memuat data dividen');
      console.error('Dividends error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyDividends = async () => {
    try {
      const response = await api.get<{ dividends: UserDividendTracking[] }>('/dividends/my-dividends');
      setMyDividends(response.data.dividends);
    } catch (error: any) {
      console.error('My dividends error:', error);
    }
  };

  const handleMarkReceived = async (trackingId: string) => {
    try {
      await api.patch(`/dividends/track/${trackingId}/received`);
      toast.success('Dividen ditandai sebagai diterima');
      fetchMyDividends();
    } catch (error: any) {
      toast.error('Gagal memperbarui status dividen');
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Memuat data dividen..." />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Dividen</h1>
        <p className="mt-2 text-sm text-gray-600">
          Tracking dividen saham Indonesia
        </p>
      </div>

      {isAuthenticated && (
        <div className="flex space-x-2 border-b border-gray-200">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'all'
                ? 'border-b-2 border-primary-600 text-primary-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Semua Dividen
          </button>
          <button
            onClick={() => setActiveTab('my')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'my'
                ? 'border-b-2 border-primary-600 text-primary-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Dividen Saya
          </button>
        </div>
      )}

      {activeTab === 'all' ? (
        <div className="card">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Stock</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Dividend/Share</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Ex-Dividend Date</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Payment Date</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Type</th>
                </tr>
              </thead>
              <tbody>
                {dividends.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-12">
                      <CurrencyDollarIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">Tidak ada data dividen</p>
                    </td>
                  </tr>
                ) : (
                  dividends.map((dividend) => (
                    <tr key={dividend.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <Link
                          to={`/stock/${dividend.stock_code}`}
                          className="font-semibold text-primary-600 hover:text-primary-700"
                        >
                          {dividend.stock_code}
                        </Link>
                      </td>
                      <td className="py-3 px-4 text-right">
                        Rp {formatNumber(dividend.dividend_per_share)}
                      </td>
                      <td className="py-3 px-4">
                        {formatDate(dividend.ex_dividend_date)}
                      </td>
                      <td className="py-3 px-4">
                        {dividend.payment_date ? formatDate(dividend.payment_date) : '-'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded">
                          {dividend.dividend_type}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="card">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Stock</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Quantity</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Dividend/Share</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Total</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Payment Date</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {myDividends.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-12">
                      <CurrencyDollarIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">Belum ada dividen yang ditrack</p>
                    </td>
                  </tr>
                ) : (
                  myDividends.map((tracking) => (
                    <tr key={tracking.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <Link
                          to={`/stock/${tracking.stock_code}`}
                          className="font-semibold text-primary-600 hover:text-primary-700"
                        >
                          {tracking.stock_code}
                        </Link>
                      </td>
                      <td className="py-3 px-4 text-right">{formatNumber(tracking.quantity)}</td>
                      <td className="py-3 px-4 text-right">
                        Rp {formatNumber(tracking.dividend_per_share)}
                      </td>
                      <td className="py-3 px-4 text-right font-semibold">
                        Rp {formatNumber(tracking.total_dividend)}
                      </td>
                      <td className="py-3 px-4">
                        {tracking.payment_date ? formatDate(tracking.payment_date) : '-'}
                      </td>
                      <td className="py-3 px-4">
                        {tracking.received ? (
                          <span className="flex items-center space-x-1 text-success-600">
                            <CheckCircleIcon className="h-4 w-4" />
                            <span>Received</span>
                          </span>
                        ) : (
                          <span className="text-gray-600">Pending</span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {!tracking.received && (
                          <button
                            onClick={() => handleMarkReceived(tracking.id)}
                            className="text-sm text-primary-600 hover:text-primary-700"
                          >
                            Mark Received
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dividends;