import React, { useState, useEffect } from 'react';
import api from '@/services/api';
import toast from 'react-hot-toast';
import { XMarkIcon } from '@heroicons/react/24/outline';

interface TradeEntryProps {
  trade?: any;
  onSave: () => void;
  onCancel: () => void;
}

const TradeEntry: React.FC<TradeEntryProps> = ({ trade, onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    stock_code: trade?.stock_code || '',
    trade_type: trade?.trade_type || 'buy',
    entry_price: trade?.entry_price || '',
    quantity: trade?.quantity || '',
    entry_date: trade?.entry_date ? new Date(trade.entry_date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    exit_price: trade?.exit_price || '',
    exit_date: trade?.exit_date ? new Date(trade.exit_date).toISOString().split('T')[0] : '',
    stop_loss: trade?.stop_loss || '',
    take_profit: trade?.take_profit || '',
    fee: trade?.fee || 0,
    notes: trade?.notes || '',
    strategy: trade?.strategy || '',
    tags: trade?.tags?.join(', ') || '',
  });

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.stock_code || !formData.entry_price || !formData.quantity) {
      toast.error('Harap isi semua field yang wajib');
      return;
    }

    try {
      setSaving(true);
      
      const payload = {
        ...formData,
        entry_price: parseFloat(formData.entry_price as any),
        quantity: parseInt(formData.quantity as any),
        exit_price: formData.exit_price ? parseFloat(formData.exit_price as any) : undefined,
        stop_loss: formData.stop_loss ? parseFloat(formData.stop_loss as any) : undefined,
        take_profit: formData.take_profit ? parseFloat(formData.take_profit as any) : undefined,
        fee: parseFloat(formData.fee as any) || 0,
        tags: formData.tags ? formData.tags.split(',').map(t => t.trim()).filter(t => t) : undefined,
      };

      if (trade) {
        await api.patch(`/journal/${trade.id}`, payload);
      } else {
        await api.post('/journal', payload);
      }

      onSave();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Gagal menyimpan trade');
      console.error('Save trade error:', error);
    } finally {
      setSaving(false);
    }
  };

  const calculatePL = () => {
    if (!formData.entry_price || !formData.exit_price || !formData.quantity) {
      return null;
    }

    const entry = parseFloat(formData.entry_price as any);
    const exit = parseFloat(formData.exit_price as any);
    const qty = parseInt(formData.quantity as any);
    const fee = parseFloat(formData.fee as any) || 0;

    const pl = (exit - entry) * qty - fee;
    const plPercent = ((exit - entry) / entry) * 100;

    return { pl, plPercent };
  };

  const pl = calculatePL();

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">
          {trade ? 'Edit Trade' : 'Tambah Trade Baru'}
        </h2>
        <button
          onClick={onCancel}
          className="text-gray-400 hover:text-gray-600"
        >
          <XMarkIcon className="h-6 w-6" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Stock Code */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Kode Saham *
            </label>
            <input
              type="text"
              className="input"
              value={formData.stock_code}
              onChange={(e) => setFormData({ ...formData, stock_code: e.target.value.toUpperCase() })}
              placeholder="BBCA"
              maxLength={4}
              required
            />
          </div>

          {/* Trade Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Tipe Trade *
            </label>
            <select
              className="input"
              value={formData.trade_type}
              onChange={(e) => setFormData({ ...formData, trade_type: e.target.value })}
              required
            >
              <option value="buy">Buy</option>
              <option value="sell">Sell</option>
            </select>
          </div>

          {/* Entry Price */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Entry Price (Rp) *
            </label>
            <input
              type="number"
              step="0.01"
              className="input"
              value={formData.entry_price}
              onChange={(e) => setFormData({ ...formData, entry_price: e.target.value })}
              required
            />
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Quantity (Lot) *
            </label>
            <input
              type="number"
              className="input"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
              min="1"
              required
            />
          </div>

          {/* Entry Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Entry Date *
            </label>
            <input
              type="date"
              className="input"
              value={formData.entry_date}
              onChange={(e) => setFormData({ ...formData, entry_date: e.target.value })}
              required
            />
          </div>

          {/* Exit Price */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Exit Price (Rp)
            </label>
            <input
              type="number"
              step="0.01"
              className="input"
              value={formData.exit_price}
              onChange={(e) => setFormData({ ...formData, exit_price: e.target.value })}
            />
            {pl && (
              <p className={`text-sm mt-1 ${pl.pl >= 0 ? 'text-success-600' : 'text-danger-600'}`}>
                P/L: Rp {pl.pl.toLocaleString('id-ID')} ({pl.plPercent >= 0 ? '+' : ''}{pl.plPercent.toFixed(2)}%)
              </p>
            )}
          </div>

          {/* Exit Date */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Exit Date
            </label>
            <input
              type="date"
              className="input"
              value={formData.exit_date}
              onChange={(e) => setFormData({ ...formData, exit_date: e.target.value })}
            />
          </div>

          {/* Stop Loss */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Stop Loss (Rp)
            </label>
            <input
              type="number"
              step="0.01"
              className="input"
              value={formData.stop_loss}
              onChange={(e) => setFormData({ ...formData, stop_loss: e.target.value })}
            />
          </div>

          {/* Take Profit */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Take Profit (Rp)
            </label>
            <input
              type="number"
              step="0.01"
              className="input"
              value={formData.take_profit}
              onChange={(e) => setFormData({ ...formData, take_profit: e.target.value })}
            />
          </div>

          {/* Fee */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Fee (Rp)
            </label>
            <input
              type="number"
              step="0.01"
              className="input"
              value={formData.fee}
              onChange={(e) => setFormData({ ...formData, fee: e.target.value })}
            />
          </div>

          {/* Strategy */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Strategy
            </label>
            <input
              type="text"
              className="input"
              value={formData.strategy}
              onChange={(e) => setFormData({ ...formData, strategy: e.target.value })}
              placeholder="Swing Trading, Day Trading, dll"
            />
          </div>
        </div>

        {/* Tags */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tags (pisahkan dengan koma)
          </label>
          <input
            type="text"
            className="input"
            value={formData.tags}
            onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
            placeholder="momentum, breakout, value"
          />
        </div>

        {/* Notes */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Notes
          </label>
          <textarea
            className="input"
            rows={4}
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Catatan tentang trade ini..."
          />
        </div>

        {/* Actions */}
        <div className="flex items-center justify-end space-x-4 pt-4 border-t border-gray-200">
          <button
            type="button"
            onClick={onCancel}
            className="btn-secondary"
            disabled={saving}
          >
            Batal
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={saving}
          >
            {saving ? 'Menyimpan...' : trade ? 'Update' : 'Simpan'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default TradeEntry;