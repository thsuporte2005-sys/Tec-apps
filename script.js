// ====== SYSTEM STATE ======
let appsData = JSON.parse(localStorage.getItem('tecapp_apps')) || [];
let templatesData = JSON.parse(localStorage.getItem('tecapp_templates')) || [];
let adminUsers = JSON.parse(localStorage.getItem('tecapp_admin_users')) || [];
let adminLogs = JSON.parse(localStorage.getItem('tecapp_admin_login_logs')) || [];
let currentAdmin = JSON.parse(localStorage.getItem('tecapp_current_session')) || null;
let currentAppId = null;
let currentStudent = null;
let previewCurrentApp = null;

const i18n = {
    'pt-BR': { home: "Início", courses: "Cursos", pdfs: "PDFs", community: "Comunidade", profile: "Perfil", extras: "Extras", signIn: "Entrar", email: "E-mail", password: "Senha", loginMsg: "Faça login para acessar o conteúdo", noCourses: "Nenhum curso cadastrado.", noPdfs: "Nenhum PDF.", noExtras: "Nenhum extra.", logout: "Sair", createAccess: "Criar acesso", access: "Acessar", open: "Abrir" },
    'en': { home: "Home", courses: "Courses", pdfs: "PDFs", community: "Community", profile: "Profile", extras: "Extras", signIn: "Sign In", email: "Email", password: "Password", loginMsg: "Log in to access", noCourses: "No courses added.", noPdfs: "No PDFs.", noExtras: "No extras.", logout: "Log Out", createAccess: "Create account", access: "Access", open: "Open" },
    'es': { home: "Inicio", courses: "Cursos", pdfs: "PDFs", community: "Comunidad", profile: "Perfil", extras: "Extras", signIn: "Ingresar", email: "Correo", password: "Clave", loginMsg: "Inicie sesión", noCourses: "Sin cursos.", noPdfs: "Sin PDFs.", noExtras: "Sin extras.", logout: "Salir", createAccess: "Crear acceso", access: "Acceder", open: "Abrir" },
    'fr': { home: "Accueil", courses: "Cours", pdfs: "PDFs", community: "Communauté", profile: "Profil", extras: "Extras", signIn: "Se connecter", email: "E-mail", password: "Mot de passe", loginMsg: "Connectez-vous", noCourses: "Aucun cours.", noPdfs: "Aucun PDF.", noExtras: "Aucun extra.", logout: "Déconnexion", createAccess: "Créer compte", access: "Accéder", open: "Ouvrir" },
    'it': { home: "Home", courses: "Corsi", pdfs: "PDFs", community: "Comunità", profile: "Profilo", extras: "Extra", signIn: "Accedi", email: "Email", password: "Password", loginMsg: "Accedi", noCourses: "Nessun corso.", noPdfs: "Nessun PDF.", noExtras: "Nessun extra.", logout: "Esci", createAccess: "Crea account", access: "Accedi", open: "Apri" },
    'de': { home: "Startseite", courses: "Kurse", pdfs: "PDFs", community: "Community", profile: "Profil", extras: "Extras", signIn: "Anmelden", email: "E-Mail", password: "Passwort", loginMsg: "Melden Sie sich an", noCourses: "Keine Kurse.", noPdfs: "Keine PDFs.", noExtras: "Keine Extras.", logout: "Abmelden", createAccess: "Konto erstellen", access: "Zugreifen", open: "Öffnen" },
    'nl': { home: "Start", courses: "Cursussen", pdfs: "PDFs", community: "Community", profile: "Profiel", extras: "Extra", signIn: "Inloggen", email: "E-mail", password: "Wachtwoord", loginMsg: "Log in", noCourses: "Geen cursussen.", noPdfs: "Geen PDFs.", noExtras: "Geen extra's.", logout: "Uitloggen", createAccess: "Account maken", access: "Toegang", open: "Open" },
    'ar': { home: "الرئيسية", courses: "دورات", pdfs: "ملفات PDF", community: "مجتمع", profile: "ملف شخصي", extras: "إضافات", signIn: "تسجيل الدخول", email: "بريد إلكتروني", password: "كلمة المرور", loginMsg: "تسجيل الدخول للوصول", noCourses: "لا توجد دورات.", noPdfs: "لا توجد ملفات PDF.", noExtras: "لا توجد إضافات.", logout: "تسجيل خروج", createAccess: "إنشاء حساب", access: "وصول", open: "فتح" }
};

function generateSlug(text) {
    return text.toString().toLowerCase().replace(/\s+/g, '-').replace(/[^\w\-]+/g, '').replace(/\-\-+/g, '-').replace(/^-+/, '').replace(/-+$/, '');
}
function generatePublicId() {
    return Math.random().toString(36).substring(2, 10);
}

window.onload = () => {
    checkSystemTheme();

    // Migrate existing apps to the new public format
    let hasMigrations = false;
    appsData.forEach(app => {
        if (!app.publicId) { app.publicId = generatePublicId(); hasMigrations = true; }
        if (!app.slug) { app.slug = generateSlug(app.name); hasMigrations = true; }
        if (!app.publicUrl) { app.publicUrl = `https://tecapps.site/app/${app.slug}-${app.publicId}`; hasMigrations = true; }
        if (!app.publicStatus) { app.publicStatus = 'Publicado'; hasMigrations = true; }
    });
    if (hasMigrations) saveData();

    // Check if the URL requests a specific public app (dynamic routing simulation)
    const path = window.location.pathname;
    const search = window.location.search;
    let publicIdToLoad = null;

    if (path.includes('/app/')) {
        const parts = path.split('/app/')[1].split('-');
        publicIdToLoad = parts[parts.length - 1];
    } else if (search.includes('?app=')) {
        const queryApp = new URLSearchParams(search).get('app');
        if (queryApp) {
            const parts = queryApp.split('-');
            publicIdToLoad = parts[parts.length - 1];
        }
    }

    if (publicIdToLoad) {
        const targetApp = appsData.find(a => a.publicId === publicIdToLoad || a.id === publicIdToLoad);
        if (targetApp && targetApp.publicStatus === 'Publicado') {
            document.getElementById('admin-login-screen').style.display = 'none';
            document.getElementById('main-system').style.display = 'none';
            startPreviewFlow(targetApp.id);
            return;
        } else {
            document.body.innerHTML = '<div style="display:flex; height:100vh; align-items:center; justify-content:center; flex-direction:column; font-family:sans-serif; background:#f9fafb; color:#334155;"><h1>404</h1><p>Este app não está disponível.</p></div>';
            return;
        }
    }

    if (adminUsers.length === 0) {
        adminUsers.push({ id: generateId(), name: 'Dono do Sistema', email: 'admin@tecapp.com', password: '123456', role: 'Dono', status: 'Ativo', avatar: 'imagens/imagenspng.png', fiscalDocument: '', authMethod: 'Email/Senha', accountCreatedAt: new Date().toISOString(), lastLoginAt: '', loginCount: 0 });
        localStorage.setItem('tecapp_admin_users', JSON.stringify(adminUsers));
    }

    if (!currentAdmin) { document.getElementById('admin-login-screen').style.display = 'flex'; }
    else {
        document.getElementById('main-system').style.display = 'block';
        loadAdminProfile(); renderDropdownMenu(); renderApps();

        const editor = document.getElementById('dashboard-middle-container');
        if (editor) {
            editor.addEventListener('input', triggerLivePreview);
            editor.addEventListener('change', triggerLivePreview);
        }
    }
    lucide.createIcons();
};

function generateId() { return Math.random().toString(36).substr(2, 9); }
function saveData() { localStorage.setItem('tecapp_apps', JSON.stringify(appsData)); localStorage.setItem('tecapp_templates', JSON.stringify(templatesData)); }
function showToast(msg, isError = false) { const t = document.createElement('div'); t.className = 'toast'; t.innerHTML = `<i data-lucide="${isError ? 'alert-circle' : 'check-circle'}" style="color:${isError ? 'var(--red)' : 'var(--green-main)'}"></i> <span>${msg}</span>`; document.getElementById('toast-container').appendChild(t); lucide.createIcons(); setTimeout(() => t.remove(), 3000); }
function openModal(id) { document.getElementById(id).classList.add('active'); lucide.createIcons(); }
function closeModal(id) { document.getElementById(id).classList.remove('active'); }

// ====== ADMIN & SYSTEM ======
function doAdminLogin() {
    const e = document.getElementById('loginEmail').value, p = document.getElementById('loginPass').value;
    const u = adminUsers.find(x => x.email === e && x.password === p);

    const log = { id: generateId(), userId: u ? u.id : null, name: u ? u.name : 'Desconhecido', email: e, date: new Date().toLocaleDateString(), time: new Date().toLocaleTimeString(), ip: 'IP local/simulado', browser: navigator.userAgent.substring(0, 40) + '...', os: 'Navegador Web', status: u ? 'Sucesso' : 'Falha', authMethod: 'Email/Senha' };
    adminLogs.push(log); localStorage.setItem('tecapp_admin_login_logs', JSON.stringify(adminLogs));

    if (u) {
        if (u.status !== 'Ativo') return showToast('Usuário bloqueado', true);
        u.loginCount = (u.loginCount || 0) + 1;
        u.lastLoginAt = new Date().toISOString();
        localStorage.setItem('tecapp_admin_users', JSON.stringify(adminUsers));
        localStorage.setItem('tecapp_current_session', JSON.stringify({ id: u.id, email: u.email, role: u.role }));
        location.reload();
    } else {
        showToast('E-mail ou senha incorretos', true);
    }
}
function doAdminLogout() { localStorage.removeItem('tecapp_current_session'); location.reload(); }
function initProfileMenu() {
    const trigger = document.getElementById('profileTrigger');
    const dropdown = document.getElementById('profileDropdown');
    if (!trigger || !dropdown) return;
    trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdown.classList.toggle('active');
    });
    document.addEventListener('click', (e) => {
        if (!dropdown.contains(e.target) && !trigger.contains(e.target)) {
            dropdown.classList.remove('active');
        }
    });
}
function formatDateSafe(dateValue) {
    if (!dateValue) return 'Não informado';
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return 'Não informado';
    return date.toLocaleDateString('pt-BR') + ' ' + date.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
function renderAdminProfile() {
    if (!currentAdmin) return;
    const u = adminUsers.find(x => x.id === currentAdmin.id) || { name: 'Admin', email: 'admin@tecapp.com', avatar: '' };

    // Dropdown updates
    if (document.getElementById('dropProfileName')) document.getElementById('dropProfileName').innerText = u.name;
    if (document.getElementById('dropProfileEmail')) document.getElementById('dropProfileEmail').innerText = u.email;

    // Header updates
    if (document.getElementById('headerProfileName')) document.getElementById('headerProfileName').innerText = u.name;
    const avatarImg = document.getElementById('headerProfileAvatar');
    const initial = document.getElementById('headerProfileInitial');

    if (avatarImg && initial) {
        if (u.avatar) {
            avatarImg.src = u.avatar;
            avatarImg.style.display = 'block';
            initial.style.display = 'none';
        } else {
            avatarImg.style.display = 'none';
            initial.style.display = 'flex';
            initial.textContent = (u.name || 'U').charAt(0).toUpperCase();
        }
    }
}
function renderDropdownMenu() {
    let html = `<button class="drop-item" onclick="openEditAdminProfile()"><i data-lucide="user"></i> Editar Perfil</button>`;
    html += `<button class="drop-item" onclick="openThemeModal()"><i data-lucide="moon"></i> Tema do Sistema</button>`;
    if (currentAdmin.role === 'Dono') {
        html += `<button class="drop-item" onclick="showMainSection('mainTeamArea')"><i data-lucide="users"></i> Equipe Administrativa</button>`;
        html += `<button class="drop-item" onclick="showMainSection('mainLogsArea')"><i data-lucide="activity"></i> Logs de Acesso</button>`;
    }
    document.getElementById('dropdownMenuLinks').innerHTML = html; lucide.createIcons();
}
function checkRole(allowedRoles) {
    if (!allowedRoles.includes(currentAdmin.role)) {
        showToast('Você não tem permissão para executar esta ação.', true);
        return false;
    }
    return true;
}

function showMainSection(id) {
    ['mainAppsList', 'mainTemplatesGallery', 'mainTeamArea', 'mainLogsArea'].forEach(x => { if (document.getElementById(x)) document.getElementById(x).style.display = 'none'; });
    document.getElementById(id).style.display = 'block';
    if (id === 'mainTeamArea') renderTeamTable();
    if (id === 'mainLogsArea') renderLogsTable();
}

// ====== ADMIN PROFILE ======
function openEditAdminProfile() {
    const u = adminUsers.find(x => x.id === currentAdmin.id);
    document.getElementById('profModalTitleName').innerText = u.name;
    document.getElementById('profModalRole').innerText = u.role;
    document.getElementById('profModalAvatar').src = u.avatar || 'imagens/imagenspng.png';
    document.getElementById('dispProfName').innerText = u.name;
    document.getElementById('dispProfEmail').innerText = u.email;
    document.getElementById('dispProfDoc').innerText = u.fiscalDocument || 'Não informado';
    document.getElementById('profCreatedOn').innerText = new Date(u.accountCreatedAt).toLocaleString();
    document.getElementById('profAuthMethod').innerText = u.authMethod || 'Email/Senha';
    document.getElementById('passChangeArea').style.display = 'none';

    ['Name', 'Email', 'Doc'].forEach(f => {
        document.getElementById(`dispProf${f}`).style.display = 'block';
        document.getElementById(`editProf${f}`).style.display = 'none';
    });
    openModal('adminProfileModal');
}
function enableInlineEdit(field) {
    document.getElementById(`dispProf${field}`).style.display = 'none';
    document.getElementById(`editProf${field}`).style.display = 'flex';
    document.getElementById(`inpProf${field}`).value = document.getElementById(`dispProf${field}`).innerText === 'Não informado' ? '' : document.getElementById(`dispProf${field}`).innerText;
}
function saveProfileField(field) {
    const v = document.getElementById(`inpProf${field}`).value;
    const u = adminUsers.find(x => x.id === currentAdmin.id);
    if (field === 'Email' && !v.includes('@')) return showToast('E-mail inválido', true);
    if (field === 'Name') u.name = v;
    if (field === 'Email') u.email = v;
    if (field === 'Doc') u.fiscalDocument = v;
    localStorage.setItem('tecapp_admin_users', JSON.stringify(adminUsers));

    document.getElementById(`dispProf${field}`).innerText = v || 'Não informado';
    document.getElementById(`dispProf${field}`).style.display = 'block';
    document.getElementById(`editProf${field}`).style.display = 'none';
    loadAdminProfile(); showToast('Perfil atualizado!');
    if (field === 'Name') document.getElementById('profModalTitleName').innerText = v;
}
function updateProfilePassword() {
    const u = adminUsers.find(x => x.id === currentAdmin.id);
    const o = document.getElementById('oldPass').value, n = document.getElementById('newPass').value, c = document.getElementById('confirmNewPass').value;
    if (o !== u.password) return showToast('Senha atual incorreta', true);
    if (n.length < 6) return showToast('A nova senha precisa ter no mínimo 6 caracteres', true);
    if (n !== c) return showToast('Confirmação de senha não confere', true);
    u.password = n; localStorage.setItem('tecapp_admin_users', JSON.stringify(adminUsers));
    document.getElementById('passChangeArea').style.display = 'none'; showToast('Senha alterada com sucesso!');
}
function handleProfileAvatarUpload(e) {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader(); reader.onload = ev => {
        const u = adminUsers.find(x => x.id === currentAdmin.id);
        u.avatar = ev.target.result; localStorage.setItem('tecapp_admin_users', JSON.stringify(adminUsers));
        document.getElementById('profModalAvatar').src = ev.target.result; loadAdminProfile(); showToast('Avatar atualizado!');
    }; reader.readAsDataURL(file);
}

// ====== EQUIPE ADMINISTRATIVA ======
function renderTeamTable() {
    if (!checkRole(['Dono'])) return showMainSection('mainAppsList');
    const tbody = document.querySelector('#teamTable tbody'); tbody.innerHTML = '';
    const q = document.getElementById('searchTeam').value.toLowerCase();
    const f = document.getElementById('filterTeam').value;
    let users = adminUsers.filter(x => (x.name.toLowerCase().includes(q) || x.email.toLowerCase().includes(q)) && (f === 'all' || x.role === f));

    document.getElementById('stUsers').innerText = adminUsers.length;
    document.getElementById('stActive').innerText = adminUsers.filter(x => x.status === 'Ativo').length;
    document.getElementById('stBlocked').innerText = adminUsers.filter(x => x.status === 'Bloqueado').length;
    document.getElementById('stLogins').innerText = adminLogs.filter(x => x.date === new Date().toLocaleDateString() && x.status === 'Sucesso').length;

    users.forEach(u => {
        tbody.innerHTML += `
            <tr>
                <td><div style="display:flex;align-items:center;gap:12px;"><img src="${u.avatar || 'imagens/imagenspng.png'}" style="width:32px;height:32px;border-radius:50%;object-fit:cover;"><div><div style="font-weight:600;">${u.name}</div><div style="font-size:12px;color:var(--text-sec);">${u.email}</div></div></div></td>
                <td><span class="badge badge-category">${u.role}</span></td>
                <td><span class="badge ${u.status === 'Ativo' ? 'badge-active' : 'badge-draft'}">${u.status}</span></td>
                <td style="font-size:13px;">${u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleString() : 'Nunca'}</td>
                <td>
                    <button class="btn btn-outline btn-sm" onclick="editTeamUser('${u.id}')" ${u.role === 'Dono' && u.id !== currentAdmin.id ? 'disabled' : ''}><i data-lucide="edit"></i></button>
                    ${u.status === 'Ativo' ? `<button class="btn btn-outline btn-sm" style="color:var(--red);" onclick="blockTeamUser('${u.id}', true)" ${u.role === 'Dono' ? 'disabled' : ''}><i data-lucide="lock"></i></button>` : `<button class="btn btn-outline btn-sm" style="color:var(--green-main);" onclick="blockTeamUser('${u.id}', false)"><i data-lucide="unlock"></i></button>`}
                    <button class="btn btn-outline btn-sm" onclick="resetTeamPass('${u.id}')" ${u.role === 'Dono' && u.id !== currentAdmin.id ? 'disabled' : ''}><i data-lucide="key"></i></button>
                    <button class="btn btn-outline btn-sm" style="color:var(--red);" onclick="delTeamUser('${u.id}')" ${u.role === 'Dono' ? 'disabled' : ''}><i data-lucide="trash"></i></button>
                </td>
            </tr>`;
    }); lucide.createIcons();
}
function saveTeamUser() {
    if (!checkRole(['Dono'])) return;
    const id = document.getElementById('tuId').value;
    const n = document.getElementById('tuName').value, e = document.getElementById('tuEmail').value, p = document.getElementById('tuPass').value, r = document.getElementById('tuRole').value;
    if (!n || !e) return showToast('Nome e e-mail são obrigatórios', true);

    if (id) {
        const u = adminUsers.find(x => x.id === id); u.name = n; u.email = e; u.role = r; if (p) u.password = p;
        showToast('Usuário atualizado!');
    } else {
        if (p.length < 6) return showToast('Senha mínima de 6 caracteres', true);
        adminUsers.push({ id: generateId(), name: n, email: e, password: p, role: r, status: 'Ativo', avatar: '', fiscalDocument: '', authMethod: 'Email/Senha', accountCreatedAt: new Date().toISOString(), lastLoginAt: '', loginCount: 0 });
        showToast('Usuário criado!');
    }
    localStorage.setItem('tecapp_admin_users', JSON.stringify(adminUsers)); closeModal('novoAdminModal'); renderTeamTable();
}
function editTeamUser(id) {
    const u = adminUsers.find(x => x.id === id); document.getElementById('tuId').value = u.id; document.getElementById('tuName').value = u.name; document.getElementById('tuEmail').value = u.email; document.getElementById('tuPass').value = ''; document.getElementById('tuRole').value = u.role; openModal('novoAdminModal');
}
function blockTeamUser(id, block) { const u = adminUsers.find(x => x.id === id); u.status = block ? 'Bloqueado' : 'Ativo'; localStorage.setItem('tecapp_admin_users', JSON.stringify(adminUsers)); renderTeamTable(); showToast(block ? 'Usuário bloqueado' : 'Usuário desbloqueado'); }
function delTeamUser(id) { if (!confirm('Excluir este usuário permanentemente?')) return; adminUsers = adminUsers.filter(x => x.id !== id); localStorage.setItem('tecapp_admin_users', JSON.stringify(adminUsers)); renderTeamTable(); showToast('Usuário excluído'); }
function resetTeamPass(id) {
    const np = prompt('Digite a nova senha (mín 6 chars):'); if (!np || np.length < 6) return showToast('Senha inválida', true);
    const u = adminUsers.find(x => x.id === id); u.password = np; localStorage.setItem('tecapp_admin_users', JSON.stringify(adminUsers)); showToast('Senha resetada com sucesso');
}

// ====== LOGS DE ACESSO ======
function renderLogsTable() {
    if (!checkRole(['Dono'])) return showMainSection('mainAppsList');
    const tbody = document.querySelector('#logsTable tbody'); tbody.innerHTML = '';
    adminLogs.slice().reverse().forEach(l => {
        tbody.innerHTML += `<tr>
            <td style="font-size:13px;">${l.date} às ${l.time}</td>
            <td><div style="font-weight:600;">${l.name}</div><div style="font-size:12px;color:var(--text-sec);">${l.email}</div></td>
            <td><span class="badge ${l.status === 'Sucesso' ? 'badge-active' : 'badge-draft'}">${l.status}</span></td>
            <td style="font-size:12px;color:var(--text-sec);">${l.ip}<br>${l.browser}</td>
        </tr>`;
    }); lucide.createIcons();
}

function openThemeModal() { document.getElementById('sysThemeSelect').value = localStorage.getItem('tecapp_theme_preference') || 'system'; openModal('themeModal'); }
function saveSystemTheme() { localStorage.setItem('tecapp_theme_preference', document.getElementById('sysThemeSelect').value); checkSystemTheme(); closeModal('themeModal'); showToast('Tema aplicado'); }
function checkSystemTheme() { const t = localStorage.getItem('tecapp_theme_preference') || 'system'; if (t === 'dark' || (t === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)) document.documentElement.setAttribute('data-theme', 'dark'); else document.documentElement.removeAttribute('data-theme'); }

// ====== MAIN DASHBOARD ======
function renderApps() {
    const grid = document.getElementById('apps-grid'); grid.innerHTML = '';
    if (appsData.length === 0) { grid.style.display = 'none'; document.getElementById('empty-state').style.display = 'block'; return; }
    grid.style.display = 'grid'; document.getElementById('empty-state').style.display = 'none';
    appsData.forEach(app => {
        const demoLink = `https://demo.tecapp.app/${app.id}`;
        const creationDate = app.updatedAt ? new Date(app.updatedAt).toLocaleDateString('pt-BR') : new Date().toLocaleDateString('pt-BR');

        grid.innerHTML += `
            <div class="app-card novo-card">
                <div class="nc-header">
                    ${app.logo ? `<img src="${app.logo}" class="nc-logo">` : `<div class="nc-logo-placeholder">${app.name.charAt(0)}</div>`}
                    <div class="nc-info">
                        <h3>${app.name}</h3>
                        <p>Criado em: ${creationDate}</p>
                    </div>
                </div>
                
                <div class="nc-link-box">
                    <label>Link de acesso:</label>
                    <div class="nc-link-row">
                        <input type="text" readonly value="${app.publicUrl}">
                        <button class="nc-btn-copy" onclick="navigator.clipboard.writeText('${app.publicUrl}'); showToast('Link copiado!')" title="Copiar"><i data-lucide="copy"></i></button>
                        <button class="nc-btn-open" onclick="window.open('${app.publicUrl}', '_blank')" title="Abrir App"><i data-lucide="external-link"></i></button>
                    </div>
                </div>
                
                <div class="nc-actions">
                    <button class="nc-btn-editar" onclick="openAppDashboard('${app.id}')"><i data-lucide="edit-2"></i> Editar</button>
                    <button class="nc-btn-produtos" onclick="openAppSection('${app.id}', 'produtos')"><i data-lucide="package"></i> Produtos</button>
                    <div class="nc-duo">
                        <button class="nc-btn-feed" onclick="openAppSection('${app.id}', 'comunidade')"><i data-lucide="message-square"></i> Feed</button>
                        <button class="nc-btn-comunidade" onclick="openAppSection('${app.id}', 'membros')"><i data-lucide="users"></i> Comunidade</button>
                    </div>
                    <button class="nc-btn-notif" onclick="openAppSection('${app.id}', 'avisos')"><i data-lucide="bell"></i> Notificações</button>
                    <button class="nc-btn-apagar" onclick="deleteAppFromCard('${app.id}')"><i data-lucide="trash"></i> Apagar</button>
                </div>
            </div>`;
    }); lucide.createIcons();
}

function openAppSection(appId, tab) {
    openAppDashboard(appId);
    setTimeout(() => { switchDashTab(tab); }, 100);
}

function deleteAppFromCard(appId) {
    if (confirm('Tem certeza? Isso apagará o app e todos os seus dados.')) {
        appsData = appsData.filter(a => a.id !== appId);
        saveData();
        renderApps();
        showToast('App removido.');
    }
}
function filterApps() {
    const s = document.getElementById('search-input').value.toLowerCase(), st = document.getElementById('status-filter').value;
    document.querySelectorAll('.app-card').forEach(c => {
        const matchS = c.querySelector('.card-title').innerText.toLowerCase().includes(s);
        const matchSt = st === 'todos' || (st === 'ativo' && c.querySelector('.badge-active')) || (st === 'rascunho' && c.querySelector('.badge-draft'));
        c.style.display = matchS && matchSt ? 'flex' : 'none';
    });
}
function openNovoAppModal() { if (!checkRole(['Dono', 'Admin'])) return; document.getElementById('appName').value = ''; openModal('appModal'); }
function saveApp() {
    if (!checkRole(['Dono', 'Admin'])) return;
    const name = document.getElementById('appName').value.trim(); if (!name) return showToast('Nome obrigatório', true);
    const id = generateId();
    const publicId = generatePublicId();
    const slug = generateSlug(name);
    const newApp = { id, publicId, slug, publicUrl: `https://tecapps.site/app/${slug}-${publicId}`, publicStatus: 'Publicado', name, description: '', status: 'Ativo', category: 'Área de Membros', logo: '', color: '#16A34A', secondaryColor: '#111827', topBarColor: '#FFFFFF', bottomBarColor: '#FFFFFF', themeMode: 'Claro', appearanceSettings: { borderRadius: '16px', buttonStyle: 'solid', font: 'Inter' }, homeSettings: { visibleSections: { cards: true, cursos: true, entregaveis: true, pdfs: true, comunidade: true, avisos: true } }, enabledAreas: { cursos: true, pdfs: true, entregaveis: true, comunidade: true, avisos: true, membros: true }, studentAccess: 'email_password', settings: { allowFreeSignup: true, requireApproval: false, loginMessage: '', loginBtnColor: '#16A34A' }, languageSettings: { defaultLanguage: 'pt-BR', allowStudentChangeLanguage: true }, createdAt: new Date().toISOString(), genericLink: `tecapp.com/app/${id}`, cursos: [], pdfs: [], entregaveis: [], avisos: [], dominios: [], integracoes: [], communityPosts: [], products: [], students: [] };
    appsData.push(newApp); saveData(); renderApps(); closeModal('appModal'); openAppDashboard(id); showToast('App criado!');
}
function handleImageUpload(e, targetId) {
    const file = e.target.files[0]; if (!file) return;
    const reader = new FileReader(); reader.onload = ev => {
        const el = document.getElementById(targetId); el.style.backgroundImage = `url(${ev.target.result})`; el.dataset.base64 = ev.target.result;
    }; reader.readAsDataURL(file);
}

// ====== TEMPLATES ======
function openTemplatesGallery() { document.getElementById('mainAppsList').style.display = 'none'; document.getElementById('mainTemplatesGallery').style.display = 'block'; renderTemplates(); }
function renderTemplates() {
    const grid = document.getElementById('templates-grid'); grid.innerHTML = '';
    if (templatesData.length === 0) grid.innerHTML = '<p class="text-muted" style="grid-column:1/-1;">Nenhum template salvo ainda. Salve um app como template primeiro.</p>';
    templatesData.forEach(t => {
        grid.innerHTML += `<div class="app-card"><div class="card-header"><div class="card-info"><h3 class="card-title">${t.name} Template</h3></div></div><div class="card-actions"><button class="btn btn-primary btn-sm" onclick="useTemplate('${t.id}')">Usar Template</button><button class="btn btn-outline btn-sm" onclick="deleteTemplate('${t.id}')"><i data-lucide="trash" style="color:red; margin:0;"></i></button></div></div>`;
    }); lucide.createIcons();
}
function saveAsTemplate() {
    const app = appsData.find(a => a.id === currentAppId); if (!app) return;
    templatesData.push({ ...JSON.parse(JSON.stringify(app)), id: generateId(), name: app.name }); saveData(); showToast('Template salvo!');
}
function deleteTemplate(id) { if (!checkRole(['Dono', 'Admin'])) return; templatesData = templatesData.filter(t => t.id !== id); saveData(); renderTemplates(); }
function useTemplate(id) {
    if (!checkRole(['Dono', 'Admin'])) return;
    const t = templatesData.find(x => x.id === id); if (!t) return;
    const newApp = { ...JSON.parse(JSON.stringify(t)), id: generateId(), name: t.name + ' (Cópia)', createdAt: new Date().toISOString() };
    appsData.push(newApp); saveData(); renderApps(); showMainSection('mainAppsList'); openAppDashboard(newApp.id); showToast('App criado via template!');
}

function deleteCurrentApp() {
    if (!checkRole(['Dono'])) return;
    appsData = appsData.filter(x => x.id !== currentAppId); saveData(); tryCloseAppDashboard(); showToast('App excluído');
}

function toggleAppPublishStatus() {
    const app = appsData.find(a => a.id === currentAppId);
    if (app.publicStatus === 'Publicado') {
        app.publicStatus = 'Despublicado';
        showToast('App despublicado');
    } else {
        app.publicStatus = 'Publicado';
        showToast('App publicado com sucesso');
    }
    saveData();
    loadTabData('visao-geral');
}

function openPublicUrlDemo() {
    const app = appsData.find(a => a.id === currentAppId);
    window.open(app.publicUrl, '_blank');
}

// ====== SAAS APP DASHBOARD ======
function openAppDashboard(id) {
    currentAppId = id; const app = appsData.find(a => a.id === id); if (!app) return;
    document.getElementById('dashAppName').innerText = app.name; document.getElementById('breadAppName').innerText = app.name;
    document.getElementById('dashAppStatus').innerText = app.status; document.getElementById('dashAppStatus').className = `badge ${app.status === 'Ativo' ? 'badge-active' : 'badge-draft'}`;
    document.getElementById('dashAppLogo').src = app.logo || 'imagens/imagenspng.png';
    document.getElementById('appDashboard').classList.add('active'); switchDashTab('visao-geral');
}
function tryCloseAppDashboard() { document.getElementById('appDashboard').classList.remove('active'); currentAppId = null; renderApps(); }
function switchDashTab(tabId) {
    if (currentAdmin.role === 'Visualizador' && ['publicacao', 'aparencia', 'home', 'idiomas', 'dominios', 'integracoes', 'configuracoes'].includes(tabId)) {
        return showToast('Você é Visualizador e não tem acesso a edições.', true);
    }

    document.querySelectorAll('.dash-nav-item').forEach(el => el.classList.remove('active'));
    const btn = document.querySelector(`.dash-nav-item[onclick="switchDashTab('${tabId}')"]`); if (btn) btn.classList.add('active');
    document.querySelectorAll('.dash-tab-content').forEach(el => el.classList.remove('active'));
    const tab = document.getElementById(`dash-${tabId}`); if (tab) tab.classList.add('active');

    const names = { 'visao-geral': 'Visão Geral', 'publicacao': 'Publicação', 'aparencia': 'Aparência', 'home': 'Home do App', 'idiomas': 'Idiomas', 'cursos': 'Cursos', 'pdfs': 'PDFs', 'entregaveis': 'Entregáveis', 'produtos': 'Produtos', 'comunidade': 'Comunidade', 'avisos': 'Avisos', 'membros': 'Membros', 'login-aluno': 'Login do Aluno', 'dominios': 'Domínios', 'integracoes': 'Integrações', 'configuracoes': 'Configurações' };
    document.getElementById('breadCurrentTab').innerText = names[tabId] || tabId;
    loadTabData(tabId); triggerLivePreview();
}

function loadTabData(t) {
    const app = appsData.find(a => a.id === currentAppId); if (!app) return;
    if (t === 'visao-geral') {
        document.getElementById('vg-alunos').innerText = (app.students || []).length; document.getElementById('vg-cursos').innerText = (app.cursos || []).length; document.getElementById('vg-pdfs').innerText = (app.pdfs || []).length; document.getElementById('vg-entregaveis').innerText = (app.entregaveis || []).length;
        document.getElementById('vgPublicUrlInput').value = app.publicUrl;
        const btn = document.getElementById('vgTogglePublishBtn');
        if (app.publicStatus === 'Publicado') {
            btn.innerHTML = '<i data-lucide="power"></i> Despublicar';
            btn.style.color = 'var(--red)';
        } else {
            btn.innerHTML = '<i data-lucide="power"></i> Publicar';
            btn.style.color = 'var(--green-main)';
        }
        lucide.createIcons();
    }
    if (t === 'publicacao') {
        document.getElementById('pubGenericLink').innerText = app.genericLink;
        const dom = (app.dominios || []).find(d => d.status === 'Conectado');
        document.getElementById('pubDomainStatus').innerHTML = dom ? `<span style="color:var(--green-main);"><i data-lucide="check-circle" style="width:14px;"></i> ${dom.main}</span>` : 'Nenhum domínio conectado.'; lucide.createIcons();
    }
    if (t === 'aparencia') {
        const ap = app.appearanceSettings || { borderRadius: '16px', buttonStyle: 'solid', font: 'Inter' };
        document.getElementById('apaMainColor').value = app.color || '#16A34A'; document.getElementById('apaSecColor').value = app.secondaryColor || '#111827';
        document.getElementById('apaTopColor').value = app.topBarColor || '#FFFFFF'; document.getElementById('apaBotColor').value = app.bottomBarColor || '#FFFFFF';
        document.getElementById('apaThemeMode').value = app.themeMode || 'Claro'; document.getElementById('apaBtnStyle').value = ap.buttonStyle;
        document.getElementById('apaRadius').value = ap.borderRadius; document.getElementById('apaFont').value = ap.font;
    }
    if (t === 'home') {
        const hs = app.homeSettings || { visibleSections: {} };

        for (let i = 1; i <= 3; i++) {
            const b = (app.banners || []).find(x => x.position === i);
            document.getElementById('b' + i + 'Title').value = b?.title || '';
            document.getElementById('b' + i + 'Link').value = b?.link || '';
            if (b?.image) { document.getElementById('b' + i + 'Img').style.backgroundImage = `url(${b.image})`; document.getElementById('b' + i + 'Img').dataset.base64 = b.image; } else { document.getElementById('b' + i + 'Img').style.backgroundImage = ''; delete document.getElementById('b' + i + 'Img').dataset.base64; }
        }

        const sup = app.supportChannels || {};
        document.getElementById('supEmail').value = sup.email || '';
        document.getElementById('supWa').value = sup.whatsapp || '';
        document.getElementById('supEnEmail').checked = sup.enabledEmail !== false;
        document.getElementById('supEnWa').checked = sup.enabledWhatsapp !== false;
        if (sup.icon) { document.getElementById('supIcon').style.backgroundImage = `url(${sup.icon})`; document.getElementById('supIcon').dataset.base64 = sup.icon; } else { document.getElementById('supIcon').style.backgroundImage = ''; delete document.getElementById('supIcon').dataset.base64; }

        document.getElementById('hsCards').checked = hs.visibleSections?.cards !== false; document.getElementById('hsCursos').checked = hs.visibleSections?.cursos !== false;
        document.getElementById('hsPdfs').checked = hs.visibleSections?.pdfs !== false; document.getElementById('hsEntregaveis').checked = hs.visibleSections?.entregaveis !== false;
        document.getElementById('hsComunidade').checked = hs.visibleSections?.comunidade !== false; document.getElementById('hsAvisos').checked = hs.visibleSections?.avisos !== false;
    }
    if (t === 'cursos') { renderCursosList(); }
    if (t === 'pdfs') { renderPdfsList(); }
    if (t === 'entregaveis') { renderEntList(); }
    if (t === 'produtos') { renderProdList(); }
    if (t === 'comunidade') { renderComList(); }
    if (t === 'avisos') { renderAvisoList(); }
    if (t === 'membros') { renderMembrosList(); }
    if (t === 'dominios') { renderDominiosList(); }
    if (t === 'integracoes') { renderIntList(); }
    if (t === 'login-aluno') {
        document.getElementById('logAccessType').value = app.studentAccess || 'email_password'; document.getElementById('logFreeSignup').value = app.settings?.allowFreeSignup ? 'true' : 'false';
        document.getElementById('logApproval').value = app.settings?.requireApproval ? 'true' : 'false'; document.getElementById('logMsg').value = app.settings?.loginMessage || ''; document.getElementById('logBtnColor').value = app.settings?.loginBtnColor || '#16A34A';
    }
    if (t === 'idiomas') { document.getElementById('langDefault').value = app.languageSettings?.defaultLanguage || 'pt-BR'; document.getElementById('langAllowStudent').value = app.languageSettings?.allowStudentChangeLanguage ? 'true' : 'false'; }
    if (t === 'configuracoes') {
        document.getElementById('cfgName').value = app.name; document.getElementById('cfgStatus').value = app.status; document.getElementById('cfgDesc').value = app.description || '';
        if (app.logo) { document.getElementById('cfgLogo').style.backgroundImage = `url(${app.logo})`; document.getElementById('cfgLogo').dataset.base64 = app.logo; } else { document.getElementById('cfgLogo').style.backgroundImage = ''; delete document.getElementById('cfgLogo').dataset.base64; }
    }
}

function saveCurrentSection() {
    if (currentAdmin.role === 'Visualizador') return showToast('Permissão de Visualizador apenas.', true);
    const app = appsData.find(a => a.id === currentAppId); if (!app) return;
    const t = document.querySelector('.dash-tab-content.active').id.replace('dash-', '');

    if (!checkRole(['Dono', 'Admin']) && ['aparencia', 'home', 'login-aluno', 'idiomas', 'configuracoes'].includes(t)) {
        return showToast('Você não tem permissão para editar configurações globais do app.', true);
    }

    if (t === 'aparencia') {
        app.color = document.getElementById('apaMainColor').value; app.secondaryColor = document.getElementById('apaSecColor').value; app.topBarColor = document.getElementById('apaTopColor').value; app.bottomBarColor = document.getElementById('apaBotColor').value; app.themeMode = document.getElementById('apaThemeMode').value;
        app.appearanceSettings = { buttonStyle: document.getElementById('apaBtnStyle').value, borderRadius: document.getElementById('apaRadius').value, font: document.getElementById('apaFont').value };
    }
    else if (t === 'home') {
        app.homeSettings = {
            visibleSections: { cards: document.getElementById('hsCards').checked, cursos: document.getElementById('hsCursos').checked, pdfs: document.getElementById('hsPdfs').checked, entregaveis: document.getElementById('hsEntregaveis').checked, comunidade: document.getElementById('hsComunidade').checked, avisos: document.getElementById('hsAvisos').checked }
        };
        app.banners = [];
        for (let i = 1; i <= 3; i++) {
            let img = document.getElementById('b' + i + 'Img')?.dataset.base64 || '';
            let lnk = document.getElementById('b' + i + 'Link')?.value || '';
            let tit = document.getElementById('b' + i + 'Title')?.value || '';
            if (img || lnk || tit) app.banners.push({ id: 'b' + i, position: i, title: tit, image: img, link: lnk, active: true });
        }
        app.supportChannels = {
            email: document.getElementById('supEmail')?.value || '',
            whatsapp: document.getElementById('supWa')?.value || '',
            enabledEmail: document.getElementById('supEnEmail')?.checked || false,
            enabledWhatsapp: document.getElementById('supEnWa')?.checked || false,
            icon: document.getElementById('supIcon')?.dataset.base64 || ''
        };
    }
    else if (t === 'login-aluno') {
        app.studentAccess = document.getElementById('logAccessType').value; app.settings = { ...app.settings, allowFreeSignup: document.getElementById('logFreeSignup').value === 'true', requireApproval: document.getElementById('logApproval').value === 'true', loginMessage: document.getElementById('logMsg').value, loginBtnColor: document.getElementById('logBtnColor').value };
    }
    else if (t === 'idiomas') {
        app.languageSettings = { defaultLanguage: document.getElementById('langDefault').value, allowStudentChangeLanguage: document.getElementById('langAllowStudent').value === 'true' };
    }
    else if (t === 'configuracoes') {
        app.name = document.getElementById('cfgName').value; app.status = document.getElementById('cfgStatus').value; app.description = document.getElementById('cfgDesc').value; app.logo = document.getElementById('cfgLogo').dataset.base64 || '';
        document.getElementById('dashAppName').innerText = app.name; document.getElementById('dashAppLogo').src = app.logo || 'imagens/imagenspng.png'; document.getElementById('dashAppStatus').innerText = app.status; document.getElementById('dashAppStatus').className = `badge ${app.status === 'Ativo' ? 'badge-active' : 'badge-draft'}`;
    }
    saveData(); showToast('Alterações salvas!'); triggerLivePreview();
}

// ====== LIVE PREVIEW ======
function triggerLivePreview() {
    const app = appsData.find(a => a.id === currentAppId); if (!app) return;

    // Fallback logic to read from DOM if active, else from memory
    const getVal = (id, obj, field, def) => document.getElementById(id) ? (document.getElementById(id).type === 'checkbox' ? document.getElementById(id).checked : document.getElementById(id).value) : (obj && obj[field] !== undefined ? obj[field] : def);

    const lang = getVal('langDefault', app.languageSettings, 'defaultLanguage', 'pt-BR');
    const t = i18n[lang] || i18n['pt-BR'];

    const isDark = getVal('apaThemeMode', app, 'themeMode', 'Claro') === 'Escuro';
    const mainColor = getVal('apaMainColor', app, 'color', '#16A34A');
    const topColor = getVal('apaTopColor', app, 'topBarColor', '#FFFFFF');
    const botColor = getVal('apaBotColor', app, 'bottomBarColor', '#FFFFFF');
    const font = getVal('apaFont', app.appearanceSettings, 'font', 'Inter');
    const radius = getVal('apaRadius', app.appearanceSettings, 'borderRadius', '16px');
    const btnStyle = getVal('apaBtnStyle', app.appearanceSettings, 'buttonStyle', 'solid');

    const appName = getVal('cfgName', app, 'name', 'Meu App');
    let logoImg = app.logo || ''; if (document.getElementById('cfgLogo') && document.getElementById('cfgLogo').dataset.base64) logoImg = document.getElementById('cfgLogo').dataset.base64;

    const btnCss = `padding:8px 16px; border-radius:${radius}; font-size:12px; font-weight:600; text-align:center; display:block; ` + (btnStyle === 'solid' ? `background:${mainColor}; color:white; border:none;` : btnStyle === 'outline' ? `background:transparent; border:1px solid ${mainColor}; color:${mainColor};` : `background:${mainColor}20; color:${mainColor}; border:none;`);
    const cardBg = isDark ? '#1F2937' : '#FFFFFF';
    const borderColor = isDark ? '#374151' : '#E5E7EB';
    const textColor = isDark ? '#F9FAFB' : '#111827';
    const cardCss = `background:${cardBg}; border:1px solid ${borderColor}; border-radius:${radius}; padding:16px; margin:0 16px 16px;`;

    // --- PREVIEW LOGIN ---
    const loginType = getVal('logAccessType', app, 'studentAccess', 'email_password');
    const loginMsg = getVal('logMsg', app.settings, 'loginMessage', t.loginMsg);
    const allowFreeSignup = getVal('logFreeSignup', app.settings, 'allowFreeSignup', true);

    let loginHtml = `<div style="height:100%; display:flex; flex-direction:column; justify-content:center; padding:24px; background:${isDark ? '#111827' : '#F9FAFB'}; color:${textColor}; font-family:${font}; text-align:center;">
        <div style="background:${cardBg}; border:1px solid ${borderColor}; border-radius:24px; padding:32px 24px; box-shadow:0 10px 25px rgba(0,0,0,0.05);">
            ${logoImg ? `<img src="${logoImg}" style="max-width:80px; margin:0 auto 16px; border-radius:8px;">` : ''}
            <h2 style="font-size:20px; font-weight:800; margin-bottom:4px;">${appName}</h2>
            <p style="font-size:13px; color:gray; margin-bottom:24px;">${loginMsg}</p>
            
            ${loginType === 'free_access' ? '' : `<input type="email" placeholder="${t.email}" style="width:100%; padding:12px; margin-bottom:12px; border:1px solid ${borderColor}; border-radius:${radius}; background:transparent; color:${textColor}; font-family:${font};">`}
            ${loginType === 'email_password' ? `<input type="password" placeholder="${t.password}" style="width:100%; padding:12px; margin-bottom:24px; border:1px solid ${borderColor}; border-radius:${radius}; background:transparent; color:${textColor}; font-family:${font};">` : ''}
            
            <div style="${btnCss} width:100%; cursor:pointer;">${t.signIn}</div>
            ${allowFreeSignup ? `<p style="margin-top:20px; font-size:12px; font-weight:600; color:${mainColor}; cursor:pointer;">${t.createAccess}</p>` : ''}
        </div>
    </div>`;

    if (document.getElementById('livePreviewLogin')) document.getElementById('livePreviewLogin').innerHTML = loginHtml;

    // --- PREVIEW HOME ---
    // --- PREVIEW HOME ---
    // Banners
    let bannersHtml = '';
    let hasBanners = false;
    for (let i = 1; i <= 3; i++) {
        let img = document.getElementById('b' + i + 'Img') ? document.getElementById('b' + i + 'Img').dataset.base64 : (app.banners?.find(b => b.position === i)?.image || '');
        let link = document.getElementById('b' + i + 'Link') ? document.getElementById('b' + i + 'Link').value : (app.banners?.find(b => b.position === i)?.link || '');
        let title = document.getElementById('b' + i + 'Title') ? document.getElementById('b' + i + 'Title').value : (app.banners?.find(b => b.position === i)?.title || '');

        // If image is missing but link is provided, we can't easily show a linked banner visually unless it's a URL to an image.
        // Let's assume link might be the image URL if base64 is missing
        let bgImg = img || (link.match(/\.(jpeg|jpg|gif|png)$/i) ? link : '');
        if (bgImg || title) {
            hasBanners = true;
            bannersHtml += `<div style="min-width:100%; scroll-snap-align: start; ${bgImg ? `background: linear-gradient(rgba(0,0,0,0.4), rgba(0,0,0,0.4)), url(${bgImg});` : `background: ${mainColor};`} background-size:cover; background-position:center; padding:40px 20px; color:white; text-align:center; position:relative;">
                <h2 style="font-size:18px; font-weight:800; margin-bottom:8px; position:relative; z-index:2;">${title || 'Banner ' + i}</h2>
                </div>`;
        }
    }

    let bannerCarousel = '';
    if (hasBanners) {
        bannerCarousel = `<div style="display:flex; overflow-x:auto; scroll-snap-type: x mandatory; margin-bottom:20px; scrollbar-width:none; border-radius: 0 0 ${radius} ${radius};">
            ${bannersHtml}
        </div>`;
    }

    let headerHtml = `<div style="padding:16px; background:${topColor}; border-bottom:1px solid ${borderColor}; display:flex; align-items:center; gap:12px; color:${isDark ? '#fff' : '#000'};"><img src="${logoImg || 'imagens/imagenspng.png'}" style="width:24px; height:24px; object-fit:contain;"> <span style="font-weight:800; font-size:14px;">${appName}</span></div>`;
    let navHtml = `<div style="position:absolute; bottom:0; width:100%; background:${botColor}; border-top:1px solid ${borderColor}; padding:10px 0 20px; display:flex; justify-content:space-around; color:${isDark ? '#fff' : '#000'}; font-size:10px;">
        <div style="display:flex;flex-direction:column;align-items:center;color:${mainColor};"><i data-lucide="home" style="width:18px;height:18px;margin-bottom:2px;"></i> ${t.home}</div>
        <div style="display:flex;flex-direction:column;align-items:center;opacity:0.6;"><i data-lucide="play-circle" style="width:18px;height:18px;margin-bottom:2px;"></i> ${t.courses}</div>
        <div style="display:flex;flex-direction:column;align-items:center;opacity:0.6;"><i data-lucide="user" style="width:18px;height:18px;margin-bottom:2px;"></i> ${t.profile}</div>
    </div>`;

    const hsCards = getVal('hsCards', app.homeSettings?.visibleSections, 'cards', true);
    const hsCursos = getVal('hsCursos', app.homeSettings?.visibleSections, 'cursos', true);
    const hsEnt = getVal('hsEntregaveis', app.homeSettings?.visibleSections, 'entregaveis', true);

    let contentHtml = '';
    if (hsCards) contentHtml += `<div style="display:flex; gap:12px; overflow-x:auto; padding:0 16px 16px; margin-top:${hasBanners ? 0 : '16px'};"><div style="${cardCss} min-width:120px; margin:0; padding:12px; text-align:center;"><i data-lucide="play" style="color:${mainColor}"></i><br><span style="font-size:12px; font-weight:800;">Continuar</span></div><div style="${cardCss} min-width:120px; margin:0; padding:12px; text-align:center;"><i data-lucide="file-text" style="color:${mainColor}"></i><br><span style="font-size:12px; font-weight:800;">${(app.pdfs || []).length} ${t.pdfs}</span></div></div>`;
    if (hsCursos) {
        const c = (app.cursos || []).filter(x => x.status === 'Publicado');
        contentHtml += `<h3 style="font-size:15px; margin:0 16px 12px; font-weight:800;">${t.courses}</h3>` + (c.length ? c.slice(0, 2).map(x => `<div style="${cardCss}">${x.cover ? `<img src="${x.cover}" style="width:100%; height:100px; object-fit:cover; border-radius:${radius}; margin-bottom:12px;">` : ''}<h4 style="font-size:14px; margin-bottom:8px; font-weight:800;">${x.title}</h4><div style="${btnCss} width:100%;">${t.access}</div></div>`).join('') : `<p style="padding:0 16px; font-size:12px; color:gray;">${t.noCourses}</p>`);
    }
    if (hsEnt) {
        const e = (app.entregaveis || []).filter(x => x.status === 'Publicado');
        contentHtml += `<h3 style="font-size:15px; margin:16px 16px 12px; font-weight:800;">${t.extras}</h3>` + (e.length ? e.slice(0, 2).map(x => `<div style="${cardCss} display:flex; align-items:center; gap:12px; padding:12px;"><div style="width:40px;height:40px;border-radius:${radius};background:rgba(128,128,128,0.1);display:flex;align-items:center;justify-content:center;">${x.img ? `<img src="${x.img}" style="width:100%;height:100%;object-fit:cover;border-radius:${radius};">` : '<i data-lucide="package"></i>'}</div><h4 style="font-size:13px; font-weight:800; flex:1;">${x.title}</h4></div>`).join('') : `<p style="padding:0 16px; font-size:12px; color:gray;">${t.noExtras}</p>`);
    }

    // Support Floating Button
    const supEnEmail = getVal('supEnEmail', app.supportChannels, 'enabledEmail', true);
    const supEnWa = getVal('supEnWa', app.supportChannels, 'enabledWhatsapp', true);
    let supIcon = app.supportChannels?.icon || ''; if (document.getElementById('supIcon') && document.getElementById('supIcon').dataset.base64) supIcon = document.getElementById('supIcon').dataset.base64;
    let supportHtml = '';
    if (supEnEmail || supEnWa) {
        supportHtml = `<div style="position:absolute; bottom:70px; right:16px; width:48px; height:48px; border-radius:50%; background:${mainColor}; color:white; display:flex; align-items:center; justify-content:center; box-shadow:0 4px 12px rgba(0,0,0,0.2); cursor:pointer;">
            ${supIcon ? `<img src="${supIcon}" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">` : `<i data-lucide="message-circle"></i>`}
        </div>`;
    }

    if (document.getElementById('livePreviewHome')) {
        document.getElementById('livePreviewHome').style.backgroundColor = isDark ? '#111827' : '#F9FAFB';
        document.getElementById('livePreviewHome').style.color = textColor;
        document.getElementById('livePreviewHome').style.fontFamily = font;
        document.getElementById('livePreviewHome').innerHTML = `<div style="height:100%; overflow-y:auto; position:relative; padding-bottom:60px;">${headerHtml}${bannerCarousel}${contentHtml}${supportHtml}${navHtml}</div>`;
        lucide.createIcons();
    }
}

// Function to handle image removals
function removeImage(previewId) {
    const previewEl = document.getElementById(previewId);
    if (previewEl) {
        previewEl.innerHTML = '';
        previewEl.removeAttribute('data-base64');
        const input = previewEl.parentElement.querySelector('input[type="file"]');
        if (input) input.value = '';
    }
    showToast('Arquivo removido com sucesso.');
}

// ====== CRUD LOGIC ======
function buildList(arr, renderFn) { const html = (arr || []).map(renderFn).join(''); return html || '<div class="text-muted" style="text-align:center; padding:20px;">Nenhum item cadastrado.</div>'; }

// Cursos
function renderCursosList() { document.getElementById('list-cursos').innerHTML = buildList(appsData.find(a => a.id === currentAppId).cursos, c => `<div class="data-item"><div class="data-info"><h5>${c.title} <span class="badge ${c.status === 'Publicado' ? 'badge-active' : 'badge-draft'}">${c.status}</span></h5><p>${(c.modules || []).length} módulos</p></div><div class="data-actions"><button class="btn btn-outline btn-sm" onclick="editCurso('${c.id}')">Editar</button><button class="btn btn-outline btn-sm" style="color:var(--red);" onclick="delCurso('${c.id}')"><i data-lucide="trash"></i></button></div></div>`); document.getElementById('form-curso').style.display = 'none'; document.getElementById('curso-estrutura').style.display = 'none'; lucide.createIcons(); }
function openNovoCurso() { if (currentAdmin.role === 'Visualizador') return; document.getElementById('curId').value = ''; document.getElementById('curTitle').value = ''; document.getElementById('curDesc').value = ''; document.getElementById('curCover').style.backgroundImage = ''; delete document.getElementById('curCover').dataset.base64; document.getElementById('form-curso').style.display = 'block'; document.getElementById('curso-estrutura').style.display = 'none'; }
function closeFormCurso() { document.getElementById('form-curso').style.display = 'none'; }
function saveCursoLocal() { if (currentAdmin.role === 'Visualizador') return; const app = appsData.find(a => a.id === currentAppId); const id = document.getElementById('curId').value || generateId(); const c = { id, title: document.getElementById('curTitle').value, desc: document.getElementById('curDesc').value, status: document.getElementById('curStatus').value, cover: document.getElementById('curCover').dataset.base64 || '' }; if (!app.cursos) app.cursos = []; const idx = app.cursos.findIndex(x => x.id === id); if (idx > -1) app.cursos[idx] = { ...app.cursos[idx], ...c }; else { c.modules = []; app.cursos.push(c); } saveData(); showToast('Curso salvo'); renderCursosList(); triggerLivePreview(); }
function delCurso(id) { if (currentAdmin.role === 'Visualizador') return; if (!confirm('Apagar?')) return; const app = appsData.find(a => a.id === currentAppId); app.cursos = app.cursos.filter(x => x.id !== id); saveData(); renderCursosList(); triggerLivePreview(); }
function editCurso(id) { const c = appsData.find(a => a.id === currentAppId).cursos.find(x => x.id === id); document.getElementById('curId').value = c.id; document.getElementById('curTitle').value = c.title; document.getElementById('curDesc').value = c.desc || ''; if (c.cover) { document.getElementById('curCover').style.backgroundImage = `url(${c.cover})`; document.getElementById('curCover').dataset.base64 = c.cover; } else { document.getElementById('curCover').style.backgroundImage = ''; delete document.getElementById('curCover').dataset.base64; } document.getElementById('curStatus').value = c.status; document.getElementById('form-curso').style.display = 'block'; document.getElementById('curso-estrutura').style.display = 'block'; document.getElementById('estCurTitle').innerText = c.title; renderModules(c.id); }
function renderModules(curId) { const c = appsData.find(a => a.id === currentAppId).cursos.find(x => x.id === curId); document.getElementById('list-modulos').innerHTML = (c.modules || []).map(m => `<div class="saas-panel" style="padding:16px; margin-bottom:12px;"><h5 style="display:flex; align-items:center; justify-content:space-between; color:${m.color || 'inherit'}"><span>${m.name}</span> <div class="color-picker-wrap" style="margin:0;"><input type="color" onchange="updateModColor('${curId}','${m.id}',this.value)" value="${m.color || '#111827'}"><i data-lucide="paintbrush" class="color-picker-icon" onclick="this.previousElementSibling.click()"></i></div></h5><div style="margin:12px 0;">${(m.lessons || []).map(l => `<div style="font-size:13px; padding:8px; border:1px solid var(--border); border-radius:4px; margin-bottom:4px;">Aula: ${l.title}</div>`).join('')}</div><button class="btn btn-outline btn-sm" onclick="addLesson('${curId}','${m.id}')">+ Aula</button></div>`).join(''); lucide.createIcons(); }
function updateModColor(curId, modId, color) { const c = appsData.find(a => a.id === currentAppId).cursos.find(x => x.id === curId); const m = c.modules.find(x => x.id === modId); m.color = color; saveData(); renderModules(curId); }
function addModule() { if (currentAdmin.role === 'Visualizador') return; const n = prompt('Nome do Módulo:'); if (n) { const c = appsData.find(a => a.id === currentAppId).cursos.find(x => x.id === document.getElementById('curId').value); c.modules.push({ id: generateId(), name: n, lessons: [] }); saveData(); renderModules(c.id); } }
function addLesson(curId, modId) { if (currentAdmin.role === 'Visualizador') return; const n = prompt('Nome da Aula:'); if (n) { const m = appsData.find(a => a.id === currentAppId).cursos.find(x => x.id === curId).modules.find(x => x.id === modId); m.lessons.push({ id: generateId(), title: n, type: 'Vídeo' }); saveData(); renderModules(curId); } }

// PDFs
function openNovoPdf() { if (currentAdmin.role === 'Visualizador') return; document.getElementById('pdfId').value = ''; document.getElementById('form-pdf').style.display = 'block'; } function closeFormPdf() { document.getElementById('form-pdf').style.display = 'none'; } function savePdfLocal() { const app = appsData.find(a => a.id === currentAppId); app.pdfs.push({ id: generateId(), title: document.getElementById('pdfTitle').value, status: document.getElementById('pdfStatus').value }); saveData(); renderPdfsList(); showToast('PDF salvo'); triggerLivePreview(); } function renderPdfsList() { document.getElementById('list-pdfs').innerHTML = buildList(appsData.find(a => a.id === currentAppId).pdfs, p => `<div class="data-item"><div class="data-info"><h5><i data-lucide="file-text"></i> ${p.title}</h5></div></div>`); lucide.createIcons(); }
// Entregaveis
function openNovoEnt() { if (currentAdmin.role === 'Visualizador') return; document.getElementById('entId').value = ''; document.getElementById('form-ent').style.display = 'block'; } function closeFormEnt() { document.getElementById('form-ent').style.display = 'none'; } function saveEntLocal() { const app = appsData.find(a => a.id === currentAppId); app.entregaveis.push({ id: generateId(), title: document.getElementById('entTitle').value, status: document.getElementById('entStatus').value }); saveData(); renderEntList(); showToast('Entregável salvo'); triggerLivePreview(); } function renderEntList() { document.getElementById('list-entregaveis').innerHTML = buildList(appsData.find(a => a.id === currentAppId).entregaveis, p => `<div class="data-item"><div class="data-info"><h5><i data-lucide="package"></i> ${p.title}</h5></div></div>`); lucide.createIcons(); }
// Avisos
function openNovoAviso() { if (currentAdmin.role === 'Visualizador') return; document.getElementById('avisoId').value = ''; document.getElementById('form-aviso').style.display = 'block'; } function closeFormAviso() { document.getElementById('form-aviso').style.display = 'none'; } function saveAvisoLocal() { const app = appsData.find(a => a.id === currentAppId); app.avisos.push({ id: generateId(), title: document.getElementById('avisoTitle').value }); saveData(); renderAvisoList(); showToast('Aviso salvo'); triggerLivePreview(); } function renderAvisoList() { document.getElementById('list-avisos').innerHTML = buildList(appsData.find(a => a.id === currentAppId).avisos, p => `<div class="data-item"><div class="data-info"><h5><i data-lucide="bell"></i> ${p.title}</h5></div></div>`); lucide.createIcons(); }
// Comunidade
function openNovoPost() { if (currentAdmin.role === 'Visualizador') return; document.getElementById('postId').value = ''; document.getElementById('form-post').style.display = 'block'; } function closeFormPost() { document.getElementById('form-post').style.display = 'none'; } function savePostLocal() { const app = appsData.find(a => a.id === currentAppId); app.communityPosts.push({ id: generateId(), content: document.getElementById('postContent').value }); saveData(); renderComList(); showToast('Post salvo'); triggerLivePreview(); } function renderComList() { document.getElementById('list-posts').innerHTML = buildList(appsData.find(a => a.id === currentAppId).communityPosts, p => `<div class="data-item"><div class="data-info"><h5><i data-lucide="message-square"></i> Post de Admin</h5><p>${p.content.substr(0, 40)}...</p></div></div>`); lucide.createIcons(); }
// Produtos
function openNovoProd() { if (currentAdmin.role === 'Visualizador') return; document.getElementById('prodId').value = ''; document.getElementById('form-prod').style.display = 'block'; } function closeFormProd() { document.getElementById('form-prod').style.display = 'none'; } function saveProdLocal() { const app = appsData.find(a => a.id === currentAppId); app.products.push({ id: generateId(), name: document.getElementById('prodName').value, plat: document.getElementById('prodPlatform').value }); saveData(); renderProdList(); showToast('Produto salvo'); } function renderProdList() { document.getElementById('list-produtos').innerHTML = buildList(appsData.find(a => a.id === currentAppId).products, p => `<div class="data-item"><div class="data-info"><h5><i data-lucide="shopping-bag"></i> ${p.name} <span class="badge badge-category">${p.plat}</span></h5></div></div>`); lucide.createIcons(); }
let pTags = []; function addProdTag() { const t = document.getElementById('prodIdInput').value; if (t) { pTags.push(t); document.getElementById('prodIdInput').value = ''; document.getElementById('prodTags').innerHTML = pTags.map(x => `<span class="tag-chip">${x}</span>`).join(''); } }

// Outros
function renderMembrosList() { document.getElementById('list-membros').innerHTML = buildList(appsData.find(a => a.id === currentAppId).students, s => `<div class="data-item"><div class="data-info"><h5>${s.name} <span class="badge ${s.status === 'Ativo' ? 'badge-active' : 'badge-draft'}">${s.status}</span></h5><p>${s.email}</p></div><div class="data-actions"><button class="btn btn-outline btn-sm">Aprovar</button><button class="btn btn-outline btn-sm" style="color:red;">Bloquear</button></div></div>`); lucide.createIcons(); }
function renderIntList() { document.getElementById('list-integracoes').innerHTML = buildList(appsData.find(a => a.id === currentAppId).integracoes, i => `<div class="data-item"><div class="data-info"><h5>${i.name} <span class="badge badge-category">${i.plat}</span></h5></div></div>`); lucide.createIcons(); }
function openNovaIntegracao() { if (currentAdmin.role !== 'Dono' && currentAdmin.role !== 'Admin') return; document.getElementById('intWebhook').value = `https://tecapp.com/webhook/${currentAppId}`; document.getElementById('form-integracao').style.display = 'block'; } function closeFormIntegracao() { document.getElementById('form-integracao').style.display = 'none'; } function testSaveIntegracao() { const app = appsData.find(a => a.id === currentAppId); app.integracoes.push({ id: generateId(), name: document.getElementById('intName').value, plat: document.getElementById('intPlat').value }); saveData(); renderIntList(); showToast('Conexão Simulada c/ Sucesso!'); closeFormIntegracao(); }

function renderDominiosList() { document.getElementById('list-dominios').innerHTML = buildList(appsData.find(a => a.id === currentAppId).dominios, d => `<div class="data-item"><div class="data-info"><h5><i data-lucide="globe"></i> ${d.main} <span class="badge ${d.status === 'Conectado' ? 'badge-active' : 'badge-draft'}">${d.status}</span></h5></div><div class="data-actions"><button class="btn btn-outline btn-sm" onclick="delDom('${d.id}')">Remover</button></div></div>`); lucide.createIcons(); }
function openNovoDominio() { if (currentAdmin.role !== 'Dono' && currentAdmin.role !== 'Admin') return; document.getElementById('form-dominio').style.display = 'block'; } function closeFormDominio() { document.getElementById('form-dominio').style.display = 'none'; } function updateDnsInstructions() { document.getElementById('dnsInstBox').innerHTML = document.getElementById('domType').value === 'sub' ? 'Tipo: CNAME<br>Nome: app<br>Valor: tecapp.pages.dev' : 'Tipo: A<br>Nome: @<br>Valor: 76.76.21.21'; }
function verifyDominioLocal() {
    const u = document.getElementById('domUrl').value; if (!u) return showToast('URL vazia', true);
    showToast('Verificando DNS...');
    setTimeout(() => {
        const app = appsData.find(a => a.id === currentAppId); app.dominios.push({ id: generateId(), main: u, status: 'Conectado' }); saveData(); renderDominiosList(); showToast('Domínio Conectado!'); closeFormDominio();
    }, 1000);
}
function delDom(id) { if (currentAdmin.role !== 'Dono' && currentAdmin.role !== 'Admin') return; const app = appsData.find(a => a.id === currentAppId); app.dominios = app.dominios.filter(x => x.id !== id); saveData(); renderDominiosList(); }

function copyGenericLink() { const app = appsData.find(a => a.id === currentAppId); navigator.clipboard.writeText(app.genericLink); showToast('Link copiado!'); }

// ====== PUBLIC APP PREVIEW ======
function startPreviewFlow(appId) {
    const app = appsData.find(a => a.id === appId); previewCurrentApp = app;
    const mode = app.studentAccess || 'email_password';
    const sessions = JSON.parse(localStorage.getItem('tecapp_student_sessions')) || {};
    currentStudent = sessions[app.id] || null;

    if (mode === 'free_access' || currentStudent) {
        document.getElementById('studentLoginScreen').style.display = 'none';
        document.getElementById('studentAppContent').style.display = 'block';
        openPreviewView();
    } else {
        document.getElementById('studentAppContent').style.display = 'none';
        document.getElementById('studentLoginScreen').style.display = 'flex';

        const lang = app.languageSettings?.defaultLanguage || 'pt-BR'; const t = i18n[lang];
        document.getElementById('slTitle').innerText = app.name; document.getElementById('slMsg').innerText = app.settings?.loginMessage || t.loginMsg;
        document.getElementById('slBtn').style.backgroundColor = app.settings?.loginBtnColor || '#16A34A'; document.getElementById('slBtn').innerText = t.signIn;
        document.getElementById('lblEmail').innerText = t.email; document.getElementById('lblPass').innerText = t.password; document.getElementById('slSignupLink').innerText = t.createAccess;
        document.getElementById('slPassBox').style.display = mode === 'email_password' ? 'block' : 'none'; document.getElementById('slSignupLink').style.display = app.settings?.allowFreeSignup ? 'block' : 'none';
        if (app.logo) { document.getElementById('slLogo').src = app.logo; document.getElementById('slLogo').style.display = 'block'; } else document.getElementById('slLogo').style.display = 'none';

        document.getElementById('previewView').classList.add('active'); document.body.style.overflow = 'hidden';
    }
}

function doStudentLogin() {
    const email = document.getElementById('slEmail').value; if (!email) return alert('E-mail obrigatório');
    const app = previewCurrentApp; let s = (app.students || []).find(x => x.email === email);
    if (!s) {
        if (app.settings?.allowFreeSignup) {
            s = { id: generateId(), name: 'Aluno Simulação', email, password: '', status: app.settings?.requireApproval ? 'Pendente' : 'Ativo' };
            if (!app.students) app.students = []; app.students.push(s); saveData();
            if (s.status === 'Pendente') return alert('Aguardando aprovação.');
        } else return alert('Acesso negado.');
    } else if (s.status !== 'Ativo') return alert(`Acesso bloqueado. Status: ${s.status}`);

    const sessions = JSON.parse(localStorage.getItem('tecapp_student_sessions')) || {}; sessions[app.id] = s; localStorage.setItem('tecapp_student_sessions', JSON.stringify(sessions));
    currentStudent = s; document.getElementById('studentLoginScreen').style.display = 'none'; document.getElementById('studentAppContent').style.display = 'block'; openPreviewView();
}
function logoutStudent() {
    const sessions = JSON.parse(localStorage.getItem('tecapp_student_sessions')) || {}; delete sessions[previewCurrentApp.id];
    localStorage.setItem('tecapp_student_sessions', JSON.stringify(sessions)); currentStudent = null;
    startPreviewFlow(previewCurrentApp.id);
}

function openPreviewView() {
    const app = previewCurrentApp; document.getElementById('previewView').classList.add('active'); document.body.style.overflow = 'hidden';
    const isDark = app.themeMode === 'Escuro'; const mainContent = document.getElementById('studentAppContent');
    mainContent.style.backgroundColor = isDark ? '#111827' : '#F9FAFB'; mainContent.style.color = isDark ? '#F9FAFB' : '#111827'; mainContent.style.fontFamily = app.appearanceSettings?.font || 'Inter';
    document.getElementById('prevHeader').style.backgroundColor = app.topBarColor || (isDark ? '#1F2937' : '#FFFFFF'); document.getElementById('prevHeader').style.color = isDark ? '#FFF' : '#000';
    document.getElementById('prevBotNav').style.backgroundColor = app.bottomBarColor || (isDark ? '#1F2937' : '#FFFFFF'); document.getElementById('prevBotNav').style.color = isDark ? '#FFF' : '#000';
    document.getElementById('prevAppName').innerText = app.name;
    if (app.logo) { document.getElementById('prevLogo').src = app.logo; document.getElementById('prevLogo').style.display = 'block'; } else document.getElementById('prevLogo').style.display = 'none';

    document.getElementById('pnav-cursos').style.display = app.enabledAreas.cursos ? 'flex' : 'none'; document.getElementById('pnav-entregaveis').style.display = app.enabledAreas.entregaveis ? 'flex' : 'none'; document.getElementById('pnav-comunidade').style.display = app.enabledAreas.comunidade ? 'flex' : 'none';
    const ls = app.languageSettings || {}; const sel = document.getElementById('studentLangSelector');
    if (ls.allowStudentChangeLanguage) { sel.style.display = 'block'; sel.value = currentStudent?.preferredLanguage || ls.defaultLanguage || 'pt-BR'; } else { sel.style.display = 'none'; }
    applyStudentLanguage(); renderPreviewTab('home', document.querySelector('.bot-nav-item'));
}

function changeStudentLang() {
    if (!currentStudent) return; currentStudent.preferredLanguage = document.getElementById('studentLangSelector').value;
    const sessions = JSON.parse(localStorage.getItem('tecapp_student_sessions')) || {}; sessions[previewCurrentApp.id] = currentStudent; localStorage.setItem('tecapp_student_sessions', JSON.stringify(sessions));
    applyStudentLanguage(); renderPreviewTab('home');
}
function applyStudentLanguage() {
    const app = previewCurrentApp; const lang = currentStudent?.preferredLanguage || app.languageSettings?.defaultLanguage || 'pt-BR'; const t = i18n[lang] || i18n['pt-BR'];
    document.getElementById('lblNavHome').innerText = t.home; document.getElementById('lblNavCursos').innerText = t.courses; document.getElementById('lblNavExtras').innerText = t.extras; document.getElementById('lblNavComunidade').innerText = t.community; document.getElementById('lblNavPerfil').innerText = t.profile;
    document.getElementById('studentAppContent').style.direction = lang === 'ar' ? 'rtl' : 'ltr';
}
function closePreview() { document.getElementById('previewView').classList.remove('active'); document.body.style.overflow = 'auto'; }

function renderPreviewTab(tabId, element) {
    if (element) { document.querySelectorAll('.bot-nav-item').forEach(el => el.classList.remove('active')); element.classList.add('active'); }
    const main = document.getElementById('prevMainContent'); main.innerHTML = ''; const app = previewCurrentApp;
    const lang = currentStudent?.preferredLanguage || app.languageSettings?.defaultLanguage || 'pt-BR'; const t = i18n[lang] || i18n['pt-BR'];
    const isDark = app.themeMode === 'Escuro'; const cardBg = isDark ? '#1F2937' : '#FFFFFF'; const borderColor = isDark ? '#374151' : '#E5E7EB';
    const btnCss = `padding:8px 16px; border-radius:${app.appearanceSettings?.borderRadius || '16px'}; font-size:12px; font-weight:600; background:${app.color}; color:white; border:none; text-align:center; display:inline-block;`;

    if (tabId === 'home') {
        const hs = app.homeSettings || { visibleSections: {} };
        let html = hs.bannerTitle || hs.bannerSubtitle ? `<div class="app-home-banner" style="${hs.bannerImage ? `background-image: linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.6)), url(${hs.bannerImage});` : `background-color: ${app.color};`}"><h1>${hs.bannerTitle || ''}</h1><p>${hs.bannerSubtitle || ''}</p>${hs.buttonText ? `<a href="#" style="${btnCss}">${hs.buttonText}</a>` : ''}</div>` : '';
        if (hs.visibleSections.cursos !== false && app.enabledAreas.cursos) {
            let pub = (app.cursos || []).filter(c => c.status === 'Publicado');
            if (pub.length) html += `<h3 style="margin:24px 20px 12px; font-weight:700;">Meus ${t.courses}</h3><div style="padding:0 20px;">${pub.slice(0, 3).map(c => `<div class="item-card" style="background:${cardBg}; border:1px solid ${borderColor}; border-radius:${app.appearanceSettings?.borderRadius || '16px'}; margin-bottom:16px;">${c.cover ? `<img src="${c.cover}">` : ''}<h4>${c.title}</h4><div style="${btnCss} width:100%; margin-top:12px;">${t.access}</div></div>`).join('')}</div>`;
        }
        main.innerHTML = html;
    }
    else if (tabId === 'perfil') {
        main.innerHTML = `<div style="padding:40px 20px; text-align:center;">
            <img src="${currentStudent?.avatar || 'imagens/imagenspng.png'}" style="width:80px;height:80px;border-radius:50%;object-fit:cover;border:2px solid ${borderColor};margin-bottom:12px;">
            <h3>${currentStudent?.name || 'Aluno'}</h3><p style="margin-bottom:32px;">${currentStudent?.email || ''}</p>
            <button class="btn btn-outline" style="color:var(--red); width:100%;" onclick="logoutStudent()">${t.logout}</button>
        </div>`;
    }
    else { main.innerHTML = `<div style="padding:40px; text-align:center; color:gray;">Área em construção.</div>`; }
    lucide.createIcons();
}
