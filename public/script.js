// Global state
let currentQuote = null;

// DOM elements
const elements = {
    homeTab: document.getElementById('homeTab'),
    savedTab: document.getElementById('savedTab'),
    homeContent: document.getElementById('homeContent'),
    savedContent: document.getElementById('savedContent'),
    quoteText: document.getElementById('quoteText'),
    quoteAuthor: document.getElementById('quoteAuthor'),
    quoteActions: document.getElementById('quoteActions'),
    newQuoteBtn: document.getElementById('newQuoteBtn'),
    upvoteBtn: document.getElementById('upvoteBtn'),
    downvoteBtn: document.getElementById('downvoteBtn'),
    upvoteCount: document.getElementById('upvoteCount'),
    downvoteCount: document.getElementById('downvoteCount'),
    noteSection: document.getElementById('noteSection'),
    noteInput: document.getElementById('noteInput'),
    saveNoteBtn: document.getElementById('saveNoteBtn'),
    savedQuotesList: document.getElementById('savedQuotesList'),
    notification: document.getElementById('notification')
};

// API functions
async function fetchRandomQuote() {
    try {
        const response = await fetch('/api/quote/random');
        if (!response.ok) throw new Error('Failed to fetch quote');
        return await response.json();
    } catch (error) {
        console.error('Error fetching quote:', error);
        showNotification('Failed to load quote', 'error');
        return null;
    }
}

async function voteOnQuote(quoteId, voteType) {
    try {
        const response = await fetch(`/api/quote/${quoteId}/vote`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ type: voteType })
        });
        if (!response.ok) throw new Error('Failed to vote');
        return await response.json();
    } catch (error) {
        console.error('Error voting:', error);
        showNotification('Failed to vote', 'error');
        return null;
    }
}

async function saveNote(quoteId, noteText) {
    try {
        const response = await fetch(`/api/quote/${quoteId}/note`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ note: noteText })
        });
        if (!response.ok) throw new Error('Failed to save note');
        return await response.json();
    } catch (error) {
        console.error('Error saving note:', error);
        showNotification('Failed to save note', 'error');
        return null;
    }
}

async function fetchSavedQuotes() {
    try {
        const response = await fetch('/api/saved-quotes');
        if (!response.ok) throw new Error('Failed to fetch saved quotes');
        return await response.json();
    } catch (error) {
        console.error('Error fetching saved quotes:', error);
        showNotification('Failed to load saved quotes', 'error');
        return [];
    }
}

// UI functions
function displayQuote(quote) {
    currentQuote = quote;
    elements.quoteText.textContent = `"${quote.text}"`;
    elements.quoteAuthor.textContent = `— ${quote.author}`;
    elements.upvoteCount.textContent = quote.votes.up;
    elements.downvoteCount.textContent = quote.votes.down;
    elements.quoteActions.style.display = 'block';
    elements.noteSection.style.display = 'block';
    elements.noteInput.value = '';
}

function showNotification(message, type = 'success') {
    elements.notification.textContent = message;
    elements.notification.className = `notification ${type}`;
    elements.notification.classList.add('show');
    
    setTimeout(() => {
        elements.notification.classList.remove('show');
    }, 3000);
}

function setButtonLoading(button, isLoading) {
    if (isLoading) {
        button.disabled = true;
        const originalContent = button.innerHTML;
        button.dataset.originalContent = originalContent;
        button.innerHTML = '<div class="loading"></div>';
    } else {
        button.disabled = false;
        button.innerHTML = button.dataset.originalContent || button.innerHTML;
    }
}

async function loadNewQuote() {
    setButtonLoading(elements.newQuoteBtn, true);
    
    const quote = await fetchRandomQuote();
    if (quote) {
        displayQuote(quote);
    }
    
    setButtonLoading(elements.newQuoteBtn, false);
}

async function handleVote(voteType) {
    if (!currentQuote) return;
    
    const button = voteType === 'up' ? elements.upvoteBtn : elements.downvoteBtn;
    setButtonLoading(button, true);
    
    const updatedQuote = await voteOnQuote(currentQuote.id, voteType);
    if (updatedQuote) {
        currentQuote = updatedQuote;
        elements.upvoteCount.textContent = updatedQuote.votes.up;
        elements.downvoteCount.textContent = updatedQuote.votes.down;
        showNotification(`Vote recorded! 👍`, 'success');
    }
    
    setButtonLoading(button, false);
}

async function handleSaveNote() {
    if (!currentQuote) return;
    
    const noteText = elements.noteInput.value.trim();
    if (!noteText) {
        showNotification('Please enter a note', 'error');
        return;
    }
    
    setButtonLoading(elements.saveNoteBtn, true);
    
    const savedNote = await saveNote(currentQuote.id, noteText);
    if (savedNote) {
        elements.noteInput.value = '';
        showNotification('Note saved! 📝', 'success');
    }
    
    setButtonLoading(elements.saveNoteBtn, false);
}

async function displaySavedQuotes() {
    const savedQuotes = await fetchSavedQuotes();
    
    if (savedQuotes.length === 0) {
        elements.savedQuotesList.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-heart" style="font-size: 3rem; margin-bottom: 15px; color: #bdc3c7;"></i>
                <p>No saved quotes yet!</p>
                <p>Add notes to quotes to see them here.</p>
            </div>
        `;
        return;
    }
    
    elements.savedQuotesList.innerHTML = savedQuotes.map(quote => {
        const notesHtml = quote.notes.map(note => `
            <div class="note-item">
                ${note.note}
                <div class="note-timestamp">
                    ${new Date(note.timestamp).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                    })}
                </div>
            </div>
        `).join('');
        
        return `
            <div class="saved-quote-item">
                <div class="saved-quote-text">"${quote.text}"</div>
                <div class="saved-quote-author">— ${quote.author}</div>
                <div class="saved-quote-votes">
                    <span><i class="fas fa-thumbs-up"></i> ${quote.votes.up}</span>
                    <span><i class="fas fa-thumbs-down"></i> ${quote.votes.down}</span>
                </div>
                <div class="saved-quote-notes">
                    <h4>Your Notes:</h4>
                    ${notesHtml}
                </div>
            </div>
        `;
    }).join('');
}

function switchTab(tab) {
    // Update tab buttons
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(content => content.classList.remove('active'));
    
    if (tab === 'home') {
        elements.homeTab.classList.add('active');
        elements.homeContent.classList.add('active');
    } else if (tab === 'saved') {
        elements.savedTab.classList.add('active');
        elements.savedContent.classList.add('active');
        displaySavedQuotes();
    }
}

// Event listeners
elements.newQuoteBtn.addEventListener('click', loadNewQuote);

elements.upvoteBtn.addEventListener('click', () => handleVote('up'));
elements.downvoteBtn.addEventListener('click', () => handleVote('down'));

elements.saveNoteBtn.addEventListener('click', handleSaveNote);

elements.noteInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && e.ctrlKey) {
        handleSaveNote();
    }
});

elements.homeTab.addEventListener('click', () => switchTab('home'));
elements.savedTab.addEventListener('click', () => switchTab('saved'));

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
    console.log('🎉 Quote Generator loaded!');
    console.log('Click "Get New Quote" to start exploring quotes!');
});
