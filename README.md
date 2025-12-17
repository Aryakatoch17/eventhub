# EventHub - Event Management Platform

A full-stack MERN application for creating and managing events with RSVP functionality.

🔗 **Live Demo**: [Coming Soon]  
📦 **Repository**: [GitHub Link]

---

## Features

### Core Functionality

**Authentication**
- User registration and login with JWT
- Secure password hashing with bcrypt
- Protected routes for authenticated users

**Event Management**
- Create events with title, description, date, location, capacity, and images
- Edit and delete your own events
- Browse all upcoming events
- Search and filter by category
- Sort by date or popularity

**RSVP System**
- Join events with available capacity
- Cancel RSVPs anytime
- Real-time capacity tracking
- Concurrent booking protection using MongoDB transactions
- Prevents overbooking when multiple users RSVP simultaneously

**User Dashboard**
- View events you're attending
- Manage events you've created
- Track attendee statistics

**Responsive Design**
- Works on desktop, tablet, and mobile
- Mobile-first approach with adaptive layouts

### Additional Features

- AI-powered description enhancement using Google Gemini
- Image uploads with Cloudinary
- Real-time capacity indicators
- Toast notifications for user feedback

---

## Tech Stack

**Frontend**
- React.js 18.2.0
- React Router 6.21.0
- Axios for API calls
- CSS3 with responsive design

**Backend**
- Node.js with Express.js 4.18.2
- MongoDB with Mongoose 8.0.3
- JWT authentication
- Multer + Cloudinary for image uploads

**Security & Performance**
- Helmet for HTTP security headers
- CORS configuration
- Rate limiting
- Input validation with express-validator
- MongoDB transactions for RSVP concurrency

---

## Prerequisites

- Node.js (v14 or higher)
- MongoDB Atlas account
- Cloudinary account (for image uploads)
- Google Gemini API key (optional, for AI features)

---

## Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd Assignment_intern
```

2. **Install dependencies**
```bash
npm install
cd server && npm install
cd ../client && npm install
```

3. **Configure environment variables**

Create `server/.env`:
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
GEMINI_API_KEY=your_gemini_api_key
```

Create `client/.env`:
```env
REACT_APP_API_URL=http://localhost:5000/api
```

4. **Run the application**
```bash
# From root directory
npm run dev
```

The backend will run on `http://localhost:5000` and the frontend on `http://localhost:3000`.

---

## RSVP Concurrency Solution

One of the critical requirements was handling race conditions when multiple users try to RSVP to an event simultaneously.

### The Problem

When multiple users click RSVP at the same time for an event with limited capacity (e.g., 1 spot left), the application needs to ensure:
- Only the exact number of allowed attendees can RSVP
- No overbooking occurs
- Each user can only RSVP once

### The Solution

We use **MongoDB transactions** with atomic operations:

```javascript
const session = await mongoose.startSession();
session.startTransaction();

const updatedEvent = await Event.findOneAndUpdate(
  {
    _id: eventId,
    currentAttendees: { $lt: event.capacity },  // Check capacity
    attendees: { $ne: userId }                  // Check not already attending
  },
  {
    $push: { attendees: userId },
    $inc: { currentAttendees: 1 }
  },
  { new: true, session }
);

if (!updatedEvent) {
  await session.abortTransaction();
  return res.status(400).json({ message: 'Event is full or already registered' });
}

await session.commitTransaction();
```

**How it works:**
1. MongoDB transactions provide ACID guarantees
2. `findOneAndUpdate` with conditions ensures atomic read-modify-write
3. If the event is full or user already registered, the update fails
4. Transaction rollback on failure prevents partial updates
5. Only one user succeeds when multiple requests arrive simultaneously

This approach eliminates race conditions without application-level locking.

---

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)

### Events
- `GET /api/events` - Get all events (with search, filter, sort)
- `GET /api/events/:id` - Get single event
- `POST /api/events` - Create event (protected)
- `PUT /api/events/:id` - Update event (protected, owner only)
- `DELETE /api/events/:id` - Delete event (protected, owner only)
- `POST /api/events/:id/generate-description` - AI enhance description

### RSVP
- `POST /api/rsvp/:eventId` - RSVP to event (protected)
- `DELETE /api/rsvp/:eventId` - Cancel RSVP (protected)
- `GET /api/rsvp/my-events` - Get user's RSVPed events (protected)
- `GET /api/rsvp/my-created-events` - Get user's created events (protected)
- `GET /api/rsvp/check/:eventId` - Check if user has RSVPed (protected)

---

## Deployment

### Backend (Render/Railway)

1. Create a new web service
2. Connect your GitHub repository
3. Set build command: `cd server && npm install`
4. Set start command: `cd server && npm start`
5. Add environment variables from `server/.env`
6. Deploy

### Frontend (Vercel/Netlify)

1. Create a new site from Git
2. Set base directory: `client`
3. Set build command: `npm run build`
4. Set publish directory: `build`
5. Add environment variable: `REACT_APP_API_URL=<your-backend-url>/api`
6. Deploy

### Database

- Use MongoDB Atlas free tier (512MB)
- Whitelist all IPs (0.0.0.0/0) for deployment
- Use strong connection string password

---

## Project Structure

```
Assignment_intern/
├── server/                 # Backend Node.js/Express
│   ├── config/            # Configuration files
│   ├── middleware/        # Custom middleware (auth)
│   ├── models/           # Mongoose models
│   ├── routes/           # API routes
│   └── server.js         # Entry point
├── client/               # Frontend React
│   ├── public/          # Static files
│   └── src/
│       ├── components/  # Reusable components
│       ├── context/     # React Context (Auth)
│       ├── pages/       # Page components
│       ├── utils/       # Utilities (API client)
│       └── App.js       # Main app component
└── package.json         # Root scripts
```

---

## Development Notes

**Common Issues:**
- MongoDB connection errors: Check MONGODB_URI and network access
- Image upload fails: Verify Cloudinary credentials
- CORS errors: Ensure correct API URL in client .env

**Testing Concurrency:**
1. Create an event with capacity of 1
2. Open two browser windows
3. Have both users click RSVP simultaneously
4. Only one should succeed

---

## License

MIT License - feel free to use this project for learning or portfolio purposes.

---

## Author

Built as part of a MERN stack assessment project.
