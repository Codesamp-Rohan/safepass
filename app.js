import AutopassManager from './lib/Autopass';

const autopassManager = new AutopassManager();

const $ = (selector) => document.querySelector(selector);

export const ui = {
  joinContainer: $('.join--container'),
  mainContainer: $('.main'),
  loading: $('.loading'),
  createBtn: $('.create--btn'),
  joinBtn: $('.join--btn'),
  joinInput: $('#join--id'),
  addPasswordBtn: $('#add-password-btn'),
  passwordModal: $('#password-modal'),
  closeModalBtn: $('#close-modal'),
  cancelBtn: $('#cancel-btn'),
  passwordForm: $('#password-form'),
  passwordList: $('#password-list'),
};

// Create room
ui.createBtn.addEventListener('click', async () => {
  try {
    console.log('Create button clicked');
    ui.loading.classList.remove('hidden');
    ui.joinContainer.classList.add('hidden');
    console.log('Booting Autopass...');
    const inviteKey = await autopassManager.boot();
    if (!inviteKey) {
      throw new Error('Failed to generate invite key');
    }
    console.log('Room created with invite key:', inviteKey);
    alert(`Share this invite key with others:\n\n${inviteKey}`);
    ui.loading.classList.add('hidden');
    ui.mainContainer.classList.remove('hidden');
    await updatePasswordList();
  } catch (err) {
    console.error('Failed to create room:', err);
    alert('Failed to create room: ' + err.message);
    ui.loading.classList.add('hidden');
    ui.joinContainer.classList.remove('hidden');
  }
});

// Join room
ui.joinBtn.addEventListener('click', async () => {
  const inviteKey = ui.joinInput.value.trim();

  if (!inviteKey) {
    alert('Please enter an invite key');
    return;
  }

  try {
    console.log('Join button clicked with key:', inviteKey);
    ui.loading.classList.remove('hidden');
    ui.joinContainer.classList.add('hidden');

    console.log('Booting Autopass...');
    await autopassManager.boot();

    console.log('Joining network...');
    await autopassManager.joinNetwork(inviteKey);

    console.log('Successfully joined network');

    ui.loading.classList.add('hidden');
    ui.mainContainer.classList.remove('hidden');

    await updatePasswordList();
  } catch (err) {
    console.error('Failed to join room:', err);
    alert('Failed to join room: ' + err.message);
    ui.loading.classList.add('hidden');
    ui.joinContainer.classList.remove('hidden');
  }
});

// Open modal
ui.addPasswordBtn.addEventListener('click', () => {
  console.log('Add password button clicked');
  ui.passwordModal.classList.add('active');
});

// Close modal
ui.closeModalBtn.addEventListener('click', () => {
  console.log('Close modal button clicked');
  ui.passwordModal.classList.remove('active');
  ui.passwordForm.reset();
});

ui.cancelBtn.addEventListener('click', () => {
  console.log('Cancel button clicked');
  ui.passwordModal.classList.remove('active');
  ui.passwordForm.reset();
});

// Close modal on outside click
ui.passwordModal.addEventListener('click', (e) => {
  if (e.target === ui.passwordModal) {
    console.log('Clicked outside modal');
    ui.passwordModal.classList.remove('active');
    ui.passwordForm.reset();
  }
});

// Handle form submission
ui.passwordForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  console.log('Password form submitted');

  const passwordEntry = {
    username: $('#username').value.trim(),
    password: $('#password').value,
    websiteUrl: $('#website-url')?.value.trim() || '',
    notes: $('#notes')?.value.trim() || '',
    createdAt: new Date().toISOString(),
  };

  try {
    console.log('Adding password for:', passwordEntry.username);
    await autopassManager.addPassword(passwordEntry);
    console.log('Password added successfully!');
    ui.passwordModal.classList.remove('active');
    ui.passwordForm.reset();
    await updatePasswordList();
  } catch (err) {
    console.error('Failed to add password:', err);
    alert('Failed to add password: ' + err.message);
  }
});

// Update password list
async function updatePasswordList() {
  try {
    console.log('Updating password list...');
    const passwords = await autopassManager.getAllPasswords();
    console.log('Passwords to display:', passwords);

    if (!ui.passwordList) {
      console.error('Password list element not found');
      return;
    }

    ui.passwordList.innerHTML = '';

    if (!passwords || passwords.length === 0) {
      ui.passwordList.innerHTML = `
        <div class="empty-state">
          <p>No passwords saved yet.</p>
          <p>Click "Add Password" to get started!</p>
        </div>
      `;
      return;
    }
    passwords.forEach((entry) => {
      const passwordItem = document.createElement('div');
      passwordItem.className = 'password-item';
      passwordItem.setAttribute('data-id', entry.id);
      passwordItem.innerHTML = `
        <div class="icon">
        <img src="./assets/key.png" class="logo"/>
        </div>
        <div class="password-header">
          <h2>${entry.username}</h2>
          ${entry.websiteUrl ? `<h3 class="website-url">${entry.websiteUrl}</h3>` : ''}
        </div>
      `;
      ui.passwordList.appendChild(passwordItem);
    });
  } catch (err) {
    console.error('Failed to load passwords:', err);
    ui.passwordList.innerHTML = `
      <div class="error-state">
        <p>Failed to load passwords.</p>
        <p>Error: ${err.message}</p>
      </div>
    `;
  }
}

const uploadInput = document.getElementById('upload-logo');
const logoPreview = document.getElementById('logo-preview');

// Clicking the logo image triggers the hidden file input click
logoPreview.addEventListener('click', () => {
  uploadInput.click();
});

// When a file is selected, update the logo preview
uploadInput.addEventListener('change', (event) => {
  const file = event.target.files[0];
  if (file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      logoPreview.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }
});
