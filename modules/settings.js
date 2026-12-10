
const THEME_STORAGE_KEY = "nodesift-theme";

function getTheme() {
  return localStorage.getItem(THEME_STORAGE_KEY) === "light"
    ? "light"
    : "dark";
}

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem(THEME_STORAGE_KEY, theme);
}

export function initializeSettings() {
  setTheme(getTheme());
}

export function renderSettings(workspace, profile = {}) {
  const username = profile.username || "User";

const displayName =
    localStorage.getItem("nodesift-display-name") ||
    profile.display_name ||
    username;

const avatar =
    localStorage.getItem("nodesift-avatar") ||
    profile.avatar ||
    "👤";
  workspace.innerHTML = `
    <div class="settings-page">
      <div class="settings-heading">
        <h2>Settings</h2>
        <p>Manage your NodeSift account and application preferences.</p>
      </div>

      <section class="settings-card">
        <div class="settings-card-heading">
          <div>
            <h3>Profile Customization</h3>
            <p>Personalize how your account appears in NodeSift.</p>
            <div class="settings-profile-card">
    <div class="settings-profile-avatar" id="settings-card-avatar">
        ${escapeHtml(avatar)}
    </div>

    <div>
        <h3 id="settings-card-name">${escapeHtml(displayName)}</h3>
        <p>@${escapeHtml(username)}</p>
        <span class="profile-active-status">● Active</span>
    </div>
</div>
          </div>
        </div>

        <div class="settings-row">
          <div>
            <strong>Username</strong>
            <p id="settings-username"></p>
          </div>
        </div>

        <div class="settings-row">
          <div>
            <label for="profile-display-name">Display Name</label>
            <p>Your preferred name in the application.</p>
          </div>
          <input
            type="text"
            id="profile-display-name"
            maxlength="30"
            value="${escapeHtml(displayName)}"
            placeholder="Enter display name"
          >
        </div>

        <div class="settings-row">
          <div>
            <label for="profile-avatar">Profile Avatar</label>
            <p>Choose an avatar for your account.</p>
          </div>
          <select id="profile-avatar" class="settings-theme">
            <option value="👤">👤 Default</option>
            <option value="🛡️">🛡️ Shield</option>
            <option value="⚡">⚡ Energy</option>
            <option value="🛰️">🛰️ Satellite</option>
            <option value="🔵">🔵 Blue</option>
            <option value="🟣">🟣 Purple</option>
          </select>
          <div class="profile-avatar-preview" id="profile-avatar-preview">
          ${escapeHtml(avatar)}
        </div>
        </div>

        <div class="settings-row">
          <div>
            <strong>Save Profile</strong>
            <p>Save your display name and avatar.</p>
            <p id="profile-save-message" role="status"></p>
          </div>
          <button type="button" class="settings-action" id="save-profile-button">
            Save Profile
          </button>
        </div>
      </section>

      <section class="settings-card">
        <div class="settings-card-heading">
          <div>
            <h3>Account</h3>
            <p>Your account and sign-in information.</p>
          </div>
        </div>

        <div class="settings-row">
          <div>
            <strong>Login information</strong>
            <p>Username and password</p>
          </div>
        </div>

        <div class="settings-row">
          <div>
            <strong>Change Password</strong>
            <p>Update your account password.</p>
          </div>
          <button type="button" class="settings-action" id="change-password-button">
            Change Password
          </button>
        </div>

        <div class="settings-row">
          <div>
            <strong>Logout</strong>
            <p>Sign out of your NodeSift account.</p>
          </div>
          <button type="button" class="settings-action" id="logout-button">
            Logout
          </button>
        </div>
      </section>

      <section class="settings-card">
        <div class="settings-card-heading">
          <div>
            <h3>Appearance</h3>
            <p>Choose your preferred color theme.</p>
          </div>
        </div>
        <div class="settings-row">
          <div>
            <label for="settings-theme">Dark / Light theme</label>
          </div>
          <select id="settings-theme" class="settings-theme">
            <option value="dark">Dark</option>
            <option value="light">Light</option>
          </select>
        </div>
      </section>

      <section class="settings-card">
        <div class="settings-card-heading">
          <div>
            <h3>System Information</h3>
            <p>Application and environment details.</p>
          </div>
        </div>
        <div class="settings-row">
          <div>
            <strong>NodeSift version</strong>
            <p>Unversioned development build</p>
          </div>
        </div>
        <div class="settings-row">
          <div>
            <strong>Demo Mode</strong>
            <p>Simulated traffic only</p>
          </div>
          <span class="settings-status">Enabled</span>
        </div>
      </section>
    </div>
  `;

  workspace.querySelector("#settings-username").textContent = username;
  workspace.querySelector("#profile-avatar").value = avatar;

  const themeSelect = workspace.querySelector("#settings-theme");
  themeSelect.value = getTheme();

  themeSelect.addEventListener("change", () => {
    setTheme(themeSelect.value);
  });
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}
