document.addEventListener("DOMContentLoaded", () => {
  window.AdminLayout?.initSidebar();
  const store = window.TFDataStore;
  const tableBody = document.getElementById("orderTableBody");
  const statusFilter = document.getElementById("statusFilter");
  const searchInput = document.getElementById("searchInput");
  const filterButton = document.getElementById("filterButton");
  const modal = document.getElementById("orderModal");
  const modalOverlay = document.getElementById("modalOverlay");
  const closeModal = document.getElementById("closeModal");
  const statuses = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];

  const modalFields = {
    id: document.getElementById("modalOrderId"),
    customer: document.getElementById("modalCustomer"),
    date: document.getElementById("modalDate"),
    total: document.getElementById("modalTotal"),
    status: document.getElementById("modalStatus"),
    address: document.getElementById("modalAddress"),
    items: document.getElementById("modalItems"),
  };

  const formatCurrency = (value) => `₹${(Number(value) || 0).toFixed(2)}`;
  const formatDate = (value) => {
    if (!value) return "-";
    const date = new Date(value);
    return date.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
  };

  const formatAddress = (address) => {
    if (!address) return "-";
    const parts = [address.line1, address.city, address.state, address.zip].filter(Boolean);
    return parts.join(", ");
  };

  let orders = store?.getOrders() || [];
  let filteredOrders = [...orders];

  const renderOrders = () => {
    if (!tableBody) return;
    if (!filteredOrders.length) {
      tableBody.innerHTML = '<tr><td colspan="6" class="py-6 text-center text-gray-500">No orders found yet.</td></tr>';
      return;
    }

    tableBody.innerHTML = filteredOrders
      .map(
        (order) => `
        <tr class="hover:bg-gray-50 transition-colors">
            <td class="py-4 px-4 font-medium">${order.id}</td>
            <td class="py-4 px-4">${order.customerName || "-"}</td>
            <td class="py-4 px-4">${formatDate(order.createdAt)}</td>
            <td class="py-4 px-4">${formatCurrency(order.total)}</td>
            <td class="py-4 px-4">
                <select class="status-select p-2 rounded border border-gray-200 focus:ring-2 focus:ring-red-500" data-order-id="${order.id}">
                    ${statuses
                      .map((status) => `<option value="${status}" ${status === order.status ? "selected" : ""}>${status}</option>`)
                      .join("")}
                </select>
            </td>
            <td class="py-4 px-4 flex flex-col gap-2 sm:flex-row">
                <button class="view-order bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition-all" data-order-id="${order.id}">View</button>
            </td>
        </tr>
      `
      )
      .join(" ");
  };

  const applyFilters = () => {
    const statusValue = statusFilter?.value || "";
    const query = (searchInput?.value || "").toLowerCase();
    filteredOrders = orders.filter((order) => {
      const matchesStatus = !statusValue || order.status === statusValue;
      const matchesQuery =
        !query ||
        order.id.toLowerCase().includes(query) ||
        (order.customerName || "").toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
    renderOrders();
  };

  const refreshOrders = () => {
    orders = store?.getOrders() || [];
    filteredOrders = [...orders];
    applyFilters();
  };

  const updateStatus = (orderId, status) => {
    if (!orderId || !status) return;
    store?.updateOrderStatus(orderId, status);
    refreshOrders();
  };

  const openModal = (orderId) => {
    const order = orders.find((entry) => entry.id === orderId);
    if (!order || !modal || !modalOverlay) return;

    modalFields.id.textContent = order.id;
    modalFields.customer.textContent = order.customerName || "-";
    modalFields.date.textContent = formatDate(order.createdAt);
    modalFields.total.textContent = formatCurrency(order.total);
    modalFields.status.textContent = order.status;
    modalFields.address.textContent = formatAddress(order.address);

    modalFields.items.innerHTML = "";
    (order.items || []).forEach((item) => {
      const li = document.createElement("li");
      li.textContent = `${item.name} × ${item.quantity || 1} — ${formatCurrency((item.price || 0) * (item.quantity || 1))}`;
      modalFields.items.appendChild(li);
    });

    modal.classList.remove("hidden");
    modalOverlay.classList.remove("hidden");
    modalOverlay.style.opacity = "1";
  };

  const hideModal = () => {
    if (!modal || !modalOverlay) return;
    modalOverlay.style.opacity = "0";
    setTimeout(() => {
      modal.classList.add("hidden");
      modalOverlay.classList.add("hidden");
    }, 250);
  };

  tableBody?.addEventListener("change", (event) => {
    if (event.target.matches(".status-select")) {
      updateStatus(event.target.dataset.orderId, event.target.value);
    }
  });

  tableBody?.addEventListener("click", (event) => {
    if (event.target.matches(".view-order")) {
      openModal(event.target.dataset.orderId);
    }
  });

  modalOverlay?.addEventListener("click", hideModal);
  closeModal?.addEventListener("click", hideModal);

  filterButton?.addEventListener("click", applyFilters);
  searchInput?.addEventListener("input", applyFilters);

  refreshOrders();
});
