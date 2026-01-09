import React, { useState } from 'react';
import api from '@/services/api';
import toast from 'react-hot-toast';
import { XMarkIcon } from '@heroicons/react/24/outline';

interface PostFormProps {
  onSave: () => void;
  onCancel: () => void;
}

const PostForm: React.FC<PostFormProps> = ({ onSave, onCancel }) => {
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    stock_code: '',
    post_type: 'discussion' as 'discussion' | 'analysis' | 'question' | 'news',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.title || !formData.content) {
      toast.error('Harap isi title dan content');
      return;
    }

    try {
      setSaving(true);
      await api.post('/community/posts', formData);
      onSave();
    } catch (error: any) {
      toast.error(error.response?.data?.error || 'Gagal membuat post');
      console.error('Create post error:', error);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold text-gray-900">Buat Post Baru</h2>
        <button
          onClick={onCancel}
          className="text-gray-400 hover:text-gray-600"
        >
          <XMarkIcon className="h-6 w-6" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Title *
          </label>
          <input
            type="text"
            className="input"
            value={formData.title}
            onChange={(e) => setFormData({ ...formData, title: e.target.value })}
            placeholder="Judul post..."
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Type
            </label>
            <select
              className="input"
              value={formData.post_type}
              onChange={(e) => setFormData({ ...formData, post_type: e.target.value as any })}
            >
              <option value="discussion">Discussion</option>
              <option value="analysis">Analysis</option>
              <option value="question">Question</option>
              <option value="news">News</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Stock Code (Optional)
            </label>
            <input
              type="text"
              className="input"
              value={formData.stock_code}
              onChange={(e) => setFormData({ ...formData, stock_code: e.target.value.toUpperCase() })}
              placeholder="BBCA"
              maxLength={4}
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Content *
          </label>
          <textarea
            className="input"
            rows={8}
            value={formData.content}
            onChange={(e) => setFormData({ ...formData, content: e.target.value })}
            placeholder="Tulis konten post Anda di sini..."
            required
          />
        </div>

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
            {saving ? 'Menyimpan...' : 'Publish'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default PostForm;