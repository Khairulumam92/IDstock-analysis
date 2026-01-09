import React, { useState } from 'react';
import ScreenerFilters from '@/components/screener/ScreenerFilters';
import ScreenerResults from '@/components/screener/ScreenerResults';
import { StockPrice } from '@/types';
import api from '@/services/api';
import toast from 'react-hot-toast';

interface ScreenerFilters {
  minPrice?: number;
  maxPrice?: number;
  minPE?: number;
  maxPE?: number;
  minROE?: number;
  minVolume?: number;
  sector?: string;
}

const Screener: React.FC = () => {
  const [filters, setFilters] = useState<ScreenerFilters>({});
  const [results, setResults] = useState<StockPrice[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (searchFilters: ScreenerFilters) => {
    try {
      setLoading(true);
      setFilters(searchFilters);

      const response = await api.post<{ results: StockPrice[] }>('/screener', { filters: searchFilters });
      setResults(response.data.results);
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Gagal melakukan screening');
      console.error('Screener error:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Stock Screener</h1>
        <p className="mt-2 text-sm text-gray-600">
          Temukan saham sesuai dengan kriteria yang Anda inginkan
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1">
          <ScreenerFilters onSearch={handleSearch} />
        </div>
        <div className="lg:col-span-3">
          <ScreenerResults results={results} loading={loading} />
        </div>
      </div>
    </div>
  );
};

export default Screener;