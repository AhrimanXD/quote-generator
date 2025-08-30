const express = require('express');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// Data storage files
const QUOTES_FILE = path.join(__dirname, 'data', 'quotes.json');
const NOTES_FILE = path.join(__dirname, 'data', 'notes.json');

// Initialize data directory and files
async function initializeData() {
    try {
        await fs.mkdir(path.join(__dirname, 'data'), { recursive: true });
        
        // Initialize quotes file with sample data
        try {
            await fs.access(QUOTES_FILE);
        } catch {
            const defaultQuotes = [
                { id: 1, text: "The only way to do great work is to love what you do.", author: "Steve Jobs", votes: { up: 0, down: 0 } },
                { id: 2, text: "Life is what happens to you while you're busy making other plans.", author: "John Lennon", votes: { up: 0, down: 0 } },
                { id: 3, text: "The future belongs to those who believe in the beauty of their dreams.", author: "Eleanor Roosevelt", votes: { up: 0, down: 0 } },
                { id: 4, text: "It is during our darkest moments that we must focus to see the light.", author: "Aristotle", votes: { up: 0, down: 0 } },
                { id: 5, text: "The way to get started is to quit talking and begin doing.", author: "Walt Disney", votes: { up: 0, down: 0 } },
                { id: 6, text: "Don't let yesterday take up too much of today.", author: "Will Rogers", votes: { up: 0, down: 0 } },
                { id: 7, text: "You learn more from failure than from success.", author: "Unknown", votes: { up: 0, down: 0 } },
                { id: 8, text: "If you are working on something exciting that you really care about, you don't have to be pushed.", author: "Steve Jobs", votes: { up: 0, down: 0 } }
            ];
            await fs.writeFile(QUOTES_FILE, JSON.stringify(defaultQuotes, null, 2));
        }
        
        // Initialize notes file
        try {
            await fs.access(NOTES_FILE);
        } catch {
            await fs.writeFile(NOTES_FILE, JSON.stringify([], null, 2));
        }
    } catch (error) {
        console.error('Error initializing data:', error);
    }
}

// Helper functions
async function readQuotes() {
    try {
        const data = await fs.readFile(QUOTES_FILE, 'utf8');
        return JSON.parse(data);
    } catch {
        return [];
    }
}

async function writeQuotes(quotes) {
    await fs.writeFile(QUOTES_FILE, JSON.stringify(quotes, null, 2));
}

async function readNotes() {
    try {
        const data = await fs.readFile(NOTES_FILE, 'utf8');
        return JSON.parse(data);
    } catch {
        return [];
    }
}

async function writeNotes(notes) {
    await fs.writeFile(NOTES_FILE, JSON.stringify(notes, null, 2));
}

// API Routes

// Get a random quote
app.get('/api/quote/random', async (req, res) => {
    try {
        const quotes = await readQuotes();
        if (quotes.length === 0) {
            return res.status(404).json({ error: 'No quotes available' });
        }
        
        const randomIndex = Math.floor(Math.random() * quotes.length);
        const quote = quotes[randomIndex];
        
        res.json(quote);
    } catch (error) {
        res.status(500).json({ error: 'Failed to get random quote' });
    }
});

// Get all quotes
app.get('/api/quotes', async (req, res) => {
    try {
        const quotes = await readQuotes();
        res.json(quotes);
    } catch (error) {
        res.status(500).json({ error: 'Failed to get quotes' });
    }
});

// Vote on a quote
app.post('/api/quote/:id/vote', async (req, res) => {
    try {
        const { id } = req.params;
        const { type } = req.body; // 'up' or 'down'
        
        if (!['up', 'down'].includes(type)) {
            return res.status(400).json({ error: 'Invalid vote type' });
        }
        
        const quotes = await readQuotes();
        const quoteIndex = quotes.findIndex(q => q.id === parseInt(id));
        
        if (quoteIndex === -1) {
            return res.status(404).json({ error: 'Quote not found' });
        }
        
        quotes[quoteIndex].votes[type]++;
        await writeQuotes(quotes);
        
        res.json(quotes[quoteIndex]);
    } catch (error) {
        res.status(500).json({ error: 'Failed to vote on quote' });
    }
});

// Add a note to a quote
app.post('/api/quote/:id/note', async (req, res) => {
    try {
        const { id } = req.params;
        const { note } = req.body;
        
        if (!note || note.trim().length === 0) {
            return res.status(400).json({ error: 'Note cannot be empty' });
        }
        
        const notes = await readNotes();
        const newNote = {
            id: Date.now(),
            quoteId: parseInt(id),
            note: note.trim(),
            timestamp: new Date().toISOString()
        };
        
        notes.push(newNote);
        await writeNotes(notes);
        
        res.json(newNote);
    } catch (error) {
        res.status(500).json({ error: 'Failed to add note' });
    }
});

// Get notes for a specific quote
app.get('/api/quote/:id/notes', async (req, res) => {
    try {
        const { id } = req.params;
        const notes = await readNotes();
        const quoteNotes = notes.filter(note => note.quoteId === parseInt(id));
        
        res.json(quoteNotes);
    } catch (error) {
        res.status(500).json({ error: 'Failed to get notes' });
    }
});

// Get all saved quotes with notes
app.get('/api/saved-quotes', async (req, res) => {
    try {
        const quotes = await readQuotes();
        const notes = await readNotes();
        
        const quotesWithNotes = quotes.filter(quote => {
            return notes.some(note => note.quoteId === quote.id);
        }).map(quote => {
            const quoteNotes = notes.filter(note => note.quoteId === quote.id);
            return { ...quote, notes: quoteNotes };
        });
        
        res.json(quotesWithNotes);
    } catch (error) {
        res.status(500).json({ error: 'Failed to get saved quotes' });
    }
});

// Start server
async function startServer() {
    await initializeData();
    app.listen(PORT, () => {
        console.log(`🚀 Quote Generator server running on http://localhost:${PORT}`);
        console.log('📝 API endpoints:');
        console.log('  GET  /api/quote/random - Get a random quote');
        console.log('  GET  /api/quotes - Get all quotes');
        console.log('  POST /api/quote/:id/vote - Vote on a quote');
        console.log('  POST /api/quote/:id/note - Add a note to a quote');
        console.log('  GET  /api/quote/:id/notes - Get notes for a quote');
        console.log('  GET  /api/saved-quotes - Get quotes with notes');
    });
}

startServer();
