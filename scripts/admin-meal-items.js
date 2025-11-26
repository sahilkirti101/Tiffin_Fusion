document.addEventListener("DOMContentLoaded", () => {
  window.AdminLayout?.initSidebar();
  const store = window.TFDataStore;
  const tableBody = document.getElementById("mealItemsTableBody");
  const form = document.getElementById("mealItemForm");
  const idInput = document.getElementById("mealItemId");
  const nameInput = document.getElementById("mealItemName");
  const priceInput = document.getElementById("mealItemPrice");
  const imageUrlInput = document.getElementById("mealItemImageUrl");
  const imageFileInput = document.getElementById("mealItemImageFile");
  const placeholderImage = "https://images.unsplash.com/photo-1550547660-d9450f859349";

  let items = store?.getMealItems() || [];

  const readFile = (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });

  const renderItems = () => {
    if (!tableBody) return;
    if (!items.length) {
      tableBody.innerHTML = '<tr><td colspan="4" class="py-6 text-center text-gray-500">No meal items found.</td></tr>';
      return;
    }
    tableBody.innerHTML = items
      .map(
        (item) => `
          <tr class="hover:bg-gray-50 transition-colors">
              <td class="py-4 px-4 font-medium">${item.name}</td>
              <td class="py-4 px-4">₹${Number(item.price).toFixed(2)}</td>
              <td class="py-4 px-4"><img src="${item.image}" alt="${item.name}" class="w-14 h-14 object-cover rounded" loading="lazy"></td>
              <td class="py-4 px-4 flex flex-col gap-2 sm:flex-row">
                  <button class="edit-item bg-red-500 text-white px-3 py-1 rounded hover:bg-red-600 transition-all" data-item-id="${item.id}">Edit</button>
                  <button class="delete-item bg-gray-200 text-gray-700 px-3 py-1 rounded hover:bg-gray-300 transition-all" data-item-id="${item.id}">Delete</button>
              </td>
          </tr>
        `
      )
      .join(" ");
  };

  const refreshItems = () => {
    items = store?.getMealItems() || [];
    renderItems();
  };

  const handleEdit = (itemId) => {
    const item = items.find((entry) => entry.id === itemId);
    if (!item) return;
    idInput.value = item.id;
    nameInput.value = item.name;
    priceInput.value = item.price;
    imageUrlInput.value = item.image.startsWith("data:") ? "" : item.image;
    imageFileInput.value = "";
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  };

  const handleDelete = (itemId) => {
    if (!confirm("Delete this meal item?")) return;
    store?.deleteMealItem(itemId);
    refreshItems();
  };

  tableBody?.addEventListener("click", (event) => {
    const target = event.target;
    if (target.matches(".edit-item")) {
      handleEdit(target.dataset.itemId);
    }
    if (target.matches(".delete-item")) {
      handleDelete(target.dataset.itemId);
    }
  });

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!store) return;
    const payload = {
      name: nameInput.value.trim(),
      price: parseFloat(priceInput.value) || 0,
      image: imageUrlInput.value.trim(),
    };

    if (!payload.image && imageFileInput.files[0]) {
      payload.image = await readFile(imageFileInput.files[0]);
    }
    if (!payload.image) {
      payload.image = placeholderImage;
    }

    if (idInput.value) {
      store.updateMealItem(idInput.value, payload);
    } else {
      store.addMealItem(payload);
    }

    form.reset();
    idInput.value = "";
    refreshItems();
  });

  form?.addEventListener("reset", () => {
    setTimeout(() => {
      idInput.value = "";
      imageFileInput.value = "";
    }, 0);
  });

  renderItems();
  refreshItems();
});
