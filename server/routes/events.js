const express = require('express');
const router = express.Router();
const { body, validationResult } = require('express-validator');
const Event = require('../models/Event');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { upload, cloudinary } = require('../config/cloudinary');

// Validation middleware
const eventValidation = [
  body('title').trim().notEmpty().withMessage('Title is required'),
  body('description').trim().notEmpty().withMessage('Description is required'),
  body('date').isISO8601().withMessage('Valid date is required'),
  body('location').trim().notEmpty().withMessage('Location is required'),
  body('capacity').isInt({ min: 1 }).withMessage('Capacity must be at least 1')
];

// @route   GET /api/events
// @desc    Get all events with optional filters
// @access  Public
router.get('/', async (req, res) => {
  try {
    const { search, category, startDate, endDate, sort } = req.query;
    
    let query = {};

    // Search filter (text search on title and description)
    if (search) {
      query.$text = { $search: search };
    }

    // Category filter
    if (category && category !== 'All') {
      query.category = category;
    }

    // Date range filter
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = new Date(startDate);
      if (endDate) query.date.$lte = new Date(endDate);
    }

    // Only show future events by default
    if (!startDate) {
      query.date = { ...query.date, $gte: new Date() };
    }

    // Sort options
    let sortOption = { date: 1 }; // Default: earliest first
    if (sort === 'date-desc') sortOption = { date: -1 };
    if (sort === 'popular') sortOption = { currentAttendees: -1 };
    if (sort === 'newest') sortOption = { createdAt: -1 };

    const events = await Event.find(query)
      .populate('creator', 'name email')
      .sort(sortOption)
      .lean();

    res.json(events);
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ message: 'Error fetching events' });
  }
});

// @route   GET /api/events/:id
// @desc    Get single event by ID
// @access  Public
router.get('/:id', async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('creator', 'name email')
      .populate('attendees', 'name email');

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    res.json(event);
  } catch (error) {
    console.error('Get event error:', error);
    if (error.kind === 'ObjectId') {
      return res.status(404).json({ message: 'Event not found' });
    }
    res.status(500).json({ message: 'Error fetching event' });
  }
});

// @route   POST /api/events
// @desc    Create a new event
// @access  Private
router.post('/', auth, upload.single('image'), eventValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, date, location, capacity, category } = req.body;

    // Validate date is in the future
    if (new Date(date) <= new Date()) {
      return res.status(400).json({ message: 'Event date must be in the future' });
    }

    const eventData = {
      title,
      description,
      date,
      location,
      capacity: parseInt(capacity),
      category: category || 'Other',
      creator: req.userId,
      currentAttendees: 0,
      attendees: []
    };

    // Add image if uploaded
    if (req.file) {
      eventData.image = {
        url: req.file.path,
        publicId: req.file.filename
      };
    }

    const event = new Event(eventData);
    await event.save();

    // Add event to user's createdEvents
    await User.findByIdAndUpdate(req.userId, {
      $push: { createdEvents: event._id }
    });

    await event.populate('creator', 'name email');

    res.status(201).json({
      message: 'Event created successfully',
      event
    });
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ message: 'Error creating event' });
  }
});

// @route   PUT /api/events/:id
// @desc    Update an event
// @access  Private (only event creator)
router.put('/:id', auth, upload.single('image'), eventValidation, async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if user is the event creator
    if (event.creator.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized to update this event' });
    }

    const { title, description, date, location, capacity, category } = req.body;

    // Validate new capacity isn't less than current attendees
    if (parseInt(capacity) < event.currentAttendees) {
      return res.status(400).json({ 
        message: `Cannot reduce capacity below current attendees (${event.currentAttendees})` 
      });
    }

    // Validate date is in the future
    if (new Date(date) <= new Date()) {
      return res.status(400).json({ message: 'Event date must be in the future' });
    }

    // Update fields
    event.title = title;
    event.description = description;
    event.date = date;
    event.location = location;
    event.capacity = parseInt(capacity);
    event.category = category || event.category;

    // Update image if new one uploaded
    if (req.file) {
      // Delete old image from Cloudinary if exists
      if (event.image.publicId) {
        try {
          await cloudinary.uploader.destroy(event.image.publicId);
        } catch (err) {
          console.error('Error deleting old image:', err);
        }
      }
      event.image = {
        url: req.file.path,
        publicId: req.file.filename
      };
    }

    await event.save();
    await event.populate('creator', 'name email');

    res.json({
      message: 'Event updated successfully',
      event
    });
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({ message: 'Error updating event' });
  }
});

// @route   DELETE /api/events/:id
// @desc    Delete an event
// @access  Private (only event creator)
router.delete('/:id', auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if user is the event creator
    if (event.creator.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized to delete this event' });
    }

    // Delete image from Cloudinary if exists
    if (event.image.publicId) {
      try {
        await cloudinary.uploader.destroy(event.image.publicId);
      } catch (err) {
        console.error('Error deleting image:', err);
      }
    }

    // Remove event from all users' rsvpEvents and createdEvents
    await User.updateMany(
      { $or: [{ rsvpEvents: event._id }, { createdEvents: event._id }] },
      { $pull: { rsvpEvents: event._id, createdEvents: event._id } }
    );

    await Event.findByIdAndDelete(req.params.id);

    res.json({ message: 'Event deleted successfully' });
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({ message: 'Error deleting event' });
  }
});

// @route   POST /api/events/:id/generate-description
// @desc    Generate AI description for event using Google Gemini (bonus feature)
// @access  Private
router.post('/:id/generate-description', auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    // Check if user is the event creator
    if (event.creator.toString() !== req.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }

    let enhancedDescription;

    // Try to use Gemini API if available
    if (process.env.GEMINI_API_KEY) {
      try {
        const { GoogleGenerativeAI } = require('@google/generative-ai');
        const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
        const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

        const prompt = `Enhance this event description to make it more engaging and professional. Keep it concise (3-4 paragraphs).

Event Title: ${event.title}
Category: ${event.category}
Current Description: ${event.description}
Location: ${event.location}
Date: ${new Date(event.date).toLocaleDateString()}
Capacity: ${event.capacity} attendees

Create an engaging description that:
1. Opens with an exciting hook
2. Expands on the event details
3. Highlights what attendees will experience
4. Ends with a call-to-action
5. Maintains a professional yet enthusiastic tone`;

        const result = await model.generateContent(prompt);
        const response = await result.response;
        enhancedDescription = response.text();
      } catch (apiError) {
        console.error('Gemini API error:', apiError);
        // Fall back to template if API fails
        enhancedDescription = generateTemplateDescription(event);
      }
    } else {
      // Use template if no API key
      enhancedDescription = generateTemplateDescription(event);
    }

    event.description = enhancedDescription;
    await event.save();

    res.json({
      message: 'Description enhanced successfully',
      description: enhancedDescription
    });
  } catch (error) {
    console.error('Generate description error:', error);
    res.status(500).json({ message: 'Error generating description' });
  }
});

// Helper function for template-based description
function generateTemplateDescription(event) {
  return `Join us for an exciting ${event.category.toLowerCase()} event: ${event.title}! 

${event.description}

This event will take place at ${event.location} on ${new Date(event.date).toLocaleDateString()}. 

Don't miss this opportunity to connect with like-minded individuals and enjoy a memorable experience. Limited seats available - only ${event.capacity} spots!

Reserve your spot now!`;
}

module.exports = router;
