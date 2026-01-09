import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { formatNumber, formatPercent } from '@/utils/formatters';
import { PlusIcon, PencilIcon, TrashIcon, ChartBarIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '@/components/common/LoadingSpinner';
import PortfolioPerformanceChart from '@/components/portfolio/PortfolioPerformanceChart';

interface Portfolio {
  id: string;
  name: string;
  description?: string;
  is_default: boolean;
  created_at: string;
}

interface Holding {
  id: string;
  stock_code: string;
  quantity: number;
  average_price: number;
  current_price?: number;
  notes?: string;
}

interface PortfolioWithHoldings extends Portfolio {
  holdings: Holding[];
  totalValue: number;
  totalCost: number;
  totalGain: number;
  totalGainPercent: number;
}

const Portfolio: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [portfolios, setPortfolios] = useState<PortfolioWithHoldings[]>([]);
  const [selectedPortfolio, setSelectedPortfolio] = useState<PortfolioWithHoldings | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showAddHoldingForm, setShowAddHoldingForm] = useState(false);

  useEffect(() => {
    if (isAuthenticated) {
      fetchPortfolios();
    }
  }, [isAuthenticated]);

  const fetchPortfolios = async () => {
    try {
      setLoading(true);
      const response = await api.get<{ portfolios: Portfolio[] }>('/portfolio');
      const portfoliosData = await Promise.all(
        response.data.portfolios.map(async (portfolio) => {
          const holdingsRes = await api.get<{ holdings: Holding[] }>(`/portfolio/${portfolio.id}/holdings`);
          const holdings = holdingsRes.data.holdings;
          
          // Calculate portfolio metrics
          let totalValue = 0;
          let totalCost = 0;
          
          for (const holding of holdings) {
            const currentPrice = holding.current_price || holding.average_price;
            totalValue += currentPrice * holding.quantity;
            totalCost += holding.average_price * holding.quantity;
          }
          
          const totalGain = totalValue - totalCost;
          const totalGainPercent = totalCost > 0 ? (totalGain / totalCost) * 100 : 0;
          
          return {
            ...portfolio,
            holdings,
            totalValue,
            totalCost,
            totalGain,
            totalGainPercent,
          };
        })
      );
      
      setPortfolios(portfoliosData);
      if (portfoliosData.length > 0 && !selectedPortfolio) {
        setSelectedPortfolio(portfoliosData.find(p => p.is_default) || portfoliosData[0]);
      }
    } catch (error: any) {
      toast.error('Gagal memuat portfolio');
      console.error('Portfolio error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePortfolio = async (name: string, description?: string) => {
    try {
      await api.post('/portfolio', { name, description });
      toast.success('Portfolio berhasil dibuat');
      setShowCreateForm(false);
      fetchPortfolios();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Gagal membuat portfolio');
    }
  };

  const handleAddHolding = async (data: {
    stock_code: string;
    quantity: number;
    average_price: number;
    notes?: string;
  }) => {
    if (!selectedPortfolio) return;

    try {
      await api.post(`/portfolio/${selectedPortfolio.id}/holdings`, {
        ...data,
        current_price: data.average_price,
      });
      toast.success('Holding berhasil ditambahkan');
      setShowAddHoldingForm(false);
      fetchPortfolios();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Gagal menambahkan holding');
    }
  };

  const handleDeleteHolding = async (holdingId: string) => {
    if (!selectedPortfolio) return;
    if (!confirm('Apakah Anda yakin ingin menghapus holding ini?')) return;

    try {
      await api.delete(`/portfolio/${selectedPortfolio.id}/holdings/${holdingId}`);
      toast.success('Holding dihapus');
      fetchPortfolios();
    } catch (error: any) {
      toast.error('Gagal menghapus holding');
      console.error('Delete holding error:', error);
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Portfolio</h1>
          <p className="mt-2 text-sm text-gray-600">
            Silakan login untuk mengakses portfolio
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <LoadingSpinner fullScreen text="Memuat portfolio..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Portfolio</h1>
          <p className="mt-2 text-sm text-gray-600">
            Kelola portfolio saham Anda
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <PlusIcon className="h-5 w-5" />
          <span>Buat Portfolio</span>
        </button>
      </div>

      {portfolios.length === 0 ? (
        <div className="card text-center py-12">
          <ChartBarIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 mb-2">Belum ada portfolio</p>
          <p className="text-sm text-gray-500 mb-4">
            Buat portfolio pertama Anda untuk mulai melacak investasi
          </p>
          <button onClick={() => setShowCreateForm(true)} className="btn-primary">
            Buat Portfolio
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Portfolio List */}
          <div className="lg:col-span-1">
            <div className="card space-y-2">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Portfolio Saya</h2>
              {portfolios.map((portfolio) => (
                <button
                  key={portfolio.id}
                  onClick={() => setSelectedPortfolio(portfolio)}
                  className={`w-full text-left p-3 rounded-lg transition-colors ${
                    selectedPortfolio?.id === portfolio.id
                      ? 'bg-primary-100 text-primary-700'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{portfolio.name}</p>
                      <p className="text-xs text-gray-500">
                        {portfolio.holdings.length} saham
                      </p>
                    </div>
                    {portfolio.is_default && (
                      <span className="text-xs bg-primary-200 text-primary-700 px-2 py-1 rounded">
                        Default
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Portfolio Details */}
          <div className="lg:col-span-3 space-y-6">
            {selectedPortfolio && (
              <>
                {/* Summary */}
                <div className="card">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-xl font-semibold text-gray-900">{selectedPortfolio.name}</h2>
                      {selectedPortfolio.description && (
                        <p className="text-sm text-gray-600 mt-1">{selectedPortfolio.description}</p>
                      )}
                    </div>
                    <button
                      onClick={() => setShowAddHoldingForm(true)}
                      className="btn-primary flex items-center space-x-2"
                    >
                      <PlusIcon className="h-5 w-5" />
                      <span>Tambah Saham</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pt-4 border-t border-gray-200">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Total Value</p>
                      <p className="text-lg font-semibold text-gray-900">
                        Rp {formatNumber(selectedPortfolio.totalValue)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Total Cost</p>
                      <p className="text-lg font-semibold text-gray-900">
                        Rp {formatNumber(selectedPortfolio.totalCost)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Total Gain/Loss</p>
                      <p className={`text-lg font-semibold ${
                        selectedPortfolio.totalGain >= 0 ? 'text-success-600' : 'text-danger-600'
                      }`}>
                        {selectedPortfolio.totalGain >= 0 ? '+' : ''}Rp {formatNumber(selectedPortfolio.totalGain)}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Gain/Loss %</p>
                      <p className={`text-lg font-semibold ${
                        selectedPortfolio.totalGainPercent >= 0 ? 'text-success-600' : 'text-danger-600'
                      }`}>
                        {selectedPortfolio.totalGainPercent >= 0 ? '+' : ''}{formatPercent(selectedPortfolio.totalGainPercent)}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Performance Chart */}
                {selectedPortfolio && (
                  <PortfolioPerformanceChart portfolioId={selectedPortfolio.id} />
                )}

                {/* Holdings List */}
                <div className="card">
                  <h3 className="text-lg font-semibold text-gray-900 mb-4">Holdings</h3>
                  {selectedPortfolio.holdings.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-gray-600">Belum ada saham di portfolio ini</p>
                      <button
                        onClick={() => setShowAddHoldingForm(true)}
                        className="mt-4 text-primary-600 hover:text-primary-700"
                      >
                        Tambah saham pertama
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead>
                          <tr className="border-b border-gray-200">
                            <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Stock</th>
                            <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Qty</th>
                            <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Avg Price</th>
                            <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Current</th>
                            <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Value</th>
                            <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">P/L</th>
                            <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedPortfolio.holdings.map((holding) => {
                            const currentPrice = holding.current_price || holding.average_price;
                            const value = currentPrice * holding.quantity;
                            const cost = holding.average_price * holding.quantity;
                            const pl = value - cost;
                            const plPercent = (pl / cost) * 100;

                            return (
                              <tr key={holding.id} className="border-b border-gray-100 hover:bg-gray-50">
                                <td className="py-3 px-4">
                                  <Link
                                    to={`/stock/${holding.stock_code}`}
                                    className="font-semibold text-primary-600 hover:text-primary-700"
                                  >
                                    {holding.stock_code}
                                  </Link>
                                </td>
                                <td className="py-3 px-4 text-right">{formatNumber(holding.quantity)}</td>
                                <td className="py-3 px-4 text-right">Rp {formatNumber(holding.average_price)}</td>
                                <td className="py-3 px-4 text-right">Rp {formatNumber(currentPrice)}</td>
                                <td className="py-3 px-4 text-right">Rp {formatNumber(value)}</td>
                                <td className={`py-3 px-4 text-right font-semibold ${
                                  pl >= 0 ? 'text-success-600' : 'text-danger-600'
                                }`}>
                                  {pl >= 0 ? '+' : ''}Rp {formatNumber(pl)}
                                  <br />
                                  <span className="text-xs">
                                    ({pl >= 0 ? '+' : ''}{formatPercent(plPercent)})
                                  </span>
                                </td>
                                <td className="py-3 px-4">
                                  <div className="flex items-center justify-end space-x-2">
                                    <button
                                      onClick={() => handleDeleteHolding(holding.id)}
                                      className="p-1 text-gray-600 hover:text-danger-600"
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
              </>
            )}
          </div>
        </div>
      )}

      {/* Create Portfolio Form */}
      {showCreateForm && (
        <CreatePortfolioForm
          onSave={handleCreatePortfolio}
          onCancel={() => setShowCreateForm(false)}
        />
      )}

      {/* Add Holding Form */}
      {showAddHoldingForm && selectedPortfolio && (
        <AddHoldingForm
          portfolioId={selectedPortfolio.id}
          onSave={handleAddHolding}
          onCancel={() => setShowAddHoldingForm(false)}
        />
      )}
    </div>
  );
};

// Create Portfolio Form Component
const CreatePortfolioForm: React.FC<{
  onSave: (name: string, description?: string) => void;
  onCancel: () => void;
}> = ({ onSave, onCancel }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Nama portfolio wajib diisi');
      return;
    }
    onSave(name.trim(), description.trim() || undefined);
    setName('');
    setDescription('');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Buat Portfolio Baru</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nama Portfolio *
            </label>
            <input
              type="text"
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Deskripsi
            </label>
            <textarea
              className="input"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-end space-x-4 pt-4">
            <button type="button" onClick={onCancel} className="btn-secondary">
              Batal
            </button>
            <button type="submit" className="btn-primary">
              Simpan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// Add Holding Form Component
const AddHoldingForm: React.FC<{
  portfolioId: string;
  onSave: (data: { stock_code: string; quantity: number; average_price: number; notes?: string }) => void;
  onCancel: () => void;
}> = ({ onSave, onCancel }) => {
  const [stockCode, setStockCode] = useState('');
  const [quantity, setQuantity] = useState('');
  const [averagePrice, setAveragePrice] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockCode || !quantity || !averagePrice) {
      toast.error('Harap isi semua field yang wajib');
      return;
    }
    onSave({
      stock_code: stockCode.toUpperCase(),
      quantity: parseInt(quantity),
      average_price: parseFloat(averagePrice),
      notes: notes.trim() || undefined,
    });
    setStockCode('');
    setQuantity('');
    setAveragePrice('');
    setNotes('');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Tambah Saham ke Portfolio</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Kode Saham *
            </label>
            <input
              type="text"
              className="input"
              value={stockCode}
              onChange={(e) => setStockCode(e.target.value.toUpperCase())}
              maxLength={4}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Quantity *
              </label>
              <input
                type="number"
                className="input"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                min="1"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Average Price (Rp) *
              </label>
              <input
                type="number"
                step="0.01"
                className="input"
                value={averagePrice}
                onChange={(e) => setAveragePrice(e.target.value)}
                required
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Notes
            </label>
            <textarea
              className="input"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
          <div className="flex items-center justify-end space-x-4 pt-4">
            <button type="button" onClick={onCancel} className="btn-secondary">
              Batal
            </button>
            <button type="submit" className="btn-primary">
              Tambah
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Portfolio;