import React from 'react';
import { Link } from 'react-router-dom';
import { formatDate } from '@/utils/formatters';
import { ChatBubbleLeftIcon, EyeIcon, ArrowUpIcon, ArrowDownIcon } from '@heroicons/react/24/outline';
import api from '@/services/api';
import toast from 'react-hot-toast';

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

interface PostListProps {
  posts: Post[];
  onUpdate: () => void;
}

const PostList: React.FC<PostListProps> = ({ posts, onUpdate }) => {
  const handleVote = async (postId: string, voteType: 'upvote' | 'downvote') => {
    try {
      await api.post(`/community/posts/${postId}/vote`, { vote_type: voteType });
      onUpdate();
    } catch (error: any) {
      toast.error('Gagal melakukan vote');
      console.error('Vote error:', error);
    }
  };

  if (posts.length === 0) {
    return (
      <div className="card text-center py-12">
        <p className="text-gray-600">Belum ada posts</p>
        <p className="text-sm text-gray-500 mt-2">
          Jadilah yang pertama untuk memulai diskusi!
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {posts.map((post) => (
        <div
          key={post.id}
          className={`card hover:shadow-md transition-shadow ${
            post.is_pinned ? 'border-l-4 border-primary-600' : ''
          }`}
        >
          <div className="flex items-start space-x-4">
            {/* Vote Section */}
            <div className="flex flex-col items-center space-y-1">
              <button
                onClick={() => handleVote(post.id, 'upvote')}
                className="p-1 text-gray-600 hover:text-success-600 transition-colors"
              >
                <ArrowUpIcon className="h-5 w-5" />
              </button>
              <span className="text-sm font-semibold text-gray-900">
                {post.upvotes - post.downvotes}
              </span>
              <button
                onClick={() => handleVote(post.id, 'downvote')}
                className="p-1 text-gray-600 hover:text-danger-600 transition-colors"
              >
                <ArrowDownIcon className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1">
              <div className="flex items-start justify-between">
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
                      <Link
                        to={`/stock/${post.stock_code}`}
                        className="px-2 py-0.5 text-xs font-medium bg-primary-100 text-primary-700 rounded hover:bg-primary-200"
                      >
                        {post.stock_code}
                      </Link>
                    )}
                  </div>
                  <Link
                    to={`/community/posts/${post.id}`}
                    className="block hover:opacity-80 transition-opacity"
                  >
                    <h3 className="text-lg font-semibold text-gray-900 hover:text-primary-600 mb-2">
                      {post.title}
                    </h3>
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {post.content}
                    </p>
                  </Link>
                </div>
              </div>

              <div className="flex items-center space-x-4 mt-4 text-xs text-gray-500">
                <span>{formatDate(post.created_at)}</span>
                <div className="flex items-center space-x-1">
                  <EyeIcon className="h-4 w-4" />
                  <span>{post.views}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <ChatBubbleLeftIcon className="h-4 w-4" />
                  <span>Comments</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default PostList;