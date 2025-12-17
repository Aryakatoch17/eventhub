import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../utils/api';
import './EventFormPages.css';

const CreateEventPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    location: '',
    capacity: '',
    category: 'Other',
    image: null
  });

  const categories = ['Technology', 'Business', 'Arts', 'Sports', 'Education', 'Social', 'Other'];

  const handleChange = (e) => {
    if (e.target.name === 'image') {
      setFormData({
        ...formData,
        image: e.target.files[0]
      });
    } else {
      setFormData({
        ...formData,
        [e.target.name]: e.target.value
      });
    }
  };

  const enhanceDescription = async () => {
    if (!formData.title || !formData.description) {
      toast.warning('Please enter title and description first');
      return;
    }

    const enhanced = `Join us for an exciting ${formData.category.toLowerCase()} event: ${formData.title}! 

${formData.description}

This event will take place at ${formData.location || '[Location]'} on ${formData.date ? new Date(formData.date).toLocaleDateString() : '[Date]'}. 

Don't miss this opportunity to connect with like-minded individuals and enjoy a memorable experience. Limited seats available!

Reserve your spot now!`;

    setFormData({
      ...formData,
      description: enhanced
    });
    toast.success('Description enhanced!');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (new Date(formData.date) <= new Date()) {
      toast.error('Event date must be in the future');
      return;
    }

    if (parseInt(formData.capacity) < 1) {
      toast.error('Capacity must be at least 1');
      return;
    }

    setLoading(true);

    try {
      const submitData = new FormData();
      submitData.append('title', formData.title);
      submitData.append('description', formData.description);
      submitData.append('date', formData.date);
      submitData.append('location', formData.location);
      submitData.append('capacity', formData.capacity);
      submitData.append('category', formData.category);
      
      if (formData.image) {
        submitData.append('image', formData.image);
      }

      const response = await api.post('/events', submitData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      toast.success('Event created successfully!');
      navigate(`/events/${response.data.event._id}`);
    } catch (error) {
      console.error('Create event error:', error);
      toast.error(error.response?.data?.message || 'Failed to create event');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="event-form-page">
      <div className="container">
        <div className="form-container">
          <h1 className="form-title">Create New Event</h1>
          
          <form onSubmit={handleSubmit} className="event-form">
            <div className="form-group">
              <label htmlFor="title" className="form-label">Event Title *</label>
              <input
                type="text"
                id="title"
                name="title"
                value={formData.title}
                onChange={handleChange}
                className="form-input"
                placeholder="e.g., Annual Tech Conference 2024"
                required
              />
            </div>

            <div className="form-group">
              <label htmlFor="description" className="form-label">Description *</label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                className="form-textarea"
                placeholder="Tell people what your event is about..."
                rows="6"
                required
              ></textarea>
              <button
                type="button"
                onClick={enhanceDescription}
                className="btn btn-outline btn-sm mt-1"
              >
                Enhance Description
              </button>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="date" className="form-label">Date & Time *</label>
                <input
                  type="datetime-local"
                  id="date"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  className="form-input"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="capacity" className="form-label">Capacity *</label>
                <input
                  type="number"
                  id="capacity"
                  name="capacity"
                  value={formData.capacity}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="Maximum attendees"
                  min="1"
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label htmlFor="location" className="form-label">Location *</label>
                <input
                  type="text"
                  id="location"
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  className="form-input"
                  placeholder="Where will your event take place?"
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="category" className="form-label">Category</label>
                <select
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  className="form-select"
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="image" className="form-label">Event Image</label>
              <input
                type="file"
                id="image"
                name="image"
                onChange={handleChange}
                className="form-input"
                accept="image/*"
              />
              <p className="form-help">Upload an image for your event (max 5MB)</p>
            </div>

            <div className="form-actions">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="btn btn-outline"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={loading}
              >
                {loading ? 'Creating...' : 'Create Event'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default CreateEventPage;
