document.addEventListener("DOMContentLoaded", () => {
  window.AdminLayout?.initSidebar();
  const store = window.TFDataStore;
  const tableBody = document.getElementById("mealPlanTableBody");
  const form = document.getElementById("mealPlanForm");
  const idInput = document.getElementById("planId");
  const nameInput = document.getElementById("planName");
  const itemsInput = document.getElementById("planItems");
  const priceInput = document.getElementById("planPrice");
  const imageUrlInput = document.getElementById("planImageUrl");
  const imageFileInput = document.getElementById("planImageFile");
  const placeholderImage = "https://images.unsplash.com/photo-1504674900247-0877df9cc836";

  let plans = store?.getMealPlans() || [];

  const readFile = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const renderPlans = () => {
    if (!tableBody) return;
    if (!plans.length) {
      tableBody.innerHTML = '<tr><td colspan="5" class="py-6 text-center text-gray-500">No meal plans yet.</td></tr>';
      return;
    }
    tableBody.innerHTML = plans
      .map(
        (plan) => `
          <tr class="hover:bg-gray-50 transition-colors">
              <td class="py-4 px-4 font-medium">${plan.name}</td>
              <td class="py-4 px-4 text-sm text-gray-600">${plan.items.join(", ")}</td>
              <td class="py-4 px-4">₹${Number(plan.price).toFixed(2)}</td>
              <td class="py-4 px-4"><img src="${plan.image}" alt="${plan.name}" class="w-14 h-14 object-cover rounded" loading="lazy"></td>
              <td class="py-4 px-4 flex flex-col gap-2 sm:flex-row">
                  <button class="edit-plan bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition-all" data-plan-id="${plan.id}">Edit</button>
                  <button class="delete-plan bg-gray-200 text-gray-700 px-3 py-1 rounded hover:bg-gray-300 transition-all" data-plan-id="${plan.id}">Delete</button>
              </td>
          </tr>
        `
      )
      .join(" ");
  };

  const refreshPlans = () => {
    plans = store?.getMealPlans() || [];
    renderPlans();
  };

  const handleEdit = (planId) => {
    const plan = plans.find((entry) => entry.id === planId);
    if (!plan) return;
    idInput.value = plan.id;
    nameInput.value = plan.name;
    itemsInput.value = plan.items.join(", ");
    priceInput.value = plan.price;
    imageUrlInput.value = plan.image.startsWith("data:") ? "" : plan.image;
    imageFileInput.value = "";
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  };

  const handleDelete = (planId) => {
    if (!confirm("Delete this meal plan?")) return;
    store?.deleteMealPlan(planId);
    refreshPlans();
  };

  tableBody?.addEventListener("click", (event) => {
    const target = event.target;
    if (target.matches(".edit-plan")) {
      handleEdit(target.dataset.planId);
    }
    if (target.matches(".delete-plan")) {
      handleDelete(target.dataset.planId);
    }
  });

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!store) return;
    const payload = {
      name: nameInput.value.trim(),
      price: parseFloat(priceInput.value) || 0,
      items: itemsInput.value.split(",").map((item) => item.trim()).filter(Boolean),
      image: imageUrlInput.value.trim(),
    };

    if (!payload.image && imageFileInput.files[0]) {
      payload.image = await readFile(imageFileInput.files[0]);
    }
    if (!payload.image) {
      payload.image = placeholderImage;
    }

    if (idInput.value) {
      store.updateMealPlan(idInput.value, payload);
    } else {
      store.addMealPlan(payload);
    }

    form.reset();
    idInput.value = "";
    refreshPlans();
  });

  form?.addEventListener("reset", () => {
    setTimeout(() => {
      idInput.value = "";
      imageFileInput.value = "";
    }, 0);
  });

  renderPlans();
  refreshPlans();
});
