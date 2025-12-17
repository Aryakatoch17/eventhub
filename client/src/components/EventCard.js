import React from 'react';
import { Link } from 'react-router-dom';
import './EventCard.css';

const EventCard = ({ event }) => {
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

  const isFull = event.currentAttendees >= event.capacity;
  const percentage = (event.currentAttendees / event.capacity) * 100;

  return (
    <div className="event-card">
      {event.image?.url && (
        <div className="event-card-image">
          <img src={event.image.url} alt={event.title} />
        </div>
      )}
      
      <div className="event-card-content">
        <div className="event-card-header">
          <span className={`badge ${isFull ? 'badge-danger' : 'badge-success'}`}>
            {isFull ? 'Full' : 'Available'}
          </span>
          <span className="badge badge-primary">{event.category}</span>
        </div>

        <h3 className="event-card-title">{event.title}</h3>
        
        <p className="event-card-description">
          {event.description.length > 120 
            ? `${event.description.substring(0, 120)}...` 
            : event.description}
        </p>

        <div className="event-card-details">
          <div className="event-detail">
            <span className="icon">📅</span>
            <span>{formatDate(event.date)}</span>
          </div>
          <div className="event-detail">
            <span className="icon">📍</span>
            <span>{event.location}</span>
          </div>
          <div className="event-detail">
            <span className="icon">👥</span>
            <span>{event.currentAttendees} / {event.capacity} attendees</span>
          </div>
        </div>

        <div className="event-card-progress">
          <div className="progress-bar">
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

        <div className="event-card-footer">
          <Link to={`/events/${event._id}`} className="btn btn-primary btn-sm">
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
};

export default EventCard;
