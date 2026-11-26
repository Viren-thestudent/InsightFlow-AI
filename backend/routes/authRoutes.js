
const express = require('express');
const prisma = require('../db/db');
const { body, validationResult } = require('express-validator');

const {
    register,
    login,
    logout,
    currentUser
} = require('../controllers/authController');

const requireAuth = require('../middlewares/authMiddleware');

const router = express.Router();

// Validation middleware
const validate = (req, res, next) => {
    const errors = validationResult(req);

    if (!errors.isEmpty()) {
        return res.status(400).json({
            message: errors.array()[0].msg
        });
    }

    next();
};

// Database connection middleware
const requireDatabase = async (req, res, next) => {
    try {
        await prisma.$queryRaw`SELECT 1`;
        return next();
    } catch (error) {
        return res.status(503).json({ message: 'Authentication service is temporarily unavailable' });
    }
};

// Register
router.post(
    '/register',
    [
        body('name')
            .trim()
            .isLength({ min: 2 })
            .withMessage('Please enter your full name'),

        body('email')
            .isEmail()
            .withMessage('Please enter a valid email'),

        body('password')
            .isLength({ min: 8 })
            .withMessage('Password must be at least 8 characters')
    ],
    validate,
    requireDatabase,
    register
);

// Login
router.post(
    '/login',
    [
        body('email')
            .isEmail()
            .withMessage('Please enter a valid email'),

        body('password')
            .notEmpty()
            .withMessage('Please enter your password')
    ],
    validate,
    requireDatabase,
    login
);

// Logout
router.post('/logout', logout);

// Current authenticated user
router.get('/me', requireAuth, currentUser);

module.exports = router;
