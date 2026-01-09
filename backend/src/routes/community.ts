import { Router } from 'express';
import { body, param, query } from 'express-validator';
import { authenticate, optionalAuth } from '../middleware/auth.middleware.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { postModel } from '../models/Post.js';

const router = Router();

// Get all posts
router.get(
  '/posts',
  optionalAuth,
  [
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('offset').optional().isInt({ min: 0 }),
    query('stock_code').optional().matches(/^[A-Z]{4}$/),
    query('post_type').optional().isIn(['discussion', 'analysis', 'question', 'news']),
  ],
  asyncHandler(async (req, res) => {
    const { limit = 50, offset = 0, stock_code, post_type } = req.query;

    const posts = await postModel.findAll(
      parseInt(limit as string),
      parseInt(offset as string),
      {
        stock_code: stock_code as string | undefined,
        post_type: post_type as any,
      }
    );

    res.json({ posts });
  })
);

// Get post by ID
router.get(
  '/posts/:id',
  optionalAuth,
  [param('id').isUUID()],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const post = await postModel.findById(id);

    if (!post) {
      return res.status(404).json({ error: 'Post not found' });
    }

    // Increment views
    await postModel.incrementViews(id);

    // Get comments
    const comments = await postModel.getComments(id);

    res.json({ post, comments });
  })
);

// Create post
router.post(
  '/posts',
  authenticate,
  [
    body('title').trim().isLength({ min: 5, max: 255 }),
    body('content').trim().isLength({ min: 10 }),
    body('stock_code').optional().matches(/^[A-Z]{4}$/),
    body('post_type').optional().isIn(['discussion', 'analysis', 'question', 'news']),
  ],
  asyncHandler(async (req, res) => {
    const { title, content, stock_code, post_type } = req.body;

    const post = await postModel.create({
      user_id: req.user!.id,
      title,
      content,
      stock_code: stock_code ? stock_code.toUpperCase() : undefined,
      post_type: post_type || 'discussion',
      is_pinned: false,
    });

    res.status(201).json({ post });
  })
);

// Update post
router.patch(
  '/posts/:id',
  authenticate,
  [
    param('id').isUUID(),
    body('title').optional().trim().isLength({ min: 5, max: 255 }),
    body('content').optional().trim().isLength({ min: 10 }),
  ],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const post = await postModel.findById(id);

    if (!post || post.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Post not found or unauthorized' });
    }

    const updated = await postModel.update(id, req.body);
    res.json({ post: updated });
  })
);

// Delete post
router.delete(
  '/posts/:id',
  authenticate,
  [param('id').isUUID()],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const post = await postModel.findById(id);

    if (!post || post.user_id !== req.user!.id) {
      return res.status(404).json({ error: 'Post not found or unauthorized' });
    }

    await postModel.delete(id);
    res.json({ message: 'Post deleted' });
  })
);

// Vote on post
router.post(
  '/posts/:id/vote',
  authenticate,
  [
    param('id').isUUID(),
    body('vote_type').isIn(['upvote', 'downvote']),
  ],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { vote_type } = req.body;

    const post = await postModel.vote(id, vote_type);
    res.json({ post });
  })
);

// Add comment
router.post(
  '/posts/:id/comments',
  authenticate,
  [
    param('id').isUUID(),
    body('content').trim().isLength({ min: 1 }),
    body('parent_id').optional().isUUID(),
  ],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { content, parent_id } = req.body;

    const comment = await postModel.addComment({
      post_id: id,
      user_id: req.user!.id,
      parent_id,
      content,
    });

    res.status(201).json({ comment });
  })
);

// Vote on comment
router.post(
  '/comments/:id/vote',
  authenticate,
  [
    param('id').isUUID(),
    body('vote_type').isIn(['upvote', 'downvote']),
  ],
  asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { vote_type } = req.body;

    const comment = await postModel.voteComment(id, vote_type);
    res.json({ comment });
  })
);

export default router;