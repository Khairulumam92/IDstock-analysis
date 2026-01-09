import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import toast from 'react-hot-toast';
import PostList from '@/components/community/PostList';
import PostForm from '@/components/community/PostForm';
import { ChatBubbleLeftRightIcon } from '@heroicons/react/24/outline';

interface Post {
  id: string;
  user_id: string;
  title: string;
  content: string;
  stock_code?: string;
  post_type: 'discussion' | 'analysis' | 'question' | 'news';
  upvotes: number;
  downvotes: number;
  views: number;
  is_pinned: boolean;
  created_at: string;
}

const Community: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filter, setFilter] = useState<'all' | 'discussion' | 'analysis' | 'question' | 'news'>('all');

  useEffect(() => {
    fetchPosts();
  }, [filter]);

  const fetchPosts = async () => {
    try {
      setLoading(true);
      const params: any = {};
      if (filter !== 'all') {
        params.post_type = filter;
      }
      
      const response = await api.get('/community/posts', { params });
      setPosts(response.data.posts);
    } catch (error: any) {
      toast.error('Gagal memuat posts');
      console.error('Posts error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handlePostCreated = () => {
    fetchPosts();
    setShowForm(false);
    toast.success('Post berhasil dibuat');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Community Forum</h1>
          <p className="mt-2 text-sm text-gray-600">
            Diskusi dan sharing tentang saham Indonesia
          </p>
        </div>
        {isAuthenticated && (
          <button
            onClick={() => setShowForm(true)}
            className="btn-primary flex items-center space-x-2"
          >
            <ChatBubbleLeftRightIcon className="h-5 w-5" />
            <span>Buat Post</span>
          </button>
        )}
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center space-x-2 border-b border-gray-200">
        {(['all', 'discussion', 'analysis', 'question', 'news'] as const).map((type) => (
          <button
            key={type}
            onClick={() => setFilter(type)}
            className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
              filter === type
                ? 'border-primary-600 text-primary-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            {type === 'all' ? 'Semua' : type.charAt(0).toUpperCase() + type.slice(1)}
          </button>
        ))}
      </div>

      {/* Post Form */}
      {showForm && (
        <PostForm
          onSave={handlePostCreated}
          onCancel={() => setShowForm(false)}
        />
      )}

      {/* Post List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
        </div>
      ) : (
        <PostList posts={posts} onUpdate={fetchPosts} />
      )}
    </div>
  );
};

export default Community;