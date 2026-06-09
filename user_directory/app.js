const api = {
  baseURL: "https://jsonplaceholder.typicode.com",
  async getUsers() {
    const r = await fetch(`${this.baseURL}/users`);
    if (!r.ok) throw new Error("Lỗi tải danh sách người dùng.");
    return r.json();
  },
  async createUser(data) {
    const r = await fetch(`${this.baseURL}/users`, {
      method: "POST",
      body: JSON.stringify(data),
      headers: { "Content-type": "application/json" },
    });
    if (!r.ok) throw new Error("Không thể tạo người dùng.");
    return r.json();
  },
  async updateUser(id, data) {
    const r = await fetch(`${this.baseURL}/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
      headers: { "Content-type": "application/json" },
    });
    if (!r.ok) throw new Error("Không thể cập nhật.");
    return r.json();
  },
  async deleteUser(id) {
    const r = await fetch(`${this.baseURL}/users/${id}`, { method: "DELETE" });
    if (!r.ok) throw new Error("Không thể xóa.");
    return true;
  },
};

const ui = {
  list: document.getElementById("user-list"),
  skeleton: document.getElementById("loading-skeleton"),
  form: document.getElementById("user-form"),
  searchInput: document.getElementById("search-input"),

  renderUsers(users) {
    this.list.innerHTML = "";
    users.forEach((user) => {
      const card = document.createElement("div");
      card.className = "user-card";
      card.setAttribute("data-id", user.id);
      card.innerHTML = `
                <strong>${user.name}</strong> (${user.email})
                <br><br>
                <button onclick="editUser(${user.id}, '${user.name}', '${user.email}')">Sửa</button>
                <button onclick="handleDelete(${user.id})">Xóa</button>
            `;
      this.list.appendChild(card);
    });
  },
  showLoading() {
    this.skeleton.classList.remove("hidden");
    this.list.classList.add("hidden");
  },
  hideLoading() {
    this.skeleton.classList.add("hidden");
    this.list.classList.remove("hidden");
  },
  showError(msg) {
    alert(`❌ Lỗi: ${msg}`);
  },
  showSuccess(msg) {
    alert(`✅ Thành công: ${msg}`);
  },
};

let localUsers = [];

async function loadInitialData() {
  ui.showLoading();
  try {
    localUsers = await api.getUsers();
    ui.renderUsers(localUsers);
  } catch (e) {
    ui.showError(e.message);
  }
  ui.hideLoading();
}

ui.form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const id = document.getElementById("user-id").value;
  const name = document.getElementById("user-name").value;
  const email = document.getElementById("user-email").value;

  try {
    if (id) {
      // UPDATE
      await api.updateUser(id, { name, email });
      localUsers = localUsers.map((u) =>
        u.id == id ? { ...u, name, email } : u,
      );
      ui.showSuccess("Cập nhật thành công!");
    } else {
      // CREATE
      const newUser = await api.createUser({ name, email });
      // Giả lập sinh id cục bộ tăng dần tránh trùng lặp do Mock API luôn trả về id: 11
      newUser.id = localUsers.length
        ? Math.max(...localUsers.map((u) => u.id)) + 1
        : 1;
      localUsers.push(newUser);
      ui.showSuccess("Thêm user thành công!");
    }
    ui.renderUsers(localUsers);
    resetForm();
  } catch (err) {
    ui.showError(err.message);
  }
});

function editUser(id, name, email) {
  document.getElementById("user-id").value = id;
  document.getElementById("user-name").value = name;
  document.getElementById("user-email").value = email;
  document.getElementById("form-submit-btn").textContent = "Cập nhật";
  document.getElementById("cancel-btn").classList.remove("hidden");
}

function resetForm() {
  ui.form.reset();
  document.getElementById("user-id").value = "";
  document.getElementById("form-submit-btn").textContent = "Thêm mới";
  document.getElementById("cancel-btn").classList.add("hidden");
}

async function handleDelete(id) {
  if (!confirm("Bạn chắc chắn muốn xóa user này chứ?")) return;
  try {
    await api.deleteUser(id);
    localUsers = localUsers.filter((u) => u.id != id);
    ui.renderUsers(localUsers);
    ui.showSuccess("Xóa user thành công!");
  } catch (e) {
    ui.showError(e.message);
  }
}

ui.searchInput.addEventListener("input", (e) => {
  const term = e.target.value.toLowerCase();
  const filtered = localUsers.filter(
    (u) =>
      u.name.toLowerCase().includes(term) ||
      u.email.toLowerCase().includes(term),
  );
  ui.renderUsers(filtered);
});

document.getElementById("cancel-btn").addEventListener("click", resetForm);
window.addEventListener("DOMContentLoaded", loadInitialData);
