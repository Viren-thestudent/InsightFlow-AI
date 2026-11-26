
require('dotenv').config();

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');

const { connectToDb } = require('./db/db');

const app = express();

// Server configuration
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// API Routes
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/health', require('./routes/healthRoutes'));
app.use('/api/datasets', require('./routes/datasetRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));

// Root API route
app.get('/', (req, res) => {
    res.status(200).json({
        success: true,
        service: 'InsightFlow-AI API',
        status: 'running',
        message: 'Welcome to InsightFlow-AI Backend'
    });
});

// Start server after successful database connection
const startServer = async () => {
    try {
        await connectToDb();

        app.listen(PORT, () => {
            console.log('-----------------------------------');
            console.log('InsightFlow-AI Backend Started');
            console.log(`Server: http://localhost:${PORT}`);
            console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
            console.log('PostgreSQL: Connected through Prisma');
            console.log('-----------------------------------');
        });

    } catch (error) {
        console.error('Backend startup failed:', error.message);
        process.exit(1);
    }
};

startServer();
