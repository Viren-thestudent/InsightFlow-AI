const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

function createToken(userId) {
    return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn: '7d' });
}

function safeUser(user) {
    return { id: user._id.toString(), name: user.name, email: user.email, createdAt: user.createdAt };
}

async function register(req, res) {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) {
            return res.status(400).json({ message: 'Name, email and password are required' });
        }
        if (password.length < 8) {
            return res.status(400).json({ message: 'Password must be at least 8 characters' });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const existingUser = await User.findOne({ email: normalizedEmail }, { includePassword: false });
        if (existingUser) {
            return res.status(409).json({ message: 'An account with this email already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 12);
        const user = await User.create({ name: name.trim(), email: normalizedEmail, password: hashedPassword });

        return res.status(201).json({ token: createToken(user._id.toString()), user: safeUser(user) });
    } catch (error) {
        if (error.code === 11000) return res.status(409).json({ message: 'An account with this email already exists' });
        return res.status(500).json({ message: 'Unable to create your account right now' });
    }
}

async function login(req, res) {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ message: 'Email and password are required' });

        const user = await User.findOne({ email: email.trim().toLowerCase() });
        const passwordMatches = user && await bcrypt.compare(password, user.password);
        if (!passwordMatches) return res.status(401).json({ message: 'Email or password is incorrect' });

        return res.json({ token: createToken(user._id.toString()), user: safeUser(user) });
    } catch (error) {
        return res.status(500).json({ message: 'Unable to log in right now' });
    }
}

function logout(req, res) {
    return res.json({ message: 'Logged out successfully' });
}

function currentUser(req, res) {
    return res.json({ user: safeUser(req.user) });
}

module.exports = { register, login, logout, currentUser };
