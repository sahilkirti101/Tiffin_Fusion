document.addEventListener("DOMContentLoaded", () => {
  window.AdminLayout?.initSidebar();
  const store = window.TFDataStore;
  const tableBody = document.getElementById("userTableBody");
  const searchInput = document.getElementById("userSearch");
  const userCount = document.getElementById("userCount");
  const form = document.getElementById("userForm");
  const idInput = document.getElementById("userId");
  const nameInput = document.getElementById("userName");
  const emailInput = document.getElementById("userEmail");
  const roleSelect = document.getElementById("userRole");

  let users = store?.getUsers() || [];
  let filteredUsers = [...users];

  const refreshUsers = () => {
    users = store?.getUsers() || [];
    applySearch();
  };

  const renderUsers = () => {
    if (!tableBody) return;
    if (!filteredUsers.length) {
      tableBody.innerHTML = '<tr><td colspan="5" class="py-6 text-center text-gray-500">No users found.</td></tr>';
    } else {
      tableBody.innerHTML = filteredUsers
        .map(
          (user) => `
            <tr class="hover:bg-gray-50 transition-colors">
                <td class="py-4 px-4 font-medium">${user.name}</td>
                <td class="py-4 px-4">${user.email}</td>
                <td class="py-4 px-4">
                    <span class="inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
                      user.role === "Admin" ? "bg-red-100 text-red-700" : "bg-gray-100 text-gray-700"
                    }">${user.role}</span>
                </td>
                <td class="py-4 px-4">${user.totalOrders || 0}</td>
                <td class="py-4 px-4 flex flex-col gap-2 sm:flex-row">
                    <button class="edit-user bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition-all" data-user-id="${user.id}">Edit</button>
                    <button class="delete-user bg-gray-200 text-gray-700 px-3 py-1 rounded hover:bg-gray-300 transition-all" data-user-id="${user.id}">Delete</button>
                </td>
            </tr>
        `
        )
        .join(" ");
    }
    if (userCount) {
      userCount.textContent = `${users.length} user${users.length === 1 ? "" : "s"}`;
    }
  };

  const applySearch = () => {
    const query = (searchInput?.value || "").toLowerCase();
    filteredUsers = users.filter((user) => {
      if (!query) return true;
      return user.name.toLowerCase().includes(query) || user.email.toLowerCase().includes(query);
    });
    renderUsers();
  };

  const resetForm = () => {
    form?.reset();
    if (idInput) idInput.value = "";
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!store) return;
    const payload = {
      name: nameInput.value.trim(),
      email: emailInput.value.trim().toLowerCase(),
      role: roleSelect.value,
    };
    if (!payload.name || !payload.email) {
      alert("Please provide both name and email.");
      return;
    }
    const existing = users.find((user) => user.email.toLowerCase() === payload.email);
    if (idInput.value) {
      store.updateUser(idInput.value, payload);
    } else if (existing) {
      alert("Email already exists. Use edit instead.");
      return;
    } else {
      store.addUser(payload);
    }
    resetForm();
    refreshUsers();
  };

  tableBody?.addEventListener("click", (event) => {
    const target = event.target;
    if (target.matches(".edit-user")) {
      const user = users.find((entry) => entry.id === target.dataset.userId);
      if (!user) return;
      idInput.value = user.id;
      nameInput.value = user.name;
      emailInput.value = user.email;
      roleSelect.value = user.role;
      window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
    }
    if (target.matches(".delete-user")) {
      const userId = target.dataset.userId;
      if (confirm("Delete this user?")) {
        store?.deleteUser(userId);
        refreshUsers();
      }
    }
  });

  searchInput?.addEventListener("input", applySearch);
  form?.addEventListener("submit", handleSubmit);
  form?.addEventListener("reset", () => setTimeout(resetForm, 0));

  renderUsers();
  refreshUsers();
});
