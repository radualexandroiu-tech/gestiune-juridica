// Database Schema usando LocalStorage
const DB = {
    clienti: 'clienti_db',
    dosare: 'dosare_db',
    termene: 'termene_db',
    taskuri: 'taskuri_db',
    note: 'note_db'
};

// Utility Functions
function generateId() {
    return 'id_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
}

function saveToStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

function getFromStorage(key) {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
}

function formatDate(date) {
    if (!date) return '-';
    const d = new Date(date);
    return d.toLocaleDateString('ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

function formatDateTime(date) {
    if (!date) return '-';
    const d = new Date(date);
    return d.toLocaleString('ro-RO', { 
        day: '2-digit', 
        month: '2-digit', 
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Initialize App
function initApp() {
    // Initialize storage if empty
    if (!localStorage.getItem(DB.clienti)) saveToStorage(DB.clienti, []);
    if (!localStorage.getItem(DB.dosare)) saveToStorage(DB.dosare, []);
    if (!localStorage.getItem(DB.termene)) saveToStorage(DB.termene, []);
    if (!localStorage.getItem(DB.taskuri)) saveToStorage(DB.taskuri, []);
    if (!localStorage.getItem(DB.note)) saveToStorage(DB.note, []);

    // Load dashboard
    loadDashboard();
}

// View Switching
function switchView(view) {
    // Hide all views
    document.querySelectorAll('#dashboardView, #dosareView, #clientiView, #setariView').forEach(v => {
        v.classList.add('hidden');
    });

    // Update nav items
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });

    // Show selected view
    switch(view) {
        case 'dashboard':
            document.getElementById('dashboardView').classList.remove('hidden');
            document.querySelectorAll('.nav-item')[0].classList.add('active');
            document.getElementById('headerSubtitle').textContent = 'Dashboard';
            loadDashboard();
            break;
        case 'dosare':
            document.getElementById('dosareView').classList.remove('hidden');
            document.querySelectorAll('.nav-item')[1].classList.add('active');
            document.getElementById('headerSubtitle').textContent = 'Dosare';
            loadDosare();
            break;
        case 'clienti':
            document.getElementById('clientiView').classList.remove('hidden');
            document.querySelectorAll('.nav-item')[2].classList.add('active');
            document.getElementById('headerSubtitle').textContent = 'Clienți';
            loadClienti();
            break;
        case 'setari':
            document.getElementById('setariView').classList.remove('hidden');
            document.querySelectorAll('.nav-item')[3].classList.add('active');
            document.getElementById('headerSubtitle').textContent = 'Setări';
            break;
    }
}

// Load Dashboard
function loadDashboard() {
    const dosare = getFromStorage(DB.dosare);
    const termene = getFromStorage(DB.termene);
    const taskuri = getFromStorage(DB.taskuri);
    const clienti = getFromStorage(DB.clienti);

    // Update stats
    const dosareActive = dosare.filter(d => d.stadiu === 'În curs').length;
    document.getElementById('statDosareActive').textContent = dosareActive;

    const now = new Date();
    const nextWeek = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    const termeneWeek = termene.filter(t => {
        const tDate = new Date(t.data);
        return tDate >= now && tDate <= nextWeek && t.status !== 'Finalizat';
    }).length;
    document.getElementById('statTermene').textContent = termeneWeek;

    const taskuriActive = taskuri.filter(t => t.status !== 'Finalizat').length;
    document.getElementById('statTaskuri').textContent = taskuriActive;

    const clientiActivi = clienti.filter(c => c.activ).length;
    document.getElementById('statClienti').textContent = clientiActivi;

    // Load upcoming termene
    const upcomingTermene = termene
        .filter(t => new Date(t.data) >= now && t.status !== 'Finalizat')
        .sort((a, b) => new Date(a.data) - new Date(b.data))
        .slice(0, 5);

    const termeneList = document.getElementById('termeneList');
    if (upcomingTermene.length === 0) {
        termeneList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📅</div><div class="empty-state-text">Nu există termene programate</div></div>';
    } else {
        termeneList.innerHTML = upcomingTermene.map(t => {
            const dosar = dosare.find(d => d.id === t.idDosar);
            return `
                <div class="list-item">
                    <div class="list-item-header">
                        <div class="list-item-title">${dosar ? dosar.numarDosar : 'Dosar necunoscut'}</div>
                        <span class="badge badge-primary">${t.tip}</span>
                    </div>
                    <div class="list-item-meta">
                        <span>📅 ${formatDate(t.data)}</span>
                        <span>⏰ ${t.ora || '-'}</span>
                        <span>🏛️ ${t.instanta || '-'}</span>
                    </div>
                </div>
            `;
        }).join('');
    }

    // Load urgent tasks
    const urgentTasks = taskuri
        .filter(t => t.status !== 'Finalizat' && (t.prioritate === 'Urgentă' || t.prioritate === 'Ridicată'))
        .sort((a, b) => new Date(a.deadline || '9999') - new Date(b.deadline || '9999'))
        .slice(0, 5);

    const taskuriList = document.getElementById('taskuriList');
    if (urgentTasks.length === 0) {
        taskuriList.innerHTML = '<div class="empty-state"><div class="empty-state-icon">✅</div><div class="empty-state-text">Nu există task-uri urgente</div></div>';
    } else {
        taskuriList.innerHTML = urgentTasks.map(t => {
            const badgeClass = t.prioritate === 'Urgentă' ? 'badge-danger' : 'badge-warning';
            return `
                <div class="list-item">
                    <div class="list-item-header">
                        <div class="list-item-title">${t.titlu}</div>
                        <span class="badge ${badgeClass}">${t.prioritate}</span>
                    </div>
                    <div class="list-item-meta">
                        <span>📅 ${formatDateTime(t.deadline)}</span>
                        <span>👤 ${t.asignat}</span>
                    </div>
                </div>
            `;
        }).join('');
    }
}

// Load Dosare
function loadDosare() {
    const dosare = getFromStorage(DB.dosare);
    const container = document.getElementById('dosareListContainer');

    if (dosare.length === 0) {
        container.innerHTML = '<div class="card"><div class="empty-state"><div class="empty-state-icon">📁</div><div class="empty-state-text">Nu există dosare. Adaugă primul dosar!</div></div></div>';
        return;
    }

    container.innerHTML = dosare.map(d => {
        const badgeClass = d.stadiu === 'În curs' ? 'badge-success' : 
                          d.stadiu === 'Suspendat' ? 'badge-warning' : 'badge-primary';
        return `
            <div class="card">
                <div class="card-header">
                    ${d.numarDosar}
                    <span class="badge ${badgeClass}">${d.stadiu}</span>
                </div>
                <div class="list-item-meta">
                    <span>👤 ${d.client}</span>
                    <span>⚖️ ${d.tipDosar}</span>
                    <span>🏛️ ${d.instanta}</span>
                </div>
                <div style="margin-top: 8px; color: #64748b; font-size: 14px;">
                    ${d.obiect || 'Fără descriere'}
                </div>
            </div>
        `;
    }).join('');
}

function filterDosare() {
    const search = document.getElementById('searchDosare').value.toLowerCase();
    const dosare = getFromStorage(DB.dosare);
    const filtered = dosare.filter(d => 
        d.numarDosar.toLowerCase().includes(search) ||
        d.client.toLowerCase().includes(search) ||
        d.instanta.toLowerCase().includes(search)
    );

    const container = document.getElementById('dosareListContainer');
    if (filtered.length === 0) {
        container.innerHTML = '<div class="card"><div class="empty-state"><div class="empty-state-icon">🔍</div><div class="empty-state-text">Nu s-au găsit rezultate</div></div></div>';
        return;
    }

    container.innerHTML = filtered.map(d => {
        const badgeClass = d.stadiu === 'În curs' ? 'badge-success' : 
                          d.stadiu === 'Suspendat' ? 'badge-warning' : 'badge-primary';
        return `
            <div class="card">
                <div class="card-header">
                    ${d.numarDosar}
                    <span class="badge ${badgeClass}">${d.stadiu}</span>
                </div>
                <div class="list-item-meta">
                    <span>👤 ${d.client}</span>
                    <span>⚖️ ${d.tipDosar}</span>
                    <span>🏛️ ${d.instanta}</span>
                </div>
                <div style="margin-top: 8px; color: #64748b; font-size: 14px;">
                    ${d.obiect || 'Fără descriere'}
                </div>
            </div>
        `;
    }).join('');
}

// Load Clienti
function loadClienti() {
    const clienti = getFromStorage(DB.clienti);
    const container = document.getElementById('clientiListContainer');

    if (clienti.length === 0) {
        container.innerHTML = '<div class="card"><div class="empty-state"><div class="empty-state-icon">👥</div><div class="empty-state-text">Nu există clienți. Adaugă primul client!</div></div></div>';
        return;
    }

    container.innerHTML = clienti.map(c => {
        const badgeClass = c.activ ? 'badge-success' : 'badge-primary';
        return `
            <div class="card">
                <div class="card-header">
                    ${c.nume}
                    <span class="badge ${badgeClass}">${c.activ ? 'Activ' : 'Inactiv'}</span>
                </div>
                <div class="list-item-meta">
                    <span>📞 ${c.telefon}</span>
                    <span>📧 ${c.email || '-'}</span>
                </div>
                <div style="margin-top: 8px; color: #64748b; font-size: 14px;">
                    ${c.tipClient} • ${c.cnpCui || '-'}
                </div>
            </div>
        `;
    }).join('');
}

function filterClienti() {
    const search = document.getElementById('searchClienti').value.toLowerCase();
    const clienti = getFromStorage(DB.clienti);
    const filtered = clienti.filter(c => 
        c.nume.toLowerCase().includes(search) ||
        c.telefon.toLowerCase().includes(search) ||
        (c.email && c.email.toLowerCase().includes(search))
    );

    const container = document.getElementById('clientiListContainer');
    if (filtered.length === 0) {
        container.innerHTML = '<div class="card"><div class="empty-state"><div class="empty-state-icon">🔍</div><div class="empty-state-text">Nu s-au găsit rezultate</div></div></div>';
        return;
    }

    container.innerHTML = filtered.map(c => {
        const badgeClass = c.activ ? 'badge-success' : 'badge-primary';
        return `
            <div class="card">
                <div class="card-header">
                    ${c.nume}
                    <span class="badge ${badgeClass}">${c.activ ? 'Activ' : 'Inactiv'}</span>
                </div>
                <div class="list-item-meta">
                    <span>📞 ${c.telefon}</span>
                    <span>📧 ${c.email || '-'}</span>
                </div>
                <div style="margin-top: 8px; color: #64748b; font-size: 14px;">
                    ${c.tipClient} • ${c.cnpCui || '-'}
                </div>
            </div>
        `;
    }).join('');
}

// Modal Functions
function openAddModal() {
    document.getElementById('addModal').classList.add('active');
}

function closeAddModal() {
    document.getElementById('addModal').classList.remove('active');
}

function closeFormModal() {
    document.getElementById('formModal').classList.remove('active');
}

function showForm(type) {
    closeAddModal();
    const formModal = document.getElementById('formModal');
    const formTitle = document.getElementById('formTitle');
    const formContainer = document.getElementById('formContainer');

    switch(type) {
        case 'dosar':
            formTitle.textContent = 'Dosar Nou';
            formContainer.innerHTML = `
                <form onsubmit="saveDosar(event)">
                    <div class="form-group">
                        <label class="form-label">Număr Dosar *</label>
                        <input type="text" class="form-input" name="numarDosar" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Tip Dosar *</label>
                        <select class="form-select" name="tipDosar" required>
                            <option value="">Selectează</option>
                            <option value="Civil">Civil</option>
                            <option value="Penal">Penal</option>
                            <option value="Comercial">Comercial</option>
                            <option value="Contencios Administrativ">Contencios Administrativ</option>
                            <option value="Muncă">Muncă</option>
                            <option value="Familie">Familie</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Client *</label>
                        <input type="text" class="form-input" name="client" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Instanță *</label>
                        <input type="text" class="form-input" name="instanta" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Stadiu *</label>
                        <select class="form-select" name="stadiu" required>
                            <option value="În curs">În curs</option>
                            <option value="Suspendat">Suspendat</option>
                            <option value="Închis">Închis</option>
                            <option value="Arhivat">Arhivat</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Obiect Dosar</label>
                        <textarea class="form-textarea" name="obiect"></textarea>
                    </div>
                    <button type="submit" class="btn btn-primary">💾 Salvează Dosar</button>
                </form>
            `;
            break;

        case 'client':
            formTitle.textContent = 'Client Nou';
            formContainer.innerHTML = `
                <form onsubmit="saveClient(event)">
                    <div class="form-group">
                        <label class="form-label">Nume Complet *</label>
                        <input type="text" class="form-input" name="nume" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Tip Client *</label>
                        <select class="form-select" name="tipClient" required>
                            <option value="">Selectează</option>
                            <option value="Persoană fizică">Persoană fizică</option>
                            <option value="Persoană juridică">Persoană juridică</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">CNP/CUI</label>
                        <input type="text" class="form-input" name="cnpCui">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Telefon *</label>
                        <input type="tel" class="form-input" name="telefon" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Email</label>
                        <input type="email" class="form-input" name="email">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Adresă</label>
                        <textarea class="form-textarea" name="adresa"></textarea>
                    </div>
                    <button type="submit" class="btn btn-primary">💾 Salvează Client</button>
                </form>
            `;
            break;

        case 'termen':
            formTitle.textContent = 'Termen Nou';
            const dosare = getFromStorage(DB.dosare);
            const dosareOptions = dosare.map(d => `<option value="${d.id}">${d.numarDosar} - ${d.client}</option>`).join('');
            formContainer.innerHTML = `
                <form onsubmit="saveTermen(event)">
                    <div class="form-group">
                        <label class="form-label">Dosar *</label>
                        <select class="form-select" name="idDosar" required>
                            <option value="">Selectează dosar</option>
                            ${dosareOptions}
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Tip Termen *</label>
                        <select class="form-select" name="tip" required>
                            <option value="">Selectează</option>
                            <option value="Judecată">Judecată</option>
                            <option value="Depunere acte">Depunere acte</option>
                            <option value="Întâlnire client">Întâlnire client</option>
                            <option value="Termen intern">Termen intern</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Data *</label>
                        <input type="date" class="form-input" name="data" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Ora</label>
                        <input type="time" class="form-input" name="ora">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Instanță</label>
                        <input type="text" class="form-input" name="instanta">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Status</label>
                        <select class="form-select" name="status">
                            <option value="Programat">Programat</option>
                            <option value="Confirmat">Confirmat</option>
                            <option value="Amânat">Amânat</option>
                            <option value="Finalizat">Finalizat</option>
                        </select>
                    </div>
                    <button type="submit" class="btn btn-primary">💾 Salvează Termen</button>
                </form>
            `;
            break;

        case 'task':
            formTitle.textContent = 'Task Nou';
            const dosareT = getFromStorage(DB.dosare);
            const dosareOptionsT = dosareT.map(d => `<option value="${d.id}">${d.numarDosar} - ${d.client}</option>`).join('');
            formContainer.innerHTML = `
                <form onsubmit="saveTask(event)">
                    <div class="form-group">
                        <label class="form-label">Titlu *</label>
                        <input type="text" class="form-input" name="titlu" required>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Descriere</label>
                        <textarea class="form-textarea" name="descriere"></textarea>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Dosar</label>
                        <select class="form-select" name="idDosar">
                            <option value="">Fără dosar asociat</option>
                            ${dosareOptionsT}
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Prioritate *</label>
                        <select class="form-select" name="prioritate" required>
                            <option value="Scăzută">Scăzută</option>
                            <option value="Medie">Medie</option>
                            <option value="Ridicată">Ridicată</option>
                            <option value="Urgentă">Urgentă</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label class="form-label">Deadline</label>
                        <input type="datetime-local" class="form-input" name="deadline">
                    </div>
                    <div class="form-group">
                        <label class="form-label">Asignat către</label>
                        <input type="text" class="form-input" name="asignat" value="Eu">
                    </div>
                    <button type="submit" class="btn btn-primary">💾 Salvează Task</button>
                </form>
            `;
            break;
    }

    formModal.classList.add('active');
}

// Save Functions
function saveDosar(e) {
    e.preventDefault();
    const form = e.target;
    const dosare = getFromStorage(DB.dosare);

    const newDosar = {
        id: generateId(),
        numarDosar: form.numarDosar.value,
        tipDosar: form.tipDosar.value,
        client: form.client.value,
        instanta: form.instanta.value,
        stadiu: form.stadiu.value,
        obiect: form.obiect.value,
        dataCreare: new Date().toISOString()
    };

    dosare.push(newDosar);
    saveToStorage(DB.dosare, dosare);

    closeFormModal();
    switchView('dosare');
    alert('Dosar salvat cu succes!');
}

function saveClient(e) {
    e.preventDefault();
    const form = e.target;
    const clienti = getFromStorage(DB.clienti);

    const newClient = {
        id: generateId(),
        nume: form.nume.value,
        tipClient: form.tipClient.value,
        cnpCui: form.cnpCui.value,
        telefon: form.telefon.value,
        email: form.email.value,
        adresa: form.adresa.value,
        activ: true,
        dataCreare: new Date().toISOString()
    };

    clienti.push(newClient);
    saveToStorage(DB.clienti, clienti);

    closeFormModal();
    switchView('clienti');
    alert('Client salvat cu succes!');
}

function saveTermen(e) {
    e.preventDefault();
    const form = e.target;
    const termene = getFromStorage(DB.termene);

    const newTermen = {
        id: generateId(),
        idDosar: form.idDosar.value,
        tip: form.tip.value,
        data: form.data.value,
        ora: form.ora.value,
        instanta: form.instanta.value,
        status: form.status.value,
        dataCreare: new Date().toISOString()
    };

    termene.push(newTermen);
    saveToStorage(DB.termene, termene);

    closeFormModal();
    loadDashboard();
    alert('Termen salvat cu succes!');
}

function saveTask(e) {
    e.preventDefault();
    const form = e.target;
    const taskuri = getFromStorage(DB.taskuri);

    const newTask = {
        id: generateId(),
        titlu: form.titlu.value,
        descriere: form.descriere.value,
        idDosar: form.idDosar.value,
        prioritate: form.prioritate.value,
        deadline: form.deadline.value,
        asignat: form.asignat.value,
        status: 'În lucru',
        dataCreare: new Date().toISOString()
    };

    taskuri.push(newTask);
    saveToStorage(DB.taskuri, taskuri);

    closeFormModal();
    loadDashboard();
    alert('Task salvat cu succes!');
}

// Export/Import Functions
function exportData() {
    const data = {
        clienti: getFromStorage(DB.clienti),
        dosare: getFromStorage(DB.dosare),
        termene: getFromStorage(DB.termene),
        taskuri: getFromStorage(DB.taskuri),
        note: getFromStorage(DB.note),
        exportDate: new Date().toISOString()
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `backup_gestiune_juridica_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
}

function importData() {
    const file = document.getElementById('importFile').files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            const data = JSON.parse(e.target.result);
            
            if (confirm('Atenție! Aceasta va suprascrie toate datele existente. Continuați?')) {
                if (data.clienti) saveToStorage(DB.clienti, data.clienti);
                if (data.dosare) saveToStorage(DB.dosare, data.dosare);
                if (data.termene) saveToStorage(DB.termene, data.termene);
                if (data.taskuri) saveToStorage(DB.taskuri, data.taskuri);
                if (data.note) saveToStorage(DB.note, data.note);
                
                alert('Date importate cu succes!');
                location.reload();
            }
        } catch (err) {
            alert('Eroare la importul datelor. Verificați fișierul.');
        }
    };
    reader.readAsText(file);
}

function clearAllData() {
    if (confirm('ATENȚIE! Această acțiune va șterge TOATE datele permanent. Continuați?')) {
        if (confirm('Sigur doriți să ștergeți toate datele? Aceasta nu poate fi anulată!')) {
            localStorage.clear();
            alert('Toate datele au fost șterse.');
            location.reload();
        }
    }
}

// Initialize on load
document.addEventListener('DOMContentLoaded', initApp);
