(function (global) {
  if (!global || typeof global.localStorage === "undefined") {
    return;
  }

  const STORAGE_KEYS = {
    orders: "tf_orders",
    users: "tf_users",
    mealItems: "tf_meal_items",
    mealPlans: "tf_meal_plans",
  };

  const randomId = () => {
    if (global.crypto && typeof global.crypto.randomUUID === "function") {
      return global.crypto.randomUUID();
    }
    return `tf-${Date.now()}-${Math.random().toString(16).slice(2)}`;
  };

  const currency = (value) => Math.round((Number(value) || 0) * 100) / 100;

  const DEFAULT_MEAL_ITEMS = [
    {
      id: randomId(),
      name: "Classic Veg Thali",
      price: 220,
      image: "https://images.unsplash.com/photo-1608039829574-5bf62c0d3c97",
    },
    {
      id: randomId(),
      name: "Protein Power Bowl",
      price: 260,
      image: "https://images.unsplash.com/photo-1504674900247-0877df9cc836",
    },
    {
      id: randomId(),
      name: "Chefs Special Wrap",
      price: 180,
      image: "https://images.unsplash.com/photo-1499636136210-6f4ee915583e",
    },
  ];

  const DEFAULT_MEAL_PLANS = [
    {
      id: randomId(),
      name: "Student Saver Plan",
      price: 1499,
      items: ["Breakfast Combo", "Balanced Lunch", "Comfort Dinner"],
      image: "https://images.unsplash.com/photo-1505253216365-31c7b251e4f0",
    },
    {
      id: randomId(),
      name: "Corporate Power Plan",
      price: 3299,
      items: ["Energy Breakfast", "Executive Lunch", "Wholesome Snacks"],
      image: "https://images.unsplash.com/photo-1478145046317-39f10e56b5e9",
    },
  ];

  const DEFAULT_USERS = [
    {
      id: randomId(),
      name: "Demo Admin",
      email: "admin@tomato.app",
      role: "Admin",
      totalOrders: 0,
      lastOrderAt: null,
    },
  ];

  const read = (key, fallback) => {
    try {
      const raw = global.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      console.warn(`Unable to read ${key} from storage`, error);
      return fallback;
    }
  };

  const write = (key, value) => {
    global.localStorage.setItem(key, JSON.stringify(value));
  };

  const seedDefaults = () => {
    if (!global.localStorage.getItem(STORAGE_KEYS.mealItems)) {
      write(STORAGE_KEYS.mealItems, DEFAULT_MEAL_ITEMS);
    }
    if (!global.localStorage.getItem(STORAGE_KEYS.mealPlans)) {
      write(STORAGE_KEYS.mealPlans, DEFAULT_MEAL_PLANS);
    }
    if (!global.localStorage.getItem(STORAGE_KEYS.users)) {
      write(STORAGE_KEYS.users, DEFAULT_USERS);
    }
    if (!global.localStorage.getItem(STORAGE_KEYS.orders)) {
      write(STORAGE_KEYS.orders, []);
    }
  };

  const getOrders = () => read(STORAGE_KEYS.orders, []);

  const saveOrders = (orders) => write(STORAGE_KEYS.orders, orders);

  const upsertUserFromOrder = (order) => {
    const users = getUsers();
    const existing = users.find((u) => u.email.toLowerCase() === order.email.toLowerCase());
    if (existing) {
      existing.totalOrders = (existing.totalOrders || 0) + 1;
      existing.lastOrderAt = order.createdAt;
      write(STORAGE_KEYS.users, users);
      return existing;
    }
    const newUser = {
      id: randomId(),
      name: order.customerName,
      email: order.email,
      role: "User",
      totalOrders: 1,
      lastOrderAt: order.createdAt,
    };
    users.push(newUser);
    write(STORAGE_KEYS.users, users);
    return newUser;
  };

  const generateOrderId = () => {
    const numeric = Math.floor(100000 + Math.random() * 900000);
    return `TF-${numeric}`;
  };

  const addOrder = (payload) => {
    const nextOrder = {
      id: payload.id || generateOrderId(),
      createdAt: payload.createdAt || new Date().toISOString(),
      status: payload.status || "Pending",
      subtotal: currency(payload.subtotal),
      discount: currency(payload.discount),
      total: currency(payload.total),
      items: payload.items || [],
      customerName: payload.customerName,
      email: payload.email,
      address: payload.address,
      paymentMethod: payload.paymentMethod,
      transactionReference: payload.transactionReference || randomId().slice(0, 8).toUpperCase(),
      couponCode: payload.couponCode || null,
    };

    const orders = getOrders();
    orders.unshift(nextOrder);
    saveOrders(orders);
    upsertUserFromOrder(nextOrder);
    return nextOrder;
  };

  const updateOrderStatus = (orderId, status) => {
    const orders = getOrders();
    const idx = orders.findIndex((order) => order.id === orderId);
    if (idx === -1) {
      return null;
    }
    orders[idx].status = status;
    saveOrders(orders);
    return orders[idx];
  };

  const getOrderById = (orderId) => getOrders().find((order) => order.id === orderId) || null;

  const getUsers = () => read(STORAGE_KEYS.users, []);

  const saveUsers = (users) => write(STORAGE_KEYS.users, users);

  const addUser = (user) => {
    const users = getUsers();
    const newUser = {
      id: randomId(),
      name: user.name,
      email: user.email,
      role: user.role || "User",
      totalOrders: user.totalOrders || 0,
      lastOrderAt: user.lastOrderAt || null,
    };
    users.push(newUser);
    saveUsers(users);
    return newUser;
  };

  const updateUser = (userId, updates) => {
    const users = getUsers();
    const idx = users.findIndex((user) => user.id === userId);
    if (idx === -1) {
      return null;
    }
    users[idx] = { ...users[idx], ...updates };
    saveUsers(users);
    return users[idx];
  };

  const deleteUser = (userId) => {
    const users = getUsers().filter((user) => user.id !== userId);
    saveUsers(users);
    return users;
  };

  const getMealItems = () => read(STORAGE_KEYS.mealItems, []);
  const saveMealItems = (items) => write(STORAGE_KEYS.mealItems, items);

  const addMealItem = (item) => {
    const items = getMealItems();
    const nextItem = {
      id: randomId(),
      name: item.name,
      price: currency(item.price),
      image: item.image,
    };
    items.push(nextItem);
    saveMealItems(items);
    return nextItem;
  };

  const updateMealItem = (itemId, updates) => {
    const items = getMealItems();
    const idx = items.findIndex((item) => item.id === itemId);
    if (idx === -1) {
      return null;
    }
    items[idx] = { ...items[idx], ...updates };
    saveMealItems(items);
    return items[idx];
  };

  const deleteMealItem = (itemId) => {
    const items = getMealItems().filter((item) => item.id !== itemId);
    saveMealItems(items);
    return items;
  };

  const getMealPlans = () => read(STORAGE_KEYS.mealPlans, []);
  const saveMealPlans = (plans) => write(STORAGE_KEYS.mealPlans, plans);

  const addMealPlan = (plan) => {
    const plans = getMealPlans();
    const nextPlan = {
      id: randomId(),
      name: plan.name,
      price: currency(plan.price),
      items: Array.isArray(plan.items) ? plan.items : String(plan.items).split(",").map((item) => item.trim()).filter(Boolean),
      image: plan.image,
    };
    plans.push(nextPlan);
    saveMealPlans(plans);
    return nextPlan;
  };

  const updateMealPlan = (planId, updates) => {
    const plans = getMealPlans();
    const idx = plans.findIndex((plan) => plan.id === planId);
    if (idx === -1) {
      return null;
    }
    const nextItems = updates.items;
    plans[idx] = {
      ...plans[idx],
      ...updates,
      items: nextItems
        ? Array.isArray(nextItems)
          ? nextItems
          : String(nextItems)
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean)
        : plans[idx].items,
    };
    saveMealPlans(plans);
    return plans[idx];
  };

  const deleteMealPlan = (planId) => {
    const plans = getMealPlans().filter((plan) => plan.id !== planId);
    saveMealPlans(plans);
    return plans;
  };

  seedDefaults();

  global.TFDataStore = Object.freeze({
    STORAGE_KEYS,
    seedDefaults,
    getOrders,
    addOrder,
    updateOrderStatus,
    getOrderById,
    getUsers,
    addUser,
    updateUser,
    deleteUser,
    getMealItems,
    addMealItem,
    updateMealItem,
    deleteMealItem,
    getMealPlans,
    addMealPlan,
    updateMealPlan,
    deleteMealPlan,
  });
})(window);
