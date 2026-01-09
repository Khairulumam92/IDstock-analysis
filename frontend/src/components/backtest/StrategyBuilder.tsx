import React, { useState } from 'react';
import { formatNumber } from '@/utils/formatters';

interface StrategyBuilderProps {
  strategies: any[];
  onRun: (config: any) => void;
  loading: boolean;
}

const StrategyBuilder: React.FC<StrategyBuilderProps> = ({ strategies, onRun, loading }) => {
  const [config, setConfig] = useState({
    stock_code: '',
    start_date: '',
    end_date: '',
    initial_capital: 10000000,
    strategy: 'ma_crossover',
    strategy_params: {
      short_period: 20,
      long_period: 50,
      oversold: 30,
      overbought: 70,
    },
    commission: 0.001,
  });

  const selectedStrategy = strategies.find(s => s.id === config.strategy);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!config.stock_code || !config.start_date || !config.end_date) {
      alert('Harap isi semua field yang wajib');
      return;
    }

    const backtestConfig = {
      stock_code: config.stock_code.toUpperCase(),
      start_date: config.start_date,
      end_date: config.end_date,
      initial_capital: config.initial_capital,
      strategy: config.strategy,
      strategy_params: selectedStrategy?.parameters.reduce((acc: any, param: any) => {
        acc[param.name] = config.strategy_params[param.name as keyof typeof config.strategy_params] || param.default;
        return acc;
      }, {}),
      commission: config.commission,
    };

    onRun(backtestConfig);
  };

  return (
    <div className="card">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">Konfigurasi Backtest</h2>

      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Stock Code */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Kode Saham *
          </label>
          <input
            type="text"
            className="input"
            value={config.stock_code}
            onChange={(e) => setConfig({ ...config, stock_code: e.target.value.toUpperCase() })}
            placeholder="BBCA"
            maxLength={4}
            required
          />
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date *
            </label>
            <input
              type="date"
              className="input"
              value={config.start_date}
              onChange={(e) => setConfig({ ...config, start_date: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date *
            </label>
            <input
              type="date"
              className="input"
              value={config.end_date}
              onChange={(e) => setConfig({ ...config, end_date: e.target.value })}
              required
            />
          </div>
        </div>

        {/* Initial Capital */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Initial Capital (Rp) *
          </label>
          <input
            type="number"
            className="input"
            value={config.initial_capital}
            onChange={(e) => setConfig({ ...config, initial_capital: parseFloat(e.target.value) })}
            min="1000000"
            step="100000"
            required
          />
        </div>

        {/* Strategy Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Strategy *
          </label>
          <select
            className="input"
            value={config.strategy}
            onChange={(e) => setConfig({ ...config, strategy: e.target.value })}
            required
          >
            {strategies.map((strategy) => (
              <option key={strategy.id} value={strategy.id}>
                {strategy.name}
              </option>
            ))}
          </select>
          {selectedStrategy && (
            <p className="text-xs text-gray-500 mt-1">{selectedStrategy.description}</p>
          )}
        </div>

        {/* Strategy Parameters */}
        {selectedStrategy && selectedStrategy.parameters && (
          <div className="space-y-3 p-4 bg-gray-50 rounded-lg">
            <p className="text-sm font-medium text-gray-700">Strategy Parameters:</p>
            {selectedStrategy.parameters.map((param: any) => (
              <div key={param.name}>
                <label className="block text-sm text-gray-600 mb-1">
                  {param.name.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </label>
                <input
                  type="number"
                  className="input"
                  value={config.strategy_params[param.name as keyof typeof config.strategy_params] || param.default}
                  onChange={(e) => setConfig({
                    ...config,
                    strategy_params: {
                      ...config.strategy_params,
                      [param.name]: parseFloat(e.target.value),
                    },
                  })}
                  min={param.min}
                  max={param.max}
                />
              </div>
            ))}
          </div>
        )}

        {/* Commission */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Commission (% per trade)
          </label>
          <input
            type="number"
            step="0.001"
            className="input"
            value={config.commission}
            onChange={(e) => setConfig({ ...config, commission: parseFloat(e.target.value) })}
            min="0"
            max="0.1"
          />
        </div>

        {/* Submit Button */}
        <button
          type="submit"
          className="w-full btn-primary"
          disabled={loading}
        >
          {loading ? 'Running Backtest...' : 'Run Backtest'}
        </button>
      </form>
    </div>
  );
};

export default StrategyBuilder;