import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import api from '@/services/api';
import toast from 'react-hot-toast';
import { formatDate } from '@/utils/formatters';
import { ArrowUpIcon, ArrowDownIcon, ChatBubbleLeftIcon } from '@heroicons/react/24/outline';
import LoadingSpinner from '@/components/common/LoadingSpinner';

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

interface Comment {
  id: string;
  post_id: string;
  user_id: string;
  parent_id?: string;
  content: string;
  upvotes: number;
  downvotes: number;
  created_at: string;
}

const PostDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [post, setPost] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentText, setCommentText] = useState('');

  useEffect(() => {
    if (id) {
      fetchPost();
    }
  }, [id]);

  const fetchPost = async () => {
    try {
      setLoading(true);
      const response = await api.get<{ post: Post; comments: Comment[] }>(`/community/posts/${id}`);
      setPost(response.data.post);
      setComments(response.data.comments);
    } catch (error: any) {
      toast.error('Gagal memuat post');
      console.error('Post detail error:', error);
      navigate('/community');
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (voteType: 'upvote' | 'downvote') => {
    if (!isAuthenticated) {
      toast.error('Silakan login terlebih dahulu');
      return;
    }

    try {
      await api.post(`/community/posts/${id}/vote`, { vote_type: voteType });
      fetchPost();
    } catch (error: any) {
      toast.error('Gagal melakukan vote');
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Silakan login terlebih dahulu');
      return;
    }

    if (!commentText.trim()) {
      toast.error('Komentar tidak boleh kosong');
      return;
    }

    try {
      await api.post(`/community/posts/${id}/comments`, { content: commentText });
      toast.success('Komentar berhasil ditambahkan');
      setCommentText('');
      fetchPost();
    } catch (error: any) {
      toast.error('Gagal menambahkan komentar');
    }
  };

  if (loading) {
    return <LoadingSpinner fullScreen text="Memuat post..." />;
  }

  if (!post) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-600">Post tidak ditemukan</p>
        <button
          onClick={() => navigate('/community')}
          className="mt-4 text-primary-600 hover:text-primary-700"
        >
          Kembali ke Community
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <button
        onClick={() => navigate('/community')}
        className="text-gray-600 hover:text-gray-900"
      >
        ← Kembali ke Community
      </button>

      {/* Post */}
      <div className="card">
        <div className="flex items-start space-x-4">
          {/* Vote Section */}
          <div className="flex flex-col items-center space-y-1">
            <button
              onClick={() => handleVote('upvote')}
              className="p-1 text-gray-600 hover:text-success-600 transition-colors"
            >
              <ArrowUpIcon className="h-5 w-5" />
            </button>
            <span className="text-sm font-semibold text-gray-900">
              {post.upvotes - post.downvotes}
            </span>
            <button
              onClick={() => handleVote('downvote')}
              className="p-1 text-gray-600 hover:text-danger-600 transition-colors"
            >
              <ArrowDownIcon className="h-5 w-5" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1">
            <div className="flex items-center space-x-2 mb-2">
              {post.is_pinned && (
                <span className="px-2 py-0.5 text-xs font-medium bg-primary-100 text-primary-700 rounded">
                  Pinned
                </span>
              )}
              <span className={`px-2 py-0.5 text-xs font-medium rounded ${
                post.post_type === 'analysis'
                  ? 'bg-success-100 text-success-700'
                  : post.post_type === 'question'
                  ? 'bg-warning-100 text-warning-700'
                  : post.post_type === 'news'
                  ? 'bg-info-100 text-info-700'
                  : 'bg-gray-100 text-gray-700'
              }`}>
                {post.post_type}
              </span>
              {post.stock_code && (
                <a
                  href={`/stock/${post.stock_code}`}
                  className="px-2 py-0.5 text-xs font-medium bg-primary-100 text-primary-700 rounded hover:bg-primary-200"
                >
                  {post.stock_code}
                </a>
              )}
            </div>
            <h1 className="text-2xl font-bold text-gray-900 mb-4">{post.title}</h1>
            <div className="prose max-w-none mb-6">
              <p className="text-gray-700 whitespace-pre-wrap">{post.content}</p>
            </div>
            <div className="flex items-center space-x-4 text-sm text-gray-500 pt-4 border-t border-gray-200">
              <span>{formatDate(post.created_at)}</span>
              <div className="flex items-center space-x-1">
                <ChatBubbleLeftIcon className="h-4 w-4" />
                <span>{comments.length} komentar</span>
              </div>
              <div className="flex items-center space-x-1">
                <span>{post.views} views</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Comments Section */}
      <div className="card">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Komentar</h2>

        {/* Add Comment Form */}
        {isAuthenticated ? (
          <form onSubmit={handleAddComment} className="mb-6">
            <textarea
              className="input mb-3"
              rows={4}
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Tulis komentar Anda..."
            />
            <button type="submit" className="btn-primary">
              Kirim Komentar
            </button>
          </form>
        ) : (
          <div className="mb-6 p-4 bg-gray-50 rounded-lg text-center">
            <p className="text-sm text-gray-600">
              <a href="/login" className="text-primary-600 hover:text-primary-700">
                Login
              </a> untuk menambahkan komentar
            </p>
          </div>
        )}

        {/* Comments List */}
        {comments.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-gray-600">Belum ada komentar</p>
            <p className="text-sm text-gray-500 mt-2">
              Jadilah yang pertama untuk berkomentar!
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {comments.map((comment) => (
              <div key={comment.id} className="border-b border-gray-200 pb-4 last:border-0">
                <div className="flex items-start space-x-3">
                  <div className="flex flex-col items-center space-y-1">
                    <button
                      onClick={() => {
                        if (isAuthenticated) {
                          api.post(`/community/comments/${comment.id}/vote`, { vote_type: 'upvote' });
                        }
                      }}
                      className="p-1 text-gray-600 hover:text-success-600"
                    >
                      <ArrowUpIcon className="h-4 w-4" />
                    </button>
                    <span className="text-xs font-semibold text-gray-900">
                      {comment.upvotes - comment.downvotes}
                    </span>
                    <button
                      onClick={() => {
                        if (isAuthenticated) {
                          api.post(`/community/comments/${comment.id}/vote`, { vote_type: 'downvote' });
                        }
                      }}
                      className="p-1 text-gray-600 hover:text-danger-600"
                    >
                      <ArrowDownIcon className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="flex-1">
                    <p className="text-gray-700 whitespace-pre-wrap">{comment.content}</p>
                    <p className="text-xs text-gray-500 mt-2">{formatDate(comment.created_at)}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PostDetail;