import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '@/services/api';
import toast from 'react-hot-toast';
import { formatDate } from '@/utils/formatters';
import { NewspaperIcon, FunnelIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '@/components/common/LoadingSpinner';

interface NewsArticle {
  id: string;
  title: string;
  content?: string;
  source?: string;
  author?: string;
  url?: string;
  image_url?: string;
  published_at?: string;
  stock_codes?: string[];
  category?: string;
  sentiment?: 'positive' | 'negative' | 'neutral';
}

const News: React.FC = () => {
  const [news, setNews] = useState<NewsArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    stock_code: '',
    category: '',
    sentiment: '',
  });
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    fetchNews();
  }, [filters]);

  const fetchNews = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filters.stock_code) params.stock_code = filters.stock_code;
      if (filters.category) params.category = filters.category;
      if (filters.sentiment) params.sentiment = filters.sentiment;
      
      const response = await api.get<{ news: NewsArticle[] }>('/news', { params });
      setNews(response.data.news);
    } catch (error: any) {
      toast.error('Gagal memuat berita');
      console.error('News error:', error);
    } finally {
      setLoading(false);
    }
  };

  const getSentimentColor = (sentiment?: string) => {
    switch (sentiment) {
      case 'positive':
        return 'bg-success-100 text-success-700';
      case 'negative':
        return 'bg-danger-100 text-danger-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Memuat berita..." />;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Berita Saham</h1>
          <p className="mt-2 text-sm text-gray-600">
            Berita terkini seputar pasar saham Indonesia
          </p>
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className="btn-secondary flex items-center space-x-2"
        >
          <FunnelIcon className="h-5 w-5" />
          <span>Filter</span>
        </button>
      </div>

      {showFilters && (
        <div className="card">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Kode Saham
              </label>
              <input
                type="text"
                className="input"
                value={filters.stock_code}
                onChange={(e) => setFilters({ ...filters, stock_code: e.target.value.toUpperCase() })}
                placeholder="BBCA"
                maxLength={4}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Kategori
              </label>
              <select
                className="input"
                value={filters.category}
                onChange={(e) => setFilters({ ...filters, category: e.target.value })}
              >
                <option value="">Semua</option>
                <option value="market">Market</option>
                <option value="analysis">Analysis</option>
                <option value="company">Company</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Sentiment
              </label>
              <select
                className="input"
                value={filters.sentiment}
                onChange={(e) => setFilters({ ...filters, sentiment: e.target.value })}
              >
                <option value="">Semua</option>
                <option value="positive">Positive</option>
                <option value="negative">Negative</option>
                <option value="neutral">Neutral</option>
              </select>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {news.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <NewspaperIcon className="h-16 w-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">Tidak ada berita ditemukan</p>
          </div>
        ) : (
          news.map((article) => (
            <div key={article.id} className="card-hover">
              {article.image_url && (
                <img
                  src={article.image_url}
                  alt={article.title}
                  className="w-full h-48 object-cover rounded-t-lg mb-4"
                />
              )}
              <div className="flex items-center space-x-2 mb-2">
                {article.sentiment && (
                  <span className={`px-2 py-1 text-xs font-medium rounded ${getSentimentColor(article.sentiment)}`}>
                    {article.sentiment}
                  </span>
                )}
                {article.category && (
                  <span className="px-2 py-1 text-xs font-medium bg-gray-100 text-gray-700 rounded">
                    {article.category}
                  </span>
                )}
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
                {article.title}
              </h3>
              {article.content && (
                <p className="text-sm text-gray-600 mb-4 line-clamp-3">
                  {article.content}
                </p>
              )}
              <div className="flex items-center justify-between text-xs text-gray-500">
                <div>
                  {article.source && <span>{article.source}</span>}
                  {article.published_at && (
                    <span className="ml-2">{formatDate(article.published_at)}</span>
                  )}
                </div>
                {article.url && (
                  <a
                    href={article.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary-600 hover:text-primary-700"
                  >
                    Baca selengkapnya →
                  </a>
                )}
              </div>
              {article.stock_codes && article.stock_codes.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {article.stock_codes.map((code) => (
                    <Link
                      key={code}
                      to={`/stock/${code}`}
                      className="px-2 py-1 text-xs font-medium bg-primary-100 text-primary-700 rounded hover:bg-primary-200"
                    >
                      {code}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default News;