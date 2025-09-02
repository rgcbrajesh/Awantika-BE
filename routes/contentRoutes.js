import express from 'express';
import Content from '../models/Content.js';

const router = express.Router();

// POST /api/content - Create new content
router.post('/', async (req, res) => {
  try {
    const { 
      type, title, description, content, imageUrl, imageAlt, 
      order, isActive, metadata, seo, createdBy 
    } = req.body;

    // Validate required fields
    if (!type || !title) {
      return res.status(400).json({
        success: false,
        message: 'Type and title are required'
      });
    }

    // Validate content type
    const validTypes = ['achievement', 'memory', 'dashboard_image', 'testimonial', 'service', 'blog'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid content type'
      });
    }

    // Create new content
    const newContent = new Content({
      type,
      title,
      description,
      content,
      imageUrl,
      imageAlt,
      order: order || 0,
      isActive: isActive !== undefined ? isActive : true,
      metadata: metadata || {},
      seo: seo || {},
      createdBy: createdBy || 'admin'
    });

    // Save to database
    const savedContent = await newContent.save();

    res.status(201).json({
      success: true,
      message: 'Content created successfully',
      data: savedContent
    });

  } catch (error) {
    console.error('Content creation error:', error);

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
});

// GET /api/content - Get all content with filtering
router.get('/', async (req, res) => {
  try {
    const { 
      type, isActive, page = 1, limit = 10, sortBy = 'order', 
      sortOrder = 'asc', search 
    } = req.query;
    
    const query = {};
    if (type) query.type = type;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    
    // Add search functionality
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } }
      ];
    }

    const sortOptions = {};
    sortOptions[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const options = {
      page: parseInt(page),
      limit: parseInt(limit),
      sort: sortOptions
    };

    const contents = await Content.find(query)
      .sort(options.sort)
      .limit(options.limit * 1)
      .skip((options.page - 1) * options.limit);

    const total = await Content.countDocuments(query);

    // Get content statistics by type
    const typeStats = await Content.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      }
    ]);

    res.status(200).json({
      success: true,
      data: contents,
      pagination: {
        currentPage: options.page,
        totalPages: Math.ceil(total / options.limit),
        totalContent: total,
        hasNext: options.page < Math.ceil(total / options.limit),
        hasPrev: options.page > 1
      },
      statistics: {
        totalContent: total,
        typeDistribution: typeStats.reduce((acc, stat) => {
          acc[stat._id] = stat.count;
          return acc;
        }, {})
      }
    });

  } catch (error) {
    console.error('Get content error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
});

// GET /api/content/types/:type - Get content by type
router.get('/types/:type', async (req, res) => {
  try {
    const { type } = req.params;
    const { isActive = 'true', limit = 50 } = req.query;

    const query = { type };
    if (isActive !== undefined) query.isActive = isActive === 'true';

    const contents = await Content.find(query)
      .sort({ order: 1, createdAt: -1 })
      .limit(parseInt(limit));

    res.status(200).json({
      success: true,
      data: contents,
      total: contents.length
    });

  } catch (error) {
    console.error('Get content by type error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
});

// GET /api/content/:id - Get single content
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const content = await Content.findById(id);

    if (!content) {
      return res.status(404).json({
        success: false,
        message: 'Content not found'
      });
    }

    res.status(200).json({
      success: true,
      data: content
    });

  } catch (error) {
    console.error('Get content error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
});

// PUT /api/content/:id - Update content
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body, updatedAt: Date.now() };

    // Validate content type if provided
    if (updateData.type) {
      const validTypes = ['achievement', 'memory', 'dashboard_image', 'testimonial', 'service', 'blog'];
      if (!validTypes.includes(updateData.type)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid content type'
        });
      }
    }

    const updatedContent = await Content.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedContent) {
      return res.status(404).json({
        success: false,
        message: 'Content not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Content updated successfully',
      data: updatedContent
    });

  } catch (error) {
    console.error('Update content error:', error);

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
});

// PUT /api/content/:id/toggle-status - Toggle content active status
router.put('/:id/toggle-status', async (req, res) => {
  try {
    const { id } = req.params;
    const content = await Content.findById(id);

    if (!content) {
      return res.status(404).json({
        success: false,
        message: 'Content not found'
      });
    }

    content.isActive = !content.isActive;
    content.updatedAt = Date.now();
    await content.save();

    res.status(200).json({
      success: true,
      message: `Content ${content.isActive ? 'activated' : 'deactivated'} successfully`,
      data: content
    });

  } catch (error) {
    console.error('Toggle content status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
});

// DELETE /api/content/:id - Delete content
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const deletedContent = await Content.findByIdAndDelete(id);

    if (!deletedContent) {
      return res.status(404).json({
        success: false,
        message: 'Content not found'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Content deleted successfully'
    });

  } catch (error) {
    console.error('Delete content error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
});

// POST /api/content/bulk-update-order - Update order of multiple content items
router.post('/bulk-update-order', async (req, res) => {
  try {
    const { items } = req.body; // Array of { id, order }

    if (!Array.isArray(items)) {
      return res.status(400).json({
        success: false,
        message: 'Items must be an array'
      });
    }

    const bulkOps = items.map(item => ({
      updateOne: {
        filter: { _id: item.id },
        update: { order: item.order, updatedAt: Date.now() }
      }
    }));

    await Content.bulkWrite(bulkOps);

    res.status(200).json({
      success: true,
      message: 'Content order updated successfully'
    });

  } catch (error) {
    console.error('Bulk update order error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error. Please try again later.'
    });
  }
});

export default router;