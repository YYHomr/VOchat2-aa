require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const path = require('path');
const mongoose = require('mongoose');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'voai-admin-2026';
const MONGODB_URI = process.env.MONGODB_URI;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// MongoDB Connection
let isConnected = false;
if (MONGODB_URI) {
    mongoose.connect(MONGODB_URI)
        .then(() => {
            console.log('Connected to MongoDB');
            isConnected = true;
        })
        .catch(err => {
            console.error('MongoDB connection error:', err);
            isConnected = false;
        });
} else {
    console.warn('MONGODB_URI not found. Data will not be saved permanently.');
}

// Schemas
const individualSchema = new mongoose.Schema({
    fullName: String,
    email: String,
    reason: String,
    source: String,
    timestamp: { type: Date, default: Date.now }
});

const businessSchema = new mongoose.Schema({
    fullName: String,
    email: String,
    businessName: String,
    teamSize: String,
    country: String,
    website: String,
    reason: String,
    source: String,
    timestamp: { type: Date, default: Date.now }
});

const Individual = mongoose.model('Individual', individualSchema);
const Business = mongoose.model('Business', businessSchema);

// API Routes
app.post('/api/waitlist/individual', async (req, res) => {
    try {
        const { fullName, email, reason, source } = req.body;
        if (!fullName || !email || !reason || !source) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        if (!isConnected) {
            console.error('Database not connected. Cannot save individual entry.');
            return res.status(503).json({ error: 'Database connection unavailable. Please try again later.' });
        }

        const entry = new Individual({ fullName, email, reason, source });
        await entry.save();
        res.status(201).json({ message: 'Successfully joined the waitlist!' });
    } catch (err) {
        console.error('Error saving individual entry:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

app.post('/api/waitlist/business', async (req, res) => {
    try {
        const { fullName, email, reason, source, businessName, teamSize, country, website } = req.body;
        if (!fullName || !email || !reason || !source || !businessName || !teamSize || !country || !website) {
            return res.status(400).json({ error: 'All fields are required' });
        }

        if (!isConnected) {
            console.error('Database not connected. Cannot save business entry.');
            return res.status(503).json({ error: 'Database connection unavailable. Please try again later.' });
        }

        const entry = new Business({ fullName, email, reason, source, businessName, teamSize, country, website });
        await entry.save();
        res.status(201).json({ message: 'Business waitlist entry received!' });
    } catch (err) {
        console.error('Error saving business entry:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// Admin API
app.post('/api/admin/login', (req, res) => {
    const { password } = req.body;
    if (password === ADMIN_PASSWORD) {
        return res.json({ success: true });
    }
    res.status(401).json({ error: 'Invalid password' });
});

app.get('/api/admin/data', async (req, res) => {
    const password = req.headers['x-admin-password'];
    if (password === ADMIN_PASSWORD) {
        if (!isConnected) {
            return res.status(503).json({ error: 'Database connection unavailable' });
        }
        const individual = await Individual.find().sort({ timestamp: -1 });
        const business = await Business.find().sort({ timestamp: -1 });
        return res.json({ individual, business });
    }
    res.status(401).json({ error: 'Unauthorized' });
});

app.get('/admin', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'admin.html'));
});

app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`Server is running on port ${PORT}`);
});

module.exports = app;
