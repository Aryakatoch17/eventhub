import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import EventCard from '../components/EventCard';
import './DashboardPage.css';

const DashboardPage = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('attending');
  const [attendingEvents, setAttendingEvents] = useState([]);
  const [createdEvents, setCreatedEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserEvents();
  }, []);

  const fetchUserEvents = async () => {
    try {
      setLoading(true);
      const [attendingRes, createdRes] = await Promise.all([
        api.get('/rsvp/my-events'),
        api.get('/rsvp/my-created-events')
      ]);
      
      setAttendingEvents(attendingRes.data);
      setCreatedEvents(createdRes.data);
    } catch (error) {
      console.error('Error fetching user events:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderEvents = (events, emptyMessage) => {
    if (loading) {
      return (
        <div className="flex-center" style={{ minHeight: '300px' }}>
          <div className="spinner"></div>
        </div>
      );
    }

    if (events.length === 0) {
      return (
        <div className="empty-dashboard">
          <h3>{emptyMessage}</h3>
          <Link to="/" className="btn btn-primary mt-2">
            Browse Events
          </Link>
        </div>
      );
    }

    return (
      <div className="dashboard-grid">
        {events.map((event) => (
          <EventCard key={event._id} event={event} />
        ))}
      </div>
    );
  };

  return (
    <div className="dashboard-page">
      <div className="container">
        <div className="dashboard-header">
          <div>
            <h1 className="dashboard-title">My Events</h1>
            <p className="dashboard-subtitle">
              Hey {user?.name}, manage your events here
            </p>
          </div>
          <Link to="/create-event" className="btn btn-primary">
            Create Event
          </Link>
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon" style={{ backgroundColor: 'rgba(79, 70, 229, 0.1)' }}>
              <span style={{ color: 'var(--primary-color)' }}>📅</span>
            </div>
            <div className="stat-info">
              <div className="stat-label">Attending</div>
              <div className="stat-value">{attendingEvents.length}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ backgroundColor: 'rgba(16, 185, 129, 0.1)' }}>
              <span style={{ color: 'var(--secondary-color)' }}>✨</span>
            </div>
            <div className="stat-info">
              <div className="stat-label">Created</div>
              <div className="stat-value">{createdEvents.length}</div>
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-icon" style={{ backgroundColor: 'rgba(245, 158, 11, 0.1)' }}>
              <span style={{ color: 'var(--warning-color)' }}>👥</span>
            </div>
            <div className="stat-info">
              <div className="stat-label">Total Attendees</div>
              <div className="stat-value">
                {createdEvents.reduce((sum, event) => sum + event.currentAttendees, 0)}
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-tabs">
          <button
            className={`tab-button ${activeTab === 'attending' ? 'active' : ''}`}
            onClick={() => setActiveTab('attending')}
          >
            Attending ({attendingEvents.length})
          </button>
          <button
            className={`tab-button ${activeTab === 'created' ? 'active' : ''}`}
            onClick={() => setActiveTab('created')}
          >
            My Events ({createdEvents.length})
          </button>
        </div>

        <div className="tab-content">
          {activeTab === 'attending' && renderEvents(
            attendingEvents,
            "No events yet. Start exploring!"
          )}
          {activeTab === 'created' && renderEvents(
            createdEvents,
            "You haven't created any events"
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
