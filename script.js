// ====================================
// NOTES MANAGER PRO - MAIN SCRIPT
// ====================================

// ====================================
// LOCAL STORAGE MANAGEMENT
// ====================================

function loadNotes() {
    const data = localStorage.getItem('notesManagerNotes');
    return data ? JSON.parse(data) : [];
}

function saveNotes(notes) {
    localStorage.setItem('notesManagerNotes', JSON.stringify(notes));
}

function loadHistory() {
    const data = localStorage.getItem('notesManagerHistory');
    return data ? JSON.parse(data) : [];
}

function saveHistory(history) {
    localStorage.setItem('notesManagerHistory', JSON.stringify(history));
}

function loadTheme() {
    return localStorage.getItem('notesManagerTheme') || 'light';
}

function saveTheme(theme) {
    localStorage.setItem('notesManagerTheme', theme);
}

// ====================================
// ADD HISTORY ENTRY
// ====================================

function addHistoryEntry(noteId, action, content, title, tags) {
    const history = loadHistory();
    history.push({
        id: Date.now(),
        noteId: noteId,
        action: action, // 'created', 'edited', 'deleted'
        title: title,
        content: content,
        tags: tags,
        timestamp: new Date().toISOString(),
        formattedTime: new Date().toLocaleString()
    });
    saveHistory(history);
}

// ====================================
// THEME TOGGLE (DARK/LIGHT MODE)
// ====================================

function toggleDarkMode() {
    const currentTheme = loadTheme();
    const newTheme = currentTheme === 'light' ? 'dark' : 'light';
    
    document.body.classList.toggle('dark-mode');
    const btn = document.getElementById('darkModeToggle');
    if (btn) {
        btn.innerHTML = newTheme === 'dark' ? '<i class="fas fa-sun"></i> Light Mode' : '<i class="fas fa-moon"></i> Dark Mode';
    }
    
    saveTheme(newTheme);
}

// Initialize theme on page load
function initializeTheme() {
    const theme = loadTheme();
    if (theme === 'dark') {
        document.body.classList.add('dark-mode');
        const btn = document.getElementById('darkModeToggle');
        if (btn) btn.innerHTML = '<i class="fas fa-sun"></i> Light Mode';
    }
}

// ====================================
// SHOW NOTIFICATION
// ====================================

function showNotification(message, type = 'success') {
    const toast = document.getElementById('notificationToast');
    const toastMessage = document.getElementById('toastMessage');
    
    if (toast && toastMessage) {
        toastMessage.textContent = message;
        toastMessage.className = type;
        
        // Add Bootstrap show class
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}
// ====================================
// RENDER NOTES
// ====================================

function renderNotes(notesToRender = null) {
    const notes = notesToRender || loadNotes();
    const container = document.getElementById('notesContainer');
    const emptyState = document.getElementById('emptyState');
    
    if (notes.length === 0) {
        container.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }
    
    emptyState.style.display = 'none';
    
    const html = notes.map(note => `
        <div class="col-md-6 col-lg-4">
            <div class="note-card">
                <div class="note-header">
                    <div>
                        <div class="note-title">${escapeHtml(note.title)}</div>
                        <div class="note-date">${new Date(note.date).toLocaleDateString()}</div>
                    </div>
                </div>
                <div class="note-content">
                    <p>${escapeHtml(note.content.substring(0, 100))}${note.content.length > 100 ? '...' : ''}</p>
                    <div class="note-tags">
                        ${note.tags ? note.tags.split(',').map(tag => 
                            `<span class="tag">${escapeHtml(tag.trim())}</span>`
                        ).join('') : ''}
                    </div>
                </div>
                <div class="note-actions">
                    <button class="btn btn-primary btn-sm" onclick="editNote(${note.id})"><i class="fas fa-edit"></i> Edit</button>
                    <button class="btn btn-secondary btn-sm" onclick="viewHistory(${note.id})"><i class="fas fa-history"></i> History</button>
                    <button class="btn btn-danger btn-sm" onclick="deleteNote(${note.id})"><i class="fas fa-trash"></i> Delete</button>
                </div>
            </div>
        </div>
    `).join('');
    
    container.innerHTML = html;
    updateDashboard();
}

// ====================================
// ESCAPE HTML
// ====================================

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// ====================================
// SEARCH AND FILTER NOTES
// ====================================

function filterNotes() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const selectedTag = document.getElementById('tagFilter').value;
    
    let notes = loadNotes();
    
    notes = notes.filter(note => {
        const matchesSearch = note.title.toLowerCase().includes(searchTerm) || 
                            note.content.toLowerCase().includes(searchTerm);
        const matchesTag = !selectedTag || (note.tags && note.tags.includes(selectedTag));
        return matchesSearch && matchesTag;
    });
    
    renderNotes(notes);
}

// ====================================
// UPDATE DASHBOARD
// ====================================

function updateDashboard() {
    const notes = loadNotes();
    const history = loadHistory();
    
    // Total notes
    document.getElementById('totalNotes').textContent = notes.length;
    
    // Recently added
    if (notes.length > 0) {
        const recent = notes[notes.length - 1];
        document.getElementById('recentNote').textContent = recent.title;
    } else {
        document.getElementById('recentNote').textContent = 'No notes yet';
    }
    
    // Total tags
    const allTags = new Set();
    notes.forEach(note => {
        if (note.tags) {
            note.tags.split(',').forEach(tag => allTags.add(tag.trim()));
        }
    });
    document.getElementById('totalTags').textContent = allTags.size;
    
    // Update tag filter dropdown
    updateTagFilter();
}

// ====================================
// UPDATE TAG FILTER DROPDOWN
// ====================================

function updateTagFilter() {
    const notes = loadNotes();
    const allTags = new Set();
    
    notes.forEach(note => {
        if (note.tags) {
            note.tags.split(',').forEach(tag => allTags.add(tag.trim()));
        }
    });
    
    const tagFilter = document.getElementById('tagFilter');
    const currentValue = tagFilter.value;
    
    let html = '<option value="">All Tags</option>';
    allTags.forEach(tag => {
        html += `<option value="${tag}">${tag}</option>`;
    });
    
    tagFilter.innerHTML = html;
    tagFilter.value = currentValue;
}

// ====================================
// EDIT NOTE
// ====================================

let currentEditingId = null;

function editNote(id) {
    const notes = loadNotes();
    const note = notes.find(n => n.id === id);
    
    if (note) {
        currentEditingId = id;
        document.getElementById('noteTitle').value = note.title;
        document.getElementById('noteContent').value = note.content;
        document.getElementById('noteTags').value = note.tags || '';
        document.getElementById('modalTitle').textContent = 'Edit Note';
        document.getElementById('saveNoteBtn').textContent = 'Update Note';
        
        const modal = new bootstrap.Modal(document.getElementById('noteModal'));
        modal.show();
    }
}

// ====================================
// DELETE NOTE
// ====================================

function deleteNote(id) {
    if (confirm('Are you sure you want to delete this note?')) {
        let notes = loadNotes();
        const note = notes.find(n => n.id === id);
        
        if (note) {
            // Add to history before deleting
            addHistoryEntry(id, 'deleted', note.content, note.title, note.tags);
            
            // Remove from notes
            notes = notes.filter(n => n.id !== id);
            saveNotes(notes);
            
            renderNotes();
            showNotification('Note deleted successfully', 'success');
        }
    }
}
// ====================================
// VIEW NOTE HISTORY
// ====================================

function viewHistory(noteId) {
    const history = loadHistory();
    const noteHistory = history.filter(h => h.noteId === noteId).sort((a, b) => 
        new Date(b.timestamp) - new Date(a.timestamp)
    );
    
    const modalBody = document.querySelector('#historyModal .modal-body');
    
    if (noteHistory.length === 0) {
        modalBody.innerHTML = '<p class="text-muted">No history available for this note.</p>';
    } else {
        let html = '<div class="history-timeline">';
        
        noteHistory.forEach((entry, index) => {
            const actionEmoji = entry.action === 'created' ? '✨' : entry.action === 'edited' ? '✏️' : '🗑️';
            const actionText = entry.action.charAt(0).toUpperCase() + entry.action.slice(1);
            
            html += `
                <div class="history-item">
                    <div class="history-marker">${actionEmoji}</div>
                    <div class="history-content">
                        <h6 class="history-action">${actionText}</h6>
                        <p class="history-time">${new Date(entry.timestamp).toLocaleString()}</p>
                        <div class="history-details">
                            <p><strong>Title:</strong> ${escapeHtml(entry.title)}</p>
                            <p><strong>Content Preview:</strong> ${escapeHtml(entry.content.substring(0, 150))}${entry.content.length > 150 ? '...' : ''}</p>
                            ${entry.tags ? `<p><strong>Tags:</strong> ${escapeHtml(entry.tags)}</p>` : ''}
                        </div>
                    </div>
                </div>
            `;
        });
        
        html += '</div>';
        modalBody.innerHTML = html;
    }
    
    const modal = new bootstrap.Modal(document.getElementById('historyModal'));
    modal.show();
}

// ====================================
// FORM HANDLING - ADD/EDIT NOTE
// ====================================

document.addEventListener('DOMContentLoaded', function() {
    initializeTheme();
    renderNotes();
    updateDashboard();
    
    // Dark mode toggle
    const darkModeBtn = document.getElementById('darkModeToggle');
    if (darkModeBtn) {
        darkModeBtn.addEventListener('click', toggleDarkMode);
    }
    
    // Search and filter
    const searchInput = document.getElementById('searchInput');
    const tagFilter = document.getElementById('tagFilter');
    
    if (searchInput) searchInput.addEventListener('input', filterNotes);
    if (tagFilter) tagFilter.addEventListener('change', filterNotes);
    
    // Add/Edit note form
    const saveNoteBtn = document.getElementById('saveNoteBtn');
    const noteModal = document.getElementById('noteModal');
    
    if (saveNoteBtn) {
        saveNoteBtn.addEventListener('click', saveNote);
    }
    
    // Reset form when modal is closed
    if (noteModal) {
        noteModal.addEventListener('hidden.bs.modal', function() {
            currentEditingId = null;
            document.getElementById('noteTitle').value = '';
            document.getElementById('noteContent').value = '';
            document.getElementById('noteTags').value = '';
            document.getElementById('modalTitle').textContent = 'Add New Note';
            document.getElementById('saveNoteBtn').textContent = 'Save Note';
        });
    }
});

// ====================================
// SAVE NOTE (ADD OR UPDATE)
// ====================================

function saveNote() {
    const title = document.getElementById('noteTitle').value.trim();
    const content = document.getElementById('noteContent').value.trim();
    const tags = document.getElementById('noteTags').value.trim();
    
    if (!title || !content) {
        showNotification('Please fill in title and content', 'error');
        return;
    }
    
    let notes = loadNotes();
    
    if (currentEditingId) {
        // Update existing note
        const noteIndex = notes.findIndex(n => n.id === currentEditingId);
        if (noteIndex !== -1) {
            const oldNote = notes[noteIndex];
            
            // Add to history
            addHistoryEntry(currentEditingId, 'edited', oldNote.content, oldNote.title, oldNote.tags);
            
            // Update the note
            notes[noteIndex] = {
                ...notes[noteIndex],
                title: title,
                content: content,
                tags: tags,
                modifiedDate: new Date().toISOString()
            };
        }
        
        showNotification('Note updated successfully', 'success');
    } else {
        // Create new note
        const newNote = {
            id: Date.now(),
            title: title,
            content: content,
            tags: tags,
            date: new Date().toISOString(),
            modifiedDate: new Date().toISOString()
        };
        
        notes.push(newNote);
        
        // Add to history
        addHistoryEntry(newNote.id, 'created', content, title, tags);
        
        showNotification('Note created successfully', 'success');
    }
    
    saveNotes(notes);
    renderNotes();
    
    // Close modal
    const modal = bootstrap.Modal.getInstance(document.getElementById('noteModal'));
    if (modal) modal.hide();
    
    currentEditingId = null;
}
