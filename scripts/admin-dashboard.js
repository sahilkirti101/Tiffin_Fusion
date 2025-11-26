document.addEventListener("DOMContentLoaded", () => {
  window.AdminLayout?.initSidebar();
  const store = window.TFDataStore;
  if (!store) {
    return;
  }

  const ordersMetric = document.getElementById("ordersMetric");
  const usersMetric = document.getElementById("usersMetric");
  const plansMetric = document.getElementById("plansMetric");
  const itemsMetric = document.getElementById("itemsMetric");

  const orders = store.getOrders();
  const users = store.getUsers();
  const plans = store.getMealPlans();
  const items = store.getMealItems();

  if (ordersMetric) ordersMetric.textContent = orders.length;
  if (usersMetric) usersMetric.textContent = users.length;
  if (plansMetric) plansMetric.textContent = plans.length;
  if (itemsMetric) itemsMetric.textContent = items.length;
});
