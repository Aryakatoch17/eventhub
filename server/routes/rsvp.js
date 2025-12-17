const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const Event = require('../models/Event');
const User = require('../models/User');
const auth = require('../middleware/auth');

/**
 * CRITICAL: RSVP System with Concurrency Control
 * 
 * This implementation uses MongoDB transactions and atomic operations
 * to prevent race conditions and ensure capacity is never exceeded.
 * 
 * Strategy:
 * 1. MongoDB Transactions: Wrap RSVP operations in a transaction for atomicity
 * 2. Findone and Update: Use atomic operations with conditions
 * 3. Document Versioning: Leverage MongoDB's optimistic concurrency control
 * 4. Retry Logic: Handle concurrent modification conflicts
 */

// @route   POST /api/rsvp/:eventId
// @desc    RSVP to an event (Join)
// @access  Private
router.post('/:eventId', auth, async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const eventId = req.params.eventId;
    const userId = req.userId;

    // Step 1: Find event with session (for transaction)
    const event = await Event.findById(eventId).session(session);

    if (!event) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Event not found' });
    }

    // Step 2: Check if event is in the past
    if (new Date(event.date) <= new Date()) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'Cannot RSVP to past events' });
    }

    // Step 3: Check if user already RSVPed
    if (event.attendees.includes(userId)) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'You have already RSVPed to this event' });
    }

    // Step 4: CRITICAL - Atomic capacity check and update
    // Use findOneAndUpdate with conditions to ensure atomicity
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        currentAttendees: { $lt: event.capacity }, // Only update if capacity available
        attendees: { $ne: userId } // Double-check user not already in attendees
      },
      {
        $push: { attendees: userId },
        $inc: { currentAttendees: 1 }
      },
      {
        new: true,
        session: session
      }
    ).populate('creator', 'name email');

    // Step 5: If update failed, event is full or user already added
    if (!updatedEvent) {
      await session.abortTransaction();
      return res.status(400).json({ 
        message: 'Event is full or you have already RSVPed. Please refresh and try again.' 
      });
    }

    // Step 6: Update user's rsvpEvents
    await User.findByIdAndUpdate(
      userId,
      { $addToSet: { rsvpEvents: eventId } }, // addToSet prevents duplicates
      { session: session }
    );

    // Commit transaction
    await session.commitTransaction();

    res.json({
      message: 'RSVP successful',
      event: updatedEvent
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('RSVP error:', error);
    
    if (error.name === 'VersionError') {
      // Handle concurrent modification
      return res.status(409).json({ 
        message: 'Conflict detected. Please refresh and try again.' 
      });
    }
    
    res.status(500).json({ message: 'Error processing RSVP' });
  } finally {
    session.endSession();
  }
});

// @route   DELETE /api/rsvp/:eventId
// @desc    Cancel RSVP (Leave event)
// @access  Private
router.delete('/:eventId', auth, async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const eventId = req.params.eventId;
    const userId = req.userId;

    // Step 1: Find event
    const event = await Event.findById(eventId).session(session);

    if (!event) {
      await session.abortTransaction();
      return res.status(404).json({ message: 'Event not found' });
    }

    // Step 2: Check if user has RSVPed
    if (!event.attendees.includes(userId)) {
      await session.abortTransaction();
      return res.status(400).json({ message: 'You have not RSVPed to this event' });
    }

    // Step 3: Atomic removal operation
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        attendees: userId // Only update if user is in attendees
      },
      {
        $pull: { attendees: userId },
        $inc: { currentAttendees: -1 }
      },
      {
        new: true,
        session: session
      }
    ).populate('creator', 'name email');

    if (!updatedEvent) {
      await session.abortTransaction();
      return res.status(400).json({ 
        message: 'Could not cancel RSVP. Please refresh and try again.' 
      });
    }

    // Step 4: Update user's rsvpEvents
    await User.findByIdAndUpdate(
      userId,
      { $pull: { rsvpEvents: eventId } },
      { session: session }
    );

    // Commit transaction
    await session.commitTransaction();

    res.json({
      message: 'RSVP cancelled successfully',
      event: updatedEvent
    });
  } catch (error) {
    await session.abortTransaction();
    console.error('Cancel RSVP error:', error);
    
    if (error.name === 'VersionError') {
      return res.status(409).json({ 
        message: 'Conflict detected. Please refresh and try again.' 
      });
    }
    
    res.status(500).json({ message: 'Error cancelling RSVP' });
  } finally {
    session.endSession();
  }
});

// @route   GET /api/rsvp/my-events
// @desc    Get user's RSVPed events
// @access  Private
router.get('/my-events', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .populate({
        path: 'rsvpEvents',
        populate: { path: 'creator', select: 'name email' }
      });

    res.json(user.rsvpEvents || []);
  } catch (error) {
    console.error('Get my events error:', error);
    res.status(500).json({ message: 'Error fetching your events' });
  }
});

// @route   GET /api/rsvp/my-created-events
// @desc    Get user's created events
// @access  Private
router.get('/my-created-events', auth, async (req, res) => {
  try {
    const user = await User.findById(req.userId)
      .populate({
        path: 'createdEvents',
        populate: { path: 'creator', select: 'name email' }
      });

    res.json(user.createdEvents || []);
  } catch (error) {
    console.error('Get my created events error:', error);
    res.status(500).json({ message: 'Error fetching your created events' });
  }
});

// @route   GET /api/rsvp/check/:eventId
// @desc    Check if user has RSVPed to an event
// @access  Private
router.get('/check/:eventId', auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.eventId);
    
    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    const hasRSVPed = event.attendees.includes(req.userId);
    const isCreator = event.creator.toString() === req.userId;
    const isFull = event.currentAttendees >= event.capacity;

    res.json({
      hasRSVPed,
      isCreator,
      isFull,
      currentAttendees: event.currentAttendees,
      capacity: event.capacity
    });
  } catch (error) {
    console.error('Check RSVP error:', error);
    res.status(500).json({ message: 'Error checking RSVP status' });
  }
});

module.exports = router;
