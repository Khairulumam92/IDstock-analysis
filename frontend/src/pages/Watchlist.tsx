import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import toast from 'react-hot-toast';
import { Link } from 'react-router-dom';
import { formatNumber } from '@/utils/formatters';
import { PlusIcon, PencilIcon, TrashIcon, BellIcon, HeartIcon } from '@heroicons/react/24/outline';
import { HeartIcon as HeartIconSolid } from '@heroicons/react/24/solid';
import LoadingSpinner from '@/components/common/LoadingSpinner';

interface Watchlist {
  id: string;
  name: string;
  description?: string;
  is_default: boolean;
  created_at: string;
}

interface WatchlistItem {
  id: string;
  stock_code: string;
  target_price?: number;
  alert_price?: number;
  notes?: string;
  added_at: string;
}

interface WatchlistWithItems extends Watchlist {
  items: WatchlistItem[];
}

const Watchlist: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [watchlists, setWatchlists] = useState<WatchlistWithItems[]>([]);
  const [selectedWatchlist, setSelectedWatchlist] = useState<WatchlistWithItems | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [stockPrices, setStockPrices] = useState<Record<string, any>>({});

  useEffect(() => {
    if (isAuthenticated) {
      fetchWatchlists();
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (selectedWatchlist && selectedWatchlist.items.length > 0) {
      fetchStockPrices();
    }
  }, [selectedWatchlist]);

  const fetchWatchlists = async () => {
    try {
      setLoading(true);
      const response = await api.get<{ watchlists: Watchlist[] }>('/watchlist');
      const watchlistsData = await Promise.all(
        response.data.watchlists.map(async (watchlist) => {
          const itemsRes = await api.get<{ watchlist: Watchlist; items: WatchlistItem[] }>(`/watchlist/${watchlist.id}`);
          return {
            ...watchlist,
            items: itemsRes.data.items,
          };
        })
      );
      
      setWatchlists(watchlistsData);
      if (watchlistsData.length > 0 && !selectedWatchlist) {
        setSelectedWatchlist(watchlistsData.find(w => w.is_default) || watchlistsData[0]);
      }
    } catch (error: any) {
      toast.error('Gagal memuat watchlist');
      console.error('Watchlist error:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStockPrices = async () => {
    if (!selectedWatchlist) return;

    try {
      const codes = selectedWatchlist.items.map(item => item.stock_code);
      const prices: Record<string, any> = {};
      
      // Fetch prices for all stocks in watchlist
      await Promise.all(
        codes.map(async (code) => {
          try {
            const response = await api.get(`/stocks/${code}`);
            prices[code] = response.data;
          } catch (error) {
            console.error(`Error fetching price for ${code}:`, error);
          }
        })
      );
      
      setStockPrices(prices);
    } catch (error: any) {
      console.error('Error fetching stock prices:', error);
    }
  };

  const handleCreateWatchlist = async (name: string, description?: string) => {
    try {
      await api.post('/watchlist', { name, description });
      toast.success('Watchlist berhasil dibuat');
      setShowCreateForm(false);
      fetchWatchlists();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Gagal membuat watchlist');
    }
  };

  const handleAddStock = async (stockCode: string, targetPrice?: number, alertPrice?: number) => {
    if (!selectedWatchlist) {
      toast.error('Pilih watchlist terlebih dahulu');
      return;
    }

    try {
      await api.post(`/watchlist/${selectedWatchlist.id}/items`, {
        stock_code: stockCode,
        target_price: targetPrice,
        alert_price: alertPrice,
      });
      toast.success('Saham berhasil ditambahkan ke watchlist');
      fetchWatchlists();
    } catch (error: any) {
      if (error.response?.status === 409) {
        toast.error('Saham sudah ada di watchlist');
      } else {
        toast.error(error.response?.data?.error || 'Gagal menambahkan saham');
      }
    }
  };

  const handleRemoveStock = async (stockCode: string) => {
    if (!selectedWatchlist) return;
    if (!confirm('Apakah Anda yakin ingin menghapus saham ini dari watchlist?')) return;

    try {
      await api.delete(`/watchlist/${selectedWatchlist.id}/items/${stockCode}`);
      toast.success('Saham dihapus dari watchlist');
      fetchWatchlists();
    } catch (error: any) {
      toast.error('Gagal menghapus saham');
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Watchlist</h1>
          <p className="mt-2 text-sm text-gray-600">
            Silakan login untuk mengakses watchlist
          </p>
        </div>
      </div>
    );
  }

  if (loading) {
    return <LoadingSpinner fullScreen text="Memuat watchlist..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Watchlist</h1>
          <p className="mt-2 text-sm text-gray-600">
            Kelola watchlist saham favorit Anda
          </p>
        </div>
        <button
          onClick={() => setShowCreateForm(true)}
          className="btn-primary flex items-center space-x-2"
        >
          <PlusIcon className="h-5 w-5" />
          <span>Buat Watchlist</span>
        </button>
      </div>

      {watchlists.length === 0 ? (
        <div className="card text-center py-12">
          <HeartIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600 mb-2">Belum ada watchlist</p>
          <p className="text-sm text-gray-500 mb-4">
            Buat watchlist pertama Anda untuk melacak saham favorit
          </p>
          <button onClick={() => setShowCreateForm(true)} className="btn-primary">
            Buat Watchlist
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Watchlist List */}
          <div className="lg:col-span-1">
            <div className="card space-y-2">
              <h2 className="text-lg font-semibold text-gray-900 mb-4">Watchlist Saya</h2>
              {watchlists.map((watchlist) => (
                <button
                  key={watchlist.id}
                  onClick={() => setSelectedWatchlist(watchlist)}
                  className={`w-full text-left p-3 rounded-lg transition-colors ${
                    selectedWatchlist?.id === watchlist.id
                      ? 'bg-primary-100 text-primary-700'
                      : 'hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-semibold">{watchlist.name}</p>
                      <p className="text-xs text-gray-500">
                        {watchlist.items.length} saham
                      </p>
                    </div>
                    {watchlist.is_default && (
                      <span className="text-xs bg-primary-200 text-primary-700 px-2 py-1 rounded">
                        Default
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Watchlist Items */}
          <div className="lg:col-span-3">
            {selectedWatchlist && (
              <div className="card">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h2 className="text-xl font-semibold text-gray-900">{selectedWatchlist.name}</h2>
                    {selectedWatchlist.description && (
                      <p className="text-sm text-gray-600 mt-1">{selectedWatchlist.description}</p>
                    )}
                  </div>
                  <AddStockToWatchlistForm
                    watchlistId={selectedWatchlist.id}
                    onAdd={handleAddStock}
                  />
                </div>

                {selectedWatchlist.items.length === 0 ? (
                  <div className="text-center py-8">
                    <p className="text-gray-600">Belum ada saham di watchlist ini</p>
                    <p className="text-sm text-gray-500 mt-2">
                      Tambahkan saham favorit Anda untuk mulai melacak
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b border-gray-200">
                          <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Stock</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Price</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Change</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Target</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Alert</th>
                          <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedWatchlist.items.map((item) => {
                          const price = stockPrices[item.stock_code];
                          const isAlert = price && item.alert_price && price.price <= item.alert_price;
                          const isTarget = price && item.target_price && price.price >= item.target_price;

                          return (
                            <tr
                              key={item.id}
                              className={`border-b border-gray-100 hover:bg-gray-50 ${
                                isAlert ? 'bg-red-50' : isTarget ? 'bg-green-50' : ''
                              }`}
                            >
                              <td className="py-3 px-4">
                                <Link
                                  to={`/stock/${item.stock_code}`}
                                  className="font-semibold text-primary-600 hover:text-primary-700"
                                >
                                  {item.stock_code}
                                </Link>
                                {price && (
                                  <p className="text-xs text-gray-500 mt-1">{price.name}</p>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right">
                                {price ? (
                                  <div>
                                    <p className="font-semibold">Rp {formatNumber(price.price)}</p>
                                    {isAlert && (
                                      <span className="text-xs text-danger-600 flex items-center justify-end mt-1">
                                        <BellIcon className="h-3 w-3 mr-1" />
                                        Alert!
                                      </span>
                                    )}
                                    {isTarget && (
                                      <span className="text-xs text-success-600 flex items-center justify-end mt-1">
                                        Target!
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right">
                                {price ? (
                                  <div className={price.change >= 0 ? 'text-success-600' : 'text-danger-600'}>
                                    <p className="font-semibold">
                                      {price.change >= 0 ? '+' : ''}{formatNumber(price.change)}
                                    </p>
                                    <p className="text-xs">
                                      ({price.change >= 0 ? '+' : ''}{price.changePercent?.toFixed(2)}%)
                                    </p>
                                  </div>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right">
                                {item.target_price ? (
                                  <span className="text-gray-900">Rp {formatNumber(item.target_price)}</span>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </td>
                              <td className="py-3 px-4 text-right">
                                {item.alert_price ? (
                                  <span className="text-gray-900">Rp {formatNumber(item.alert_price)}</span>
                                ) : (
                                  <span className="text-gray-400">-</span>
                                )}
                              </td>
                              <td className="py-3 px-4">
                                <div className="flex items-center justify-end space-x-2">
                                  <button
                                    onClick={() => handleRemoveStock(item.stock_code)}
                                    className="p-1 text-gray-600 hover:text-danger-600"
                                    title="Hapus dari watchlist"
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
            )}
          </div>
        </div>
      )}

      {/* Create Watchlist Form */}
      {showCreateForm && (
        <CreateWatchlistForm
          onSave={handleCreateWatchlist}
          onCancel={() => setShowCreateForm(false)}
        />
      )}
    </div>
  );
};

// Create Watchlist Form Component
const CreateWatchlistForm: React.FC<{
  onSave: (name: string, description?: string) => void;
  onCancel: () => void;
}> = ({ onSave, onCancel }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Nama watchlist wajib diisi');
      return;
    }
    onSave(name.trim(), description.trim() || undefined);
    setName('');
    setDescription('');
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Buat Watchlist Baru</h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Nama Watchlist *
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

// Add Stock to Watchlist Form Component
const AddStockToWatchlistForm: React.FC<{
  watchlistId: string;
  onAdd: (stockCode: string, targetPrice?: number, alertPrice?: number) => void;
}> = ({ onAdd }) => {
  const [stockCode, setStockCode] = useState('');
  const [targetPrice, setTargetPrice] = useState('');
  const [alertPrice, setAlertPrice] = useState('');
  const [showForm, setShowForm] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!stockCode.trim()) {
      toast.error('Kode saham wajib diisi');
      return;
    }
    onAdd(
      stockCode.toUpperCase(),
      targetPrice ? parseFloat(targetPrice) : undefined,
      alertPrice ? parseFloat(alertPrice) : undefined
    );
    setStockCode('');
    setTargetPrice('');
    setAlertPrice('');
    setShowForm(false);
  };

  if (!showForm) {
    return (
      <button
        onClick={() => setShowForm(true)}
        className="btn-primary flex items-center space-x-2"
      >
        <PlusIcon className="h-5 w-5" />
        <span>Tambah Saham</span>
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center space-x-2">
      <input
        type="text"
        className="input w-24"
        placeholder="BBCA"
        value={stockCode}
        onChange={(e) => setStockCode(e.target.value.toUpperCase())}
        maxLength={4}
        required
        autoFocus
      />
      <input
        type="number"
        step="0.01"
        className="input w-32"
        placeholder="Target Price"
        value={targetPrice}
        onChange={(e) => setTargetPrice(e.target.value)}
      />
      <input
        type="number"
        step="0.01"
        className="input w-32"
        placeholder="Alert Price"
        value={alertPrice}
        onChange={(e) => setAlertPrice(e.target.value)}
      />
      <button type="submit" className="btn-primary">
        Tambah
      </button>
      <button
        type="button"
        onClick={() => {
          setShowForm(false);
          setStockCode('');
          setTargetPrice('');
          setAlertPrice('');
        }}
        className="btn-secondary"
      >
        Batal
      </button>
    </form>
  );
};

export default Watchlist;