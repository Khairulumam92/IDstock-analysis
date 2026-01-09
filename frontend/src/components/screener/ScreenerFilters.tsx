import React, { useState } from 'react';
import CustomCriteriaBuilder from './CustomCriteria';

interface ScreenerFiltersProps {
  onSearch: (filters: any) => void;
}

const ScreenerFilters: React.FC<ScreenerFiltersProps> = ({ onSearch }) => {
  const [filters, setFilters] = useState({
    minPrice: '',
    maxPrice: '',
    minPE: '',
    maxPE: '',
    minROE: '',
    minVolume: '',
    sector: '',
    // Technical indicators
    minRSI: '',
    maxRSI: '',
    sma20AboveSma50: false,
    priceAboveSma20: false,
    // Custom criteria
    customCriteria: [] as any[],
  });

  const handleChange = (field: string, value: string) => {
    setFilters((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanFilters = Object.fromEntries(
      Object.entries(filters).filter(([_, value]) => value !== '')
    );
    onSearch(cleanFilters);
  };

  const handleReset = () => {
    setFilters({
      minPrice: '',
      maxPrice: '',
      minPE: '',
      maxPE: '',
      minROE: '',
      minVolume: '',
      sector: '',
    });
    onSearch({});
  };

  return (
    <div className="card">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Filter</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Harga Min (Rp)
          </label>
          <input
            type="number"
            className="input"
            value={filters.minPrice}
            onChange={(e) => handleChange('minPrice', e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Harga Max (Rp)
          </label>
          <input
            type="number"
            className="input"
            value={filters.maxPrice}
            onChange={(e) => handleChange('maxPrice', e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            P/E Ratio Min
          </label>
          <input
            type="number"
            className="input"
            value={filters.minPE}
            onChange={(e) => handleChange('minPE', e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            P/E Ratio Max
          </label>
          <input
            type="number"
            className="input"
            value={filters.maxPE}
            onChange={(e) => handleChange('maxPE', e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            ROE Min (%)
          </label>
          <input
            type="number"
            className="input"
            value={filters.minROE}
            onChange={(e) => handleChange('minROE', e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Volume Min
          </label>
          <input
            type="number"
            className="input"
            value={filters.minVolume}
            onChange={(e) => handleChange('minVolume', e.target.value)}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Sektor
          </label>
          <select
            className="input"
            value={filters.sector}
            onChange={(e) => handleChange('sector', e.target.value)}
          >
            <option value="">Semua Sektor</option>
            <option value="Financial">Financial</option>
            <option value="Technology">Technology</option>
            <option value="Consumer">Consumer</option>
            <option value="Energy">Energy</option>
            <option value="Industrial">Industrial</option>
          </select>
        </div>

        {/* Technical Indicators Section */}
        <div className="pt-4 border-t border-gray-200">
          <h3 className="text-sm font-semibold text-gray-900 mb-3">Technical Indicators</h3>
          
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                RSI Min
              </label>
              <input
                type="number"
                className="input"
                value={filters.minRSI}
                onChange={(e) => handleChange('minRSI', e.target.value)}
                min="0"
                max="100"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                RSI Max
              </label>
              <input
                type="number"
                className="input"
                value={filters.maxRSI}
                onChange={(e) => handleChange('maxRSI', e.target.value)}
                min="0"
                max="100"
              />
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="sma20AboveSma50"
                checked={filters.sma20AboveSma50}
                onChange={(e) => setFilters({ ...filters, sma20AboveSma50: e.target.checked })}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <label htmlFor="sma20AboveSma50" className="text-sm text-gray-700">
                SMA 20 di atas SMA 50 (Golden Cross)
              </label>
            </div>

            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="priceAboveSma20"
                checked={filters.priceAboveSma20}
                onChange={(e) => setFilters({ ...filters, priceAboveSma20: e.target.checked })}
                className="h-4 w-4 text-primary-600 focus:ring-primary-500 border-gray-300 rounded"
              />
              <label htmlFor="priceAboveSma20" className="text-sm text-gray-700">
                Harga di atas SMA 20
              </label>
            </div>
          </div>
        </div>

        {/* Custom Criteria */}
        <div className="pt-4 border-t border-gray-200">
          <CustomCriteriaBuilder
            criteria={filters.customCriteria}
            onChange={(criteria) => setFilters({ ...filters, customCriteria: criteria })}
          />
        </div>

        <div className="flex space-x-2 pt-4">
          <button type="submit" className="btn-primary flex-1">
            Cari
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="btn-secondary"
          >
            Reset
          </button>
        </div>
      </form>
    </div>
  );
};

export default ScreenerFilters;