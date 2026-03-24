class NotionClone {
    constructor() {
        this.notes = this.loadNotes();
        this.currentNoteId = null;
        this.isDarkMode = this.loadTheme();
        this.currentEditor = null;
        this.init();
    }

    init() {
        this.applyTheme();
        this.setupEventListeners();
        this.setupModalListeners();
        this.renderNotesList();
    }

    setupEventListeners() {
        document.getElementById('btnNew').addEventListener('click', () => this.createNote());
        document.getElementById('btnTheme').addEventListener('click', () => this.toggleTheme());
    }

    setupModalListeners() {
        const tableModal = document.getElementById('tableModal');
        const insertTableBtn = document.getElementById('insertTableBtn');
        const cancelTableBtn = document.getElementById('cancelTableBtn');

        insertTableBtn.addEventListener('click', () => {
            const rows = parseInt(document.getElementById('tableRows').value) || 3;
            const cols = parseInt(document.getElementById('tableCols').value) || 3;
            this.insertTable(rows, cols);
            tableModal.classList.add('hidden');
        });

        cancelTableBtn.addEventListener('click', () => {
            tableModal.classList.add('hidden');
        });

        tableModal.addEventListener('click', (e) => {
            if (e.target === tableModal) {
                tableModal.classList.add('hidden');
            }
        });
    }

    loadTheme() {
        const saved = localStorage.getItem('notion_theme');
        if (saved !== null) {
            return saved === 'dark';
        }
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }

    saveTheme() {
        localStorage.setItem('notion_theme', this.isDarkMode ? 'dark' : 'light');
    }

    toggleTheme() {
        this.isDarkMode = !this.isDarkMode;
        this.applyTheme();
        this.saveTheme();
    }

    applyTheme() {
        const body = document.body;
        const btnTheme = document.getElementById('btnTheme');
        
        if (this.isDarkMode) {
            body.classList.add('dark-mode');
            btnTheme.textContent = '☀️';
        } else {
            body.classList.remove('dark-mode');
            btnTheme.textContent = '🌙';
        }
    }

    loadNotes() {
        const saved = localStorage.getItem('notion_notes');
        return saved ? JSON.parse(saved) : [];
    }

    saveNotes() {
        localStorage.setItem('notion_notes', JSON.stringify(this.notes));
    }

    createNote() {
        const newNote = {
            id: Date.now(),
            title: 'Sin título',
            body: '',
            createdAt: new Date().toISOString()
        };
        this.notes.unshift(newNote);
        this.saveNotes();
        this.renderNotesList();
        this.selectNote(newNote.id);
    }

    deleteNote(id) {
        if (confirm('¿Seguro que quieres eliminar esta nota?')) {
            this.notes = this.notes.filter(note => note.id !== id);
            this.saveNotes();
            if (this.currentNoteId === id) {
                this.currentNoteId = null;
            }
            this.renderNotesList();
            if (this.notes.length > 0) {
                this.selectNote(this.notes[0].id);
            } else {
                this.renderEditor(null);
            }
        }
    }

    selectNote(id) {
        this.currentNoteId = id;
        this.renderNotesList();
        const note = this.notes.find(n => n.id === id);
        this.renderEditor(note);
    }

    renderNotesList() {
        const notesList = document.getElementById('notesList');
        notesList.innerHTML = '';

        if (this.notes.length === 0) {
            notesList.innerHTML = '<p style="padding: 16px; color: #999; font-size: 14px;">No hay notas aún</p>';
            return;
        }

        this.notes.forEach(note => {
            const noteItem = document.createElement('div');
            noteItem.className = 'note-item';
            if (note.id === this.currentNoteId) {
                noteItem.classList.add('active');
            }

            const title = note.title || 'Sin título';
            const preview = note.body.substring(0, 30) || 'Sin contenido';

            noteItem.innerHTML = `
                <div class="note-item-title" title="${title}">${title}</div>
                <button class="note-item-delete" data-id="${note.id}">×</button>
            `;

            noteItem.addEventListener('click', (e) => {
                if (!e.target.classList.contains('note-item-delete')) {
                    this.selectNote(note.id);
                }
            });

            noteItem.querySelector('.note-item-delete').addEventListener('click', (e) => {
                e.stopPropagation();
                this.deleteNote(note.id);
            });

            notesList.appendChild(noteItem);
        });
    }

    renderEditor(note) {
        const container = document.getElementById('editorContainer');

        if (!note) {
            container.innerHTML = `
                <div class="empty-state">
                    <h3>Selecciona o crea una nota</h3>
                    <p>Comienza escribiendo para crear una nueva nota</p>
                </div>
            `;
            return;
        }

        container.innerHTML = `
            <input 
                type="text" 
                class="note-title" 
                placeholder="Título..."
                data-id="${note.id}"
                style="padding: 32px 40px 0 40px; font-size: 32px; font-weight: 700; border: none; outline: none; width: 100%; background-color: transparent; color: var(--text-primary);"
            >
            <div class="editor-toolbar">
                <div class="toolbar-group">
                    <button class="toolbar-btn" id="headingBtn" title="Encabezado">H₁</button>
                    <button class="toolbar-btn" id="subheadingBtn" title="Subencabezado">H₂</button>
                    <button class="toolbar-btn" id="smallheadingBtn" title="Pequeño encabezado">H₃</button>
                </div>
                <div class="toolbar-group">
                    <button class="toolbar-btn" id="boldBtn" title="Negrita"><strong>B</strong></button>
                    <button class="toolbar-btn" id="italicBtn" title="Cursiva"><em>I</em></button>
                    <button class="toolbar-btn" id="underlineBtn" title="Subrayado"><u>U</u></button>
                </div>
                <div class="toolbar-group">
                    <button class="toolbar-btn" id="bulletBtn" title="Lista con viñetas">• Lista</button>
                    <button class="toolbar-btn" id="numberedBtn" title="Lista numerada">1. Lista</button>
                </div>
                <div class="toolbar-group">
                    <button class="toolbar-btn" id="tableBtn" title="Insertar tabla">Tabla</button>
                </div>
                <div class="toolbar-group">
                    <button class="toolbar-btn" id="codeBtn" title="Código"><code>{ }</code></button>
                </div>
            </div>
            <div class="note-editor" id="noteEditor" contenteditable="true" placeholder="Escribe aquí..." data-id="${note.id}" spellcheck="true"></div>
        `;

        const titleInput = container.querySelector('.note-title');
        const noteEditor = container.querySelector('.note-editor');

        // Set content
        titleInput.value = note.title || 'Sin título';
        if (note.body) {
            noteEditor.innerHTML = note.body;
        }

        // Title change handler
        titleInput.addEventListener('input', (e) => {
            const noteToUpdate = this.notes.find(n => n.id === note.id);
            if (noteToUpdate) {
                noteToUpdate.title = e.target.value || 'Sin título';
                this.saveNotes();
                this.renderNotesList();
            }
        });

        // Editor content change handler
        noteEditor.addEventListener('input', (e) => {
            const noteToUpdate = this.notes.find(n => n.id === note.id);
            if (noteToUpdate) {
                noteToUpdate.body = e.target.innerHTML;
                this.saveNotes();
            }
        });

        // Setup formatting buttons
        this.setupFormattingButtons(noteEditor);

        // Focus
        if (!note.title || note.title === 'Sin título') {
            titleInput.focus();
            titleInput.select();
        } else {
            noteEditor.focus();
        }
    }

    setupFormattingButtons(editor) {
        this.currentEditor = editor;
        const headingBtn = document.getElementById('headingBtn');
        const subheadingBtn = document.getElementById('subheadingBtn');
        const smallheadingBtn = document.getElementById('smallheadingBtn');
        const boldBtn = document.getElementById('boldBtn');
        const italicBtn = document.getElementById('italicBtn');
        const underlineBtn = document.getElementById('underlineBtn');
        const bulletBtn = document.getElementById('bulletBtn');
        const numberedBtn = document.getElementById('numberedBtn');
        const tableBtn = document.getElementById('tableBtn');
        const codeBtn = document.getElementById('codeBtn');

        headingBtn.addEventListener('click', () => {
            editor.focus();
            this.formatBlock('h1');
        });
        subheadingBtn.addEventListener('click', () => {
            editor.focus();
            this.formatBlock('h2');
        });
        smallheadingBtn.addEventListener('click', () => {
            editor.focus();
            this.formatBlock('h3');
        });
        boldBtn.addEventListener('click', () => {
            editor.focus();
            this.formatText('bold');
        });
        italicBtn.addEventListener('click', () => {
            editor.focus();
            this.formatText('italic');
        });
        underlineBtn.addEventListener('click', () => {
            editor.focus();
            this.formatText('underline');
        });
        bulletBtn.addEventListener('click', () => {
            editor.focus();
            this.formatBlock('ul');
        });
        numberedBtn.addEventListener('click', () => {
            editor.focus();
            this.formatBlock('ol');
        });
        tableBtn.addEventListener('click', () => this.showTableModal());
        codeBtn.addEventListener('click', () => {
            editor.focus();
            this.formatBlock('pre');
        });
    }

    formatBlock(blockType) {
        if (blockType === 'ul' || blockType === 'ol') {
            document.execCommand(blockType === 'ul' ? 'insertUnorderedList' : 'insertOrderedList', false, null);
        } else {
            document.execCommand('formatBlock', false, `<${blockType}>`);
        }
    }

    formatText(textType) {
        const commands = {
            'bold': 'bold',
            'italic': 'italic',
            'underline': 'underline'
        };
        document.execCommand(commands[textType], false, null);
    }

    showTableModal() {
        this.currentEditor = document.getElementById('noteEditor');
        const tableModal = document.getElementById('tableModal');
        document.getElementById('tableRows').value = '3';
        document.getElementById('tableCols').value = '3';
        tableModal.classList.remove('hidden');
        document.getElementById('tableRows').focus();
    }

    insertTable(rows, cols) {
        if (!this.currentEditor) {
            this.currentEditor = document.getElementById('noteEditor');
        }

        // Focus the editor to ensure it has focus for execCommand
        this.currentEditor.focus();

        let tableHTML = '<table><tbody>';
        
        for (let i = 0; i < rows; i++) {
            tableHTML += '<tr>';
            for (let j = 0; j < cols; j++) {
                if (i === 0) {
                    tableHTML += `<th contenteditable="true">Encab. ${j + 1}</th>`;
                } else {
                    tableHTML += `<td contenteditable="true">Celda</td>`;
                }
            }
            tableHTML += '</tr>';
        }
        
        tableHTML += '</tbody></table><p><br></p>';
        
        // Create a temporary element to hold the table
        const tempDiv = document.createElement('div');
        tempDiv.innerHTML = tableHTML;
        
        // Append the table directly to the editor
        this.currentEditor.appendChild(tempDiv.firstChild);
        this.currentEditor.appendChild(tempDiv.lastChild);

        // Save the changes
        const noteToUpdate = this.notes.find(n => n.id === parseInt(this.currentEditor.getAttribute('data-id')));
        if (noteToUpdate) {
            noteToUpdate.body = this.currentEditor.innerHTML;
            this.saveNotes();
        }

        // Return focus to editor
        this.currentEditor.focus();
    }
}

document.addEventListener('DOMContentLoaded', () => {
    window.notionClone = new NotionClone();
});
