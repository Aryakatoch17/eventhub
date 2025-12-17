import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { toast } from 'react-toastify';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import './EventDetailPage.css';

const EventDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [event, setEvent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [rsvpStatus, setRsvpStatus] = useState({
    hasRSVPed: false,
    isCreator: false,
    isFull: false
  });
  const [rsvpLoading, setRsvpLoading] = useState(false);

  const fetchEvent = async () => {
    try {
      const response = await api.get(`/events/${id}`);
      setEvent(response.data);
    } catch (error) {
      console.error('Error fetching event:', error);
      toast.error('Failed to load event');
      navigate('/');
    } finally {
      setLoading(false);
    }
  };

  const checkRSVPStatus = async () => {
    try {
      const response = await api.get(`/rsvp/check/${id}`);
      setRsvpStatus(response.data);
    } catch (error) {
      console.error('Error checking RSVP status:', error);
    }
  };

  useEffect(() => {
    fetchEvent();
    if (isAuthenticated) {
      checkRSVPStatus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isAuthenticated]);

  const handleRSVP = async () => {
    if (!isAuthenticated) {
      toast.info('Please login to RSVP');
      navigate('/login');
      return;
    }

    setRsvpLoading(true);

    try {
      if (rsvpStatus.hasRSVPed) {
        // Cancel RSVP
        await api.delete(`/rsvp/${id}`);
        toast.success('RSVP cancelled successfully');
        setRsvpStatus({ ...rsvpStatus, hasRSVPed: false });
      } else {
        // Make RSVP
        await api.post(`/rsvp/${id}`);
        toast.success('RSVP successful!');
        setRsvpStatus({ ...rsvpStatus, hasRSVPed: true });
      }
      fetchEvent(); // Refresh event data
    } catch (error) {
      console.error('RSVP error:', error);
      toast.error(error.response?.data?.message || 'Failed to process RSVP');
    } finally {
      setRsvpLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Are you sure you want to delete this event?')) {
      return;
    }

    try {
      await api.delete(`/events/${id}`);
      toast.success('Event deleted successfully');
      navigate('/dashboard');
    } catch (error) {
      console.error('Delete error:', error);
      toast.error('Failed to delete event');
    }
  };

  const formatDate = (dateString) => {
    const options = { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    };
    return new Date(dateString).toLocaleDateString('en-US', options);
  };

  if (loading) {
    return (
      <div className="flex-center" style={{ minHeight: '50vh' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  if (!event) {
    return null;
  }

  const isFull = event.currentAttendees >= event.capacity;
  const percentage = (event.currentAttendees / event.capacity) * 100;

  return (
    <div className="event-detail-page">
      <div className="container">
        <div className="event-detail-container">
          {/* Event Image */}
          {event.image?.url && (
            <div className="event-detail-image">
              <img src={event.image.url} alt={event.title} />
            </div>
          )}

          {/* Event Content */}
          <div className="event-detail-content">
            <div className="event-detail-header">
              <div className="event-badges">
                <span className={`badge ${isFull ? 'badge-danger' : 'badge-success'}`}>
                  {isFull ? 'Event Full' : 'Spots Available'}
                </span>
                <span className="badge badge-primary">{event.category}</span>
              </div>

              {/* Action Buttons (Edit/Delete for creator) */}
              {rsvpStatus.isCreator && (
                <div className="creator-actions">
                  <Link to={`/edit-event/${event._id}`} className="btn btn-outline btn-sm">
                    ✏️ Edit
                  </Link>
                  <button onClick={handleDelete} className="btn btn-danger btn-sm">
                    🗑️ Delete
                  </button>
                </div>
              )}
            </div>

            <h1 className="event-detail-title">{event.title}</h1>

            <div className="event-meta">
              <div className="meta-item">
                <span className="meta-icon">👤</span>
                <span>Organized by <strong>{event.creator.name}</strong></span>
              </div>
            </div>

            <div className="event-info-grid">
              <div className="info-card">
                <span className="info-icon">📅</span>
                <div>
                  <div className="info-label">Date & Time</div>
                  <div className="info-value">{formatDate(event.date)}</div>
                </div>
              </div>

              <div className="info-card">
                <span className="info-icon">📍</span>
                <div>
                  <div className="info-label">Location</div>
                  <div className="info-value">{event.location}</div>
                </div>
              </div>

              <div className="info-card">
                <span className="info-icon">👥</span>
                <div>
                  <div className="info-label">Attendees</div>
                  <div className="info-value">
                    {event.currentAttendees} / {event.capacity}
                  </div>
                </div>
              </div>
            </div>

            {/* Capacity Progress Bar */}
            <div className="capacity-section">
              <div className="capacity-header">
                <span>Event Capacity</span>
                <span className="capacity-percentage">{Math.round(percentage)}%</span>
              </div>
              <div className="progress-bar-large">
                <div 
                  className="progress-fill" 
                  style={{ 
                    width: `${percentage}%`,
                    backgroundColor: percentage >= 100 ? 'var(--danger-color)' : 
                                   percentage >= 75 ? 'var(--warning-color)' : 
                                   'var(--secondary-color)'
                  }}
                ></div>
              </div>
            </div>

            {/* Description */}
            <div className="event-description">
              <h2>About This Event</h2>
              <p>{event.description}</p>
            </div>

            {/* RSVP Button */}
            {!rsvpStatus.isCreator && (
              <div className="rsvp-section">
                {rsvpStatus.hasRSVPed ? (
                  <button
                    onClick={handleRSVP}
                    className="btn btn-danger btn-lg"
                    disabled={rsvpLoading}
                  >
                    {rsvpLoading ? 'Processing...' : '❌ Cancel RSVP'}
                  </button>
                ) : (
                  <button
                    onClick={handleRSVP}
                    className="btn btn-primary btn-lg"
                    disabled={rsvpLoading || isFull}
                  >
                    {rsvpLoading ? 'Processing...' : isFull ? '❌ Event Full' : '✓ RSVP to Event'}
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default EventDetailPage;
