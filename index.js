// =======================
// Import Packages
// =======================
import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from "cookie-parser";

// =======================
// Custom Modules
// =======================
import conn from './config/dbConfig.js'; // MongoDB connection function
import contactRoutes from './routes/contactRoutes.js'; // Contact routes
import appointmentRoutes from './routes/appointmentRoutes.js'; // Appointment routes
import feedbackRoutes from './routes/feedbackRoutes.js'; // Feedback routes
import contentRoutes from './routes/contentRoutes.js'; // Content routes

// =======================
// Middleware Setup
// =======================
dotenv.config(); // Load environment variables from .env
const app = express();
const PORT = process.env.PORT || 4010;

// Parse incoming JSON requests
app.use(express.json());

// Parse cookies from client
app.use(cookieParser());

// Enable CORS (Cross-Origin Resource Sharing)
app.use(cors({
  origin: process.env.FRONTEND_URL,   // Frontend URL from .env file
  credentials: true,                  // Allow credentials (cookies, headers)
  methods: ["GET", "POST", "PUT", "DELETE" , "PATCH"], // Allowed HTTP methods
  allowedHeaders: ["Content-Type", "Authorization"]    // Allowed headers
}));

// =======================
// Routes
// =======================

// Test route (check if API is working)
app.get('/', (req, res) => {
  res.send('API is Running');
});

// API Routes
app.use('/api/contact', contactRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/content', contentRoutes);


// =======================
// Error Handling Middleware
// =======================
app.use((err, req, res, next) => {
  console.error(err.stack); // Print error in console
  res.status(500).json({ message: "Something went wrong!" });
});


// =======================
// Database Connection
// =======================
conn()
  .then(() => console.log('MongoDB Connected Successfully'))
  .catch(err => console.error('MongoDB Connection Error:', err));


// =======================
// Start Server
// =======================
app.listen(PORT, () => {
  console.log(`Server is running at: http://localhost:${PORT}`);
});
