// This script powers the private Deedert_Tech administration dashboard.

// The browser uses only the public Supabase key. Database Row Level Security
// decides which data this signed-in administrator is allowed to access.
const projectConfig = window.DEEDERT_CONFIG || {};
const supabaseClient =
  projectConfig.supabaseUrl && projectConfig.supabaseAnonKey && window.supabase
    ? window.supabase.createClient(
        projectConfig.supabaseUrl,
        projectConfig.supabaseAnonKey,
      )
    : null;

const applicationRoot = document.querySelector('#app');
let signedInUser = null;

// Each collection uses the same table layout, with fields defined in one place.
const collectionSettings = {
  products: {
    title: 'Product',
    fields: [
      ['name', 'Name', 'text', true],
      ['brand', 'Brand', 'text'],
      ['model', 'Model', 'text'],
      ['category', 'Category', 'text'],
      ['condition', 'Condition', 'select', ['Brand New', 'Fairly Used']],
      ['processor', 'Processor', 'text'],
      ['ram', 'RAM', 'text'],
      ['storage', 'Storage', 'text'],
      ['screen', 'Screen size', 'text'],
      ['price', 'Price (₦)', 'number'],
      ['availability', 'Availability', 'text'],
      ['image_url', 'Image URL', 'url'],
      ['description', 'Description', 'textarea'],
      ['is_active', 'Visible on website', 'checkbox'],
    ],
  },
  services: {
    title: 'Service',
    fields: [
      ['name', 'Name', 'text', true],
      ['category', 'Category', 'text'],
      ['price', 'Price (₦)', 'number'],
      ['availability', 'Availability', 'text'],
      ['image_url', 'Image URL', 'url'],
      ['icon', 'Icon', 'text'],
      ['description', 'Description', 'textarea', true],
      ['is_active', 'Visible on website', 'checkbox'],
    ],
  },
  news: {
    title: 'Post',
    fields: [
      ['title', 'Title', 'text', true],
      ['category', 'Category', 'text'],
      ['excerpt', 'Short description', 'textarea'],
      ['content', 'Article content', 'textarea'],
      ['image_url', 'Image URL', 'url'],
      ['is_published', 'Published', 'checkbox'],
    ],
  },
  gallery: {
    title: 'Gallery image',
    fields: [
      ['title', 'Title', 'text', true],
      ['category', 'Category', 'text'],
      ['image_url', 'Image URL', 'url', true],
      ['description', 'Description', 'textarea'],
    ],
  },
};

// Convert user-provided values to safe text before inserting them into HTML.
function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => {
    const entities = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return entities[character];
  });
}

// Show a helpful setup message when the Supabase URL and public key are missing.
function showConfigurationMessage() {
  document.querySelector('#login .status').textContent =
    'Supabase is not configured. Create config.js from config.example.js first.';
}

// Restore an existing sign-in, or show the login form for a new session.
async function checkExistingSession() {
  if (!supabaseClient) {
    showConfigurationMessage();
    return;
  }

  const { data } = await supabaseClient.auth.getSession();
  if (data.session) {
    await openDashboard(data.session.user);
  } else {
    connectLoginForm();
  }
}

// Sign in through Supabase Authentication and report errors beside the form.
function connectLoginForm() {
  const loginForm = document.querySelector('#login');

  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const submitButton = loginForm.querySelector('button');
    const status = loginForm.querySelector('.status');
    const credentials = Object.fromEntries(new FormData(loginForm));

    submitButton.disabled = true;
    status.textContent = 'Signing in…';

    const { data, error } = await supabaseClient.auth.signInWithPassword({
      email: credentials.email,
      password: credentials.password,
    });

    if (error) {
      status.textContent = error.message;
      submitButton.disabled = false;
      return;
    }

    await openDashboard(data.user);
  });
}

// Verify the user's role before showing private dashboard pages.
async function openDashboard(user) {
  signedInUser = user;

  const { data: profile, error } = await supabaseClient
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .maybeSingle();

  if (error) {
    console.error('Could not verify the signed-in user role:', error);
    await supabaseClient.auth.signOut();
    document.querySelector('#login .status').textContent =
      'Could not verify administrator access. Check profile table permissions and try again.';
    return;
  }

  if (!profile || !['admin', 'editor'].includes(profile.role)) {
    await supabaseClient.auth.signOut();
    document.querySelector('#login .status').textContent =
      'This account does not have administrator access.';
    return;
  }

  renderDashboardShell();
  await showDashboardPage('overview');
}

// Build the dashboard navigation once; the page content changes when a tab is selected.
function renderDashboardShell() {
  const navigationItems = [
    ['overview', '▦', 'Overview'],
    ['products', '▣', 'Products'],
    ['services', '⚙', 'Services'],
    ['news', '▤', 'News & blog'],
    ['gallery', '▧', 'Gallery'],
    ['messages', '✉', 'Messages'],
    ['service_requests', '⌘', 'Service requests'],
    ['settings', '⚙', 'Website settings'],
    ['payments', '▤', 'Payment settings'],
  ];

  applicationRoot.innerHTML = `
    <div class="dashboard">
      <aside class="sidebar">
        <div class="side-brand">
          <a class="brand" href="/">
            <span class="mark">D<span>.</span></span>
            <span>Deedert_Tech<small>ADMIN CONSOLE</small></span>
          </a>
        </div>
        <nav class="side-nav">
          ${navigationItems
            .map(
              ([page, icon, label]) =>
                `<button data-page="${page}">${icon} <span>${label}</span></button>`,
            )
            .join('')}
        </nav>
        <button class="logout" id="logout">↪ <span>Sign out</span></button>
      </aside>
      <main class="main">
        <header class="topbar">
          <h2 id="page-title">Overview</h2>
          <span class="admin-user">${escapeHtml(signedInUser.email)}</span>
        </header>
        <div class="content" id="content"></div>
      </main>
    </div>`;

  document.querySelectorAll('[data-page]').forEach((button) => {
    button.addEventListener('click', () => showDashboardPage(button.dataset.page));
  });

  document.querySelector('#logout').addEventListener('click', async () => {
    await supabaseClient.auth.signOut();
    window.location.reload();
  });
}

const pageTitles = {
  overview: 'Overview',
  products: 'Products',
  services: 'Services',
  news: 'News & blog',
  gallery: 'Gallery',
  messages: 'Customer messages',
  service_requests: 'Service requests',
  settings: 'Website settings',
  payments: 'Payment settings',
};

// Load the chosen page and keep the selected navigation item highlighted.
async function showDashboardPage(pageName) {
  document.querySelectorAll('[data-page]').forEach((button) => {
    button.classList.toggle('active', button.dataset.page === pageName);
  });
  document.querySelector('#page-title').textContent = pageTitles[pageName];

  const pageContent = document.querySelector('#content');
  pageContent.innerHTML = '<div class="panel empty">Loading…</div>';

  if (pageName === 'overview') return showOverview(pageContent);
  if (collectionSettings[pageName]) return showCollection(pageContent, pageName);
  if (pageName === 'messages' || pageName === 'service_requests') {
    return showInbox(pageContent, pageName);
  }
  if (pageName === 'settings' || pageName === 'payments') {
    return showSettings(pageContent, pageName);
  }
}

// Count records for the dashboard summary cards.
async function countTableRows(tableName) {
  const { count, error } = await supabaseClient
    .from(tableName)
    .select('*', { count: 'exact', head: true });
  return error ? '—' : count;
}

// Display totals and quick links for common administration tasks.
async function showOverview(pageContent) {
  const tables = [
    ['products', 'Products'],
    ['services', 'Services'],
    ['news', 'News & blog posts'],
    ['gallery', 'Gallery images'],
    ['messages', 'Customer messages'],
    ['service_requests', 'Service requests'],
  ];
  const totals = await Promise.all(tables.map(([table]) => countTableRows(table)));

  pageContent.innerHTML = `
    <div class="welcome">
      <h1>Welcome to your dashboard</h1>
      <p>Here is a quick look at what is happening on your website.</p>
    </div>
    <div class="stats">
      ${tables
        .map(
          ([, label], index) =>
            `<div class="stat"><small>${label}</small><b>${totals[index]}</b></div>`,
        )
        .join('')}
    </div>
    <div class="panel">
      <div class="panel-head"><h3>Quick actions</h3></div>
      <p style="color:#778394;font-size:12px">Add a product or service, share an update, or check a new enquiry.</p>
      <div class="toolbar">
        <button class="primary" data-shortcut="products">Add product</button>
        <button class="secondary" data-shortcut="services">Manage services</button>
        <button class="secondary" data-shortcut="messages">View messages</button>
      </div>
    </div>`;

  pageContent.querySelectorAll('[data-shortcut]').forEach((button) => {
    button.addEventListener('click', () => showDashboardPage(button.dataset.shortcut));
  });
}

// Load a collection table and create its add, edit, and delete controls.
async function showCollection(pageContent, tableName) {
  const collection = collectionSettings[tableName];
  const { data: rows, error } = await supabaseClient
    .from(tableName)
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    pageContent.innerHTML = `<div class="panel error">${escapeHtml(error.message)}</div>`;
    return;
  }

  pageContent.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <h3>${pageTitles[tableName]}</h3>
        <button class="primary" id="add-entry">+ Add ${collection.title.toLowerCase()}</button>
      </div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Name</th><th>Brand / category</th><th>Status</th><th>Price</th><th>Actions</th></tr></thead>
          <tbody>
            ${
              rows.length
                ? rows.map((row) => createCollectionRow(row, tableName)).join('')
                : '<tr><td colspan="5" class="empty">No entries yet. Add your first one.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    </div>
    <div id="editor-host"></div>`;

  document.querySelector('#add-entry').addEventListener('click', () => editEntry(tableName));
  pageContent.querySelectorAll('[data-edit]').forEach((button) => {
    button.addEventListener('click', () => {
      const selectedRow = rows.find((row) => String(row.id) === button.dataset.edit);
      editEntry(tableName, selectedRow);
    });
  });
  pageContent.querySelectorAll('[data-delete]').forEach((button) => {
    button.addEventListener('click', () => deleteEntry(tableName, button.dataset.delete));
  });
}

// Create one row in the product, service, article, or gallery table.
function createCollectionRow(row, tableName) {
  const displayName = row.name || row.title || row.filename || 'Untitled';
  const category = row.brand || row.category || '—';
  const isHidden = row.is_active === false || row.is_published === false;
  const status = isHidden ? 'Hidden' : 'Active';
  const price = row.price ? `₦${Number(row.price).toLocaleString()}` : '—';

  return `
    <tr>
      <td>${escapeHtml(displayName)}</td>
      <td>${escapeHtml(category)}</td>
      <td><span class="badge ${isHidden ? 'off' : ''}">${status}</span></td>
      <td>${price}</td>
      <td>
        <span class="actions">
          <button data-edit="${escapeHtml(row.id)}">Edit</button>
          <button class="del" data-delete="${escapeHtml(row.id)}">Delete</button>
        </span>
      </td>
    </tr>`;
}

// Ask before removing a record, then refresh the current collection page.
async function deleteEntry(tableName, recordId) {
  if (!window.confirm('Delete this item?')) return;

  const { error } = await supabaseClient
    .from(tableName)
    .delete()
    .eq('id', recordId);

  if (error) {
    window.alert(error.message);
    return;
  }

  await showDashboardPage(tableName);
}

// Build the form fields from the collection definition and save the entry.
function editEntry(tableName, existingRow = null) {
  const collection = collectionSettings[tableName];
  const editorHost = document.querySelector('#editor-host');

  editorHost.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <h3>${existingRow ? 'Edit' : 'Add'} ${collection.title}</h3>
        <button class="secondary" id="close-editor">Close</button>
      </div>
      <form id="entry-form" class="editor">
        ${collection.fields.map((field) => createFormField(field, existingRow)).join('')}
        <div class="editor-actions">
          <button class="primary">Save ${collection.title.toLowerCase()}</button>
          <span class="notice" aria-live="polite"></span>
        </div>
      </form>
    </div>`;

  document.querySelector('#close-editor').addEventListener('click', () => {
    editorHost.innerHTML = '';
  });
  document.querySelector('#entry-form').addEventListener('submit', (event) => {
    saveEntry(event, tableName, existingRow);
  });
}

// Return a labelled input for one field in the shared collection editor.
function createFormField([name, label, type, required, options], existingRow) {
  const value = existingRow?.[name] ?? '';
  const wideField = type === 'textarea' ? 'wide' : '';

  if (type === 'checkbox') {
    const checked = existingRow ? existingRow[name] !== false : true;
    return `<label>${label}<input name="${name}" type="checkbox" ${checked ? 'checked' : ''} /></label>`;
  }

  if (type === 'textarea') {
    return `<label class="${wideField}">${label}<textarea name="${name}" ${required ? 'required' : ''}>${escapeHtml(value)}</textarea></label>`;
  }

  if (type === 'select') {
    return `<label>${label}<select name="${name}">${options
      .map((option) => `<option ${value === option ? 'selected' : ''}>${option}</option>`)
      .join('')}</select></label>`;
  }

  return `<label>${label}<input name="${name}" type="${type}" value="${escapeHtml(value)}" ${required ? 'required' : ''} /></label>`;
}

// Read the form and insert a new record or update the selected record.
async function saveEntry(event, tableName, existingRow) {
  event.preventDefault();

  const form = event.currentTarget;
  const formValues = Object.fromEntries(new FormData(form));
  const record = { ...formValues };

  for (const [fieldName, , fieldType] of collectionSettings[tableName].fields) {
    if (fieldType === 'checkbox') {
      record[fieldName] = form.elements[fieldName].checked;
    }
  }

  if (tableName === 'news' && record.is_published) {
    record.published_at = new Date().toISOString();
  }
  if (existingRow) record.updated_at = new Date().toISOString();

  const result = existingRow
    ? await supabaseClient.from(tableName).update(record).eq('id', existingRow.id)
    : await supabaseClient.from(tableName).insert(record);

  const notice = form.querySelector('.notice');
  notice.textContent = result.error ? result.error.message : 'Saved successfully.';
  notice.classList.toggle('error', Boolean(result.error));

  if (!result.error) {
    window.setTimeout(() => showDashboardPage(tableName), 500);
  }
}

// List submitted contact messages or service requests for the signed-in admin.
async function showInbox(pageContent, tableName) {
  const { data: messages, error } = await supabaseClient
    .from(tableName)
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    pageContent.innerHTML = `<div class="panel error">${escapeHtml(error.message)}</div>`;
    return;
  }

  pageContent.innerHTML = `
    <div class="panel">
      <div class="panel-head"><h3>${pageTitles[tableName]}</h3></div>
      <div class="table-wrap">
        <table class="data-table">
          <thead><tr><th>Received</th><th>Name</th><th>Contact</th><th>Message / service</th><th>Actions</th></tr></thead>
          <tbody>
            ${
              messages.length
                ? messages.map((message) => createInboxRow(message, tableName)).join('')
                : '<tr><td colspan="5" class="empty">No messages yet.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    </div>`;

  pageContent.querySelectorAll('[data-delete]').forEach((button) => {
    button.addEventListener('click', async () => {
      if (!window.confirm('Delete this message?')) return;
      await supabaseClient.from(tableName).delete().eq('id', button.dataset.delete);
      await showDashboardPage(tableName);
    });
  });
}

// Create a safe, readable table row for a customer message or repair request.
function createInboxRow(message, tableName) {
  const contact = message.email || message.phone || '—';
  const description = message.message || message.service_name || message.service || '—';
  const receivedDate = new Date(message.created_at).toLocaleDateString();

  return `
    <tr>
      <td>${receivedDate}</td>
      <td>${escapeHtml(message.name || '—')}</td>
      <td>${escapeHtml(contact)}</td>
      <td>${escapeHtml(description)}</td>
      <td><button class="danger" data-delete="${escapeHtml(message.id)}">Delete</button></td>
    </tr>`;
}

const publicSettingFields = [
  ['business_name', 'Business name'],
  ['homepage_title', 'Homepage title'],
  ['homepage_description', 'Homepage description', 'textarea'],
  ['whatsapp_number', 'WhatsApp number (international format)'],
  ['phone', 'Business phone'],
  ['email', 'Business email'],
  ['address', 'Business address', 'textarea'],
  ['hours', 'Operating hours'],
  ['logo_url', 'Company logo URL'],
  ['banner_url', 'Homepage banner image URL'],
  ['primary_color', 'Primary colour (hex)'],
  ['secondary_color', 'Accent colour (hex)'],
];

const privatePaymentFields = [
  ['bank_name', 'Bank name'],
  ['account_name', 'Account name'],
  ['account_number', 'Account number'],
  ['payment_instructions', 'Payment instructions', 'textarea'],
];

// Load and save general website settings or admin-only payment details.
async function showSettings(pageContent, pageName) {
  const isPaymentPage = pageName === 'payments';
  const fields = isPaymentPage ? privatePaymentFields : publicSettingFields;
  const settingKeys = fields.map(([key]) => key);
  const { data: savedSettings, error } = await supabaseClient
    .from('settings')
    .select('key, value')
    .in('key', settingKeys);

  const savedValues = Object.fromEntries(
    (savedSettings || []).map((setting) => [setting.key, setting.value]),
  );

  pageContent.innerHTML = `
    <div class="panel">
      <div class="panel-head">
        <h3>${isPaymentPage ? 'Private payment details' : 'Business information'}</h3>
      </div>
      ${isPaymentPage ? '<div class="warning">These details are only available in this administrator view. The public website cannot read them.</div>' : ''}
      ${error ? `<div class="error">${escapeHtml(error.message)}</div>` : ''}
      <form id="settings-form" class="editor">
        ${fields
          .map(([key, label, type]) => createSettingField(key, label, type, savedValues[key]))
          .join('')}
        <div class="editor-actions">
          <button class="primary">Save settings</button>
          <span class="notice" aria-live="polite"></span>
        </div>
      </form>
    </div>`;

  document.querySelector('#settings-form').addEventListener('submit', (event) => {
    saveSettings(event, settingKeys);
  });
}

// Create one labelled setting input; long descriptions use a text area.
function createSettingField(key, label, type, value) {
  if (type === 'textarea') {
    return `<label class="wide">${label}<textarea name="${key}">${escapeHtml(value || '')}</textarea></label>`;
  }

  const autocomplete = key === 'account_number' ? 'autocomplete="off"' : '';
  return `<label>${label}<input name="${key}" value="${escapeHtml(value || '')}" ${autocomplete} /></label>`;
}

// Save all fields in a settings page in one Supabase upsert operation.
async function saveSettings(event, settingKeys) {
  event.preventDefault();

  const form = event.currentTarget;
  const rows = settingKeys.map((key) => ({
    key,
    value: form.elements[key].value,
    updated_at: new Date().toISOString(),
  }));
  const { error } = await supabaseClient
    .from('settings')
    .upsert(rows, { onConflict: 'key' });

  const notice = form.querySelector('.notice');
  notice.textContent = error
    ? error.message
    : 'Settings saved. Reload the public website to see the changes.';
  notice.classList.toggle('error', Boolean(error));
}

// Start the login/session flow after the admin page markup has loaded.
checkExistingSession();
