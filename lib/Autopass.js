import Corestore from 'corestore';
import Autopass from 'autopass';
import crypto from 'hypercore-crypto';

class AutopassManager {
  constructor() {
    this.corestore = null;
    this.autopass = null;
    this.key = null;
    this.isBooted = false;
    this.passwords = [];
  }

  async boot() {
    if (this.isBooted) {
      console.log('Already booted, returning existing instance');
      return;
    }

    try {
      console.log('Starting boot process...');
      this.corestore = new Corestore(`./storage`);
      await this.corestore.ready();
      this.autopass = new Autopass(this.corestore);
      await this.ready();
      this.key = await this.autopass.createInvite();
      if (!this.key) {
        throw new Error('Failed to create invite key - key is undefined');
      }
      this.isBooted = true;
      console.log('Boot completed successfully. Invite key:', this.key);
      this.autopass.on('password', (password) => {
        console.log('Password received from peer:', password);
        this.passwords.push(password);
      });
      console.log(this.uuid);
      return this.key;
    } catch (error) {
      console.error('Failed to boot Autopass:', error);
      this.isBooted = false;
      throw error;
    }
  }

  generateUUID() {
    return crypto.randomBytes(6).toString('hex');
  }

  async addPassword(passwordEntry) {
    if (!this.isBooted) {
      await this.boot();
    }

    try {
      if (
        !passwordEntry ||
        !passwordEntry.username ||
        !passwordEntry.password
      ) {
        throw new Error('Invalid password entry - missing required fields');
      }
      const entryId = this.generateUUID();
      passwordEntry.id = entryId;
      const passwordString = JSON.stringify(passwordEntry);
      await this.autopass.add(entryId, passwordString);
      this.passwords.push(passwordEntry);
      console.log('Password added successfully:', passwordEntry.username);
    } catch (error) {
      console.error('Failed to add password:', error);
      throw error;
    }
  }

  async getAllPasswords() {
    if (!this.isBooted) {
      await this.boot();
    }
    try {
      const stream = this.getAllKeys();
      const passwords = [];
      for await (const entry of stream) {
        try {
          const passwordEntry = JSON.parse(entry.value);
          passwords.push(passwordEntry);
        } catch (parseError) {
          console.warn('Failed to parse password entry:', parseError);
        }
      }
      this.passwords = passwords;
      return passwords;
    } catch (err) {
      console.error('Failed to retrieve passwords:', err);
      throw err;
    }
  }

  async joinNetwork(inviteKey) {
    if (!this.isBooted) {
      await this.boot();
    }

    try {
      if (!inviteKey) {
        throw new Error('Invite key is required to join network');
      }

      console.log('Joining network with key:', inviteKey);
      await this.autopass.join(inviteKey);
      console.log('Successfully joined Autopass network');

      // Sync passwords after joining
      await this.getAllPasswords();
    } catch (error) {
      console.error('Failed to join network:', error);
      throw error;
    }
  }

  getInviteKey() {
    if (!this.key) {
      throw new Error('Invite key not available - boot not completed');
    }
    return this.key;
  }

  getAllKeys() {
    return this.autopass.list();
  }

  ready() {
    return this.autopass.ready();
  }

  size() {
    return this.autopass.size;
  }
}

export default AutopassManager;
