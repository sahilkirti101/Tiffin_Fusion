(function () {
  const loader = document.getElementById("loader");
  const content = document.getElementById("content");
  const couponInput = document.getElementById("coupon");
  const discountMessage = document.getElementById("discountMessage");
  const summaryList = document.getElementById("summaryItems");
  const summarySubtotal = document.getElementById("summarySubtotal");
  const summaryDiscount = document.getElementById("summaryDiscount");
  const summaryTax = document.getElementById("summaryTax");
  const summaryTotal = document.getElementById("summaryTotal");
  const submitButton = document.getElementById("submitButton");
  const emptyCartNotice = document.getElementById("emptyCartNotice");
  const paymentOptions = document.querySelectorAll(".payment-option");
  const cardDetails = document.getElementById("card-details");
  const upiDetails = document.getElementById("upi-details");
  const walletDetails = document.getElementById("wallet-details");
  const cardErrors = document.getElementById("card-errors");
  const paymentForm = document.getElementById("paymentForm");
  const gatewayModal = document.getElementById("gatewayModal");
  const gatewayStatus = document.getElementById("gatewayStatus");
  const gatewayProgress = document.getElementById("gatewayProgress");
  const gatewayConfirm = document.getElementById("gatewayConfirm");
  const successModal = document.getElementById("successModal");
  const successMessage = document.getElementById("successMessage");
  const RAZORPAY_TEST_KEY =
    window?.TF_RAZORPAY_KEY?.trim() || "rzp_test_1DP5mmOlF5G5ag";

  let cartItems = JSON.parse(localStorage.getItem("cartItems")) || [];
  const couponMap = {
    TOMATO10: 0.1,
    FRESH25: 0.25,
    FIRST50: 0.5,
  };
  const taxRate = 0.05;

  let selectedMethod = null;
  let appliedCoupon = null;
  let totals = { subtotal: 0, discount: 0, tax: 0, total: 0 };

  const toggleLoader = () => {
    setTimeout(() => {
      if (loader) loader.style.display = "none";
      if (content) content.classList.add("visible");
    }, 1200);
  };

  const formatCurrency = (value) => `₹${(Number(value) || 0).toFixed(2)}`;

  const renderSummary = () => {
    if (!summaryList) {
      return;
    }
    summaryList.innerHTML = "";

    if (!cartItems.length) {
      if (emptyCartNotice) emptyCartNotice.classList.remove("hidden");
      if (submitButton) submitButton.disabled = true;
      return;
    }

    if (emptyCartNotice) emptyCartNotice.classList.add("hidden");
    if (submitButton) submitButton.disabled = false;

    cartItems.forEach((item) => {
      const li = document.createElement("li");
      const quantity = item.quantity || 1;
      const price = (item.price || 0) * quantity;
      li.innerHTML = `<span>${item.name} × ${quantity}</span><strong>${formatCurrency(price)}</strong>`;
      summaryList.appendChild(li);
    });

    const subtotal = cartItems.reduce((sum, item) => sum + (item.price || 0) * (item.quantity || 1), 0);
    const discount = appliedCoupon ? subtotal * couponMap[appliedCoupon] : 0;
    const taxBase = Math.max(subtotal - discount, 0);
    const tax = taxBase * taxRate;
    const total = taxBase + tax;
    totals = { subtotal, discount, tax, total };

    summarySubtotal.textContent = formatCurrency(subtotal);
    summaryDiscount.textContent = `- ${formatCurrency(discount)}`;
    summaryTax.textContent = formatCurrency(tax);
    summaryTotal.textContent = formatCurrency(total);
  };

  const setMethod = (method) => {
    selectedMethod = method;
    paymentOptions.forEach((option) => {
      const isActive = option.dataset.method === method;
      option.classList.toggle("active", isActive);
    });

    cardDetails.classList.toggle("hidden", method !== "card");
    upiDetails.classList.toggle("hidden", method !== "upi");
    walletDetails.classList.toggle("hidden", method !== "wallet");
  };

  const applyCoupon = () => {
    const code = couponInput.value.trim().toUpperCase();
    if (!code) {
      discountMessage.textContent = "Enter a coupon code.";
      discountMessage.style.color = "#991b1b";
      appliedCoupon = null;
      renderSummary();
      return;
    }
    if (!couponMap[code]) {
      discountMessage.textContent = "Invalid or expired coupon.";
      discountMessage.style.color = "#991b1b";
      appliedCoupon = null;
      renderSummary();
      return;
    }
    appliedCoupon = code;
    discountMessage.textContent = `${code} applied. Enjoy ${couponMap[code] * 100}% off.`;
    discountMessage.style.color = "#16a34a";
    renderSummary();
  };

  const validatePaymentDetails = () => {
    if (!selectedMethod) {
      throw new Error("Select a payment method to continue.");
    }
    cardErrors.textContent = "";
    if (selectedMethod === "card") {
      const number = document.getElementById("cardNumber").value.replace(/\s/g, "");
      const expiry = document.getElementById("expiryDate").value;
      const cvv = document.getElementById("cvv").value;
      if (number.length < 16) {
        cardErrors.textContent = "Enter a valid 16 digit card number.";
        throw new Error("Card number incomplete");
      }
      if (!/^\d{2}\/\d{2}$/.test(expiry)) {
        cardErrors.textContent = "Enter expiry in MM/YY format.";
        throw new Error("Invalid expiry");
      }
      if (cvv.length < 3) {
        cardErrors.textContent = "Enter a valid CVV.";
        throw new Error("Invalid CVV");
      }
    }
    if (selectedMethod === "upi") {
      const upi = document.getElementById("upiId").value.trim();
      if (!upi || !upi.includes("@")) {
        throw new Error("Enter a valid UPI ID.");
      }
    }
    if (selectedMethod === "wallet") {
      const wallet = document.getElementById("walletType").value;
      if (!wallet) {
        throw new Error("Select a wallet.");
      }
    }
  };

  const buildOrderPayload = () => {
    const formData = new FormData(paymentForm);
    const now = new Date();
    return {
      customerName: formData.get("name"),
      email: formData.get("email"),
      address: {
        line1: formData.get("address"),
        city: formData.get("city"),
        state: formData.get("state"),
        zip: formData.get("zip"),
      },
      paymentMethod: selectedMethod,
      couponCode: appliedCoupon,
      subtotal: totals.subtotal,
      discount: totals.discount,
      total: totals.total,
      items: cartItems,
      status: selectedMethod === "cod" ? "Pending" : "Processing",
      createdAt: now.toISOString(),
      transactionReference: `TXN-${now.getTime().toString().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`,
    };
  };

  const finalizeOrder = (orderPayload) => {
    gatewayModal.classList.add("hidden");
    const store = window.TFDataStore;
    const savedOrder = typeof store?.addOrder === "function" ? store.addOrder(orderPayload) : orderPayload;
    localStorage.removeItem("cartItems");
    cartItems = [];
    renderSummary();
    successMessage.textContent = `Order ${savedOrder.id} confirmed. Reference ${savedOrder.transactionReference}.`;
    successModal.classList.remove("hidden");
  };

  const launchRazorpayCheckout = (orderPayload) => {
    if (typeof window.Razorpay !== "function") {
      alert("Razorpay SDK has not loaded yet. Please wait a second and try again.");
      return;
    }

    const sanitizedAmount = Math.max(Math.round(orderPayload.total * 100), 100);
    const notes = `${orderPayload.address.line1}, ${orderPayload.address.city}, ${orderPayload.address.state}`;

    const options = {
      key: RAZORPAY_TEST_KEY,
      amount: sanitizedAmount,
      currency: "INR",
      name: "Tomato Tiffin Service",
      description: `Order ${orderPayload.transactionReference}`,
      handler: (response) => {
        const payload = {
          ...orderPayload,
          status: "Paid",
          paymentGateway: "Razorpay Test",
          razorpayPaymentId: response.razorpay_payment_id,
          razorpayOrderId: response.razorpay_order_id,
          razorpaySignature: response.razorpay_signature,
        };
        finalizeOrder(payload);
      },
      prefill: {
        name: orderPayload.customerName || "",
        email: orderPayload.email || "",
      },
      notes: {
        address: notes,
      },
      theme: {
        color: "#ef4444",
      },
      modal: {
        ondismiss: () => {
          alert("Razorpay checkout was closed before completing payment.");
        },
      },
    };

    const razorpay = new window.Razorpay(options);
    razorpay.on("payment.failed", (response) => {
      const message = response.error?.description || "Payment failed, please try again.";
      alert(`${message}\nTip: use Razorpay test card 4111 1111 1111 1111 with any future date/CVV.`);
    });
    razorpay.open();
  };

  const runGateway = (orderPayload) => {
    gatewayModal.classList.remove("hidden");
    gatewayConfirm.classList.add("hidden");
    gatewayProgress.style.width = "0%";
    const steps = [
      "Connecting to your bank...",
      "Authorizing transaction...",
      selectedMethod === "cod" ? "Confirming request..." : "Generating OTP...",
    ];
    let index = 0;
    gatewayStatus.textContent = steps[index];
    const interval = setInterval(() => {
      index += 1;
      const progress = Math.min((index / steps.length) * 100, 100);
      gatewayProgress.style.width = `${progress}%`;
      if (steps[index]) {
        gatewayStatus.textContent = steps[index];
      } else {
        gatewayStatus.textContent = "Awaiting your confirmation...";
        clearInterval(interval);
        gatewayConfirm.classList.remove("hidden");
        gatewayConfirm.focus();
      }
    }, 900);

    gatewayConfirm.onclick = () => finalizeOrder(orderPayload);
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!cartItems.length) {
      alert("Your cart is empty.");
      return;
    }
    try {
      validatePaymentDetails();
      const payload = buildOrderPayload();
      if (selectedMethod === "cod") {
        runGateway(payload);
      } else {
        launchRazorpayCheckout(payload);
      }
    } catch (error) {
      if (error?.message) {
        alert(error.message);
      }
    }
  };

  document.getElementById("applyCoupon")?.addEventListener("click", applyCoupon);
  paymentOptions.forEach((option) => {
    option.addEventListener("click", () => setMethod(option.dataset.method));
  });
  paymentForm?.addEventListener("submit", handleSubmit);

  document.addEventListener("DOMContentLoaded", () => {
    toggleLoader();
    renderSummary();
    if (paymentOptions.length) {
      setMethod("card");
    }
  });

  const cardNumberInput = document.getElementById("cardNumber");
  cardNumberInput?.addEventListener("input", (event) => {
    let value = event.target.value.replace(/\D/g, "").substring(0, 16);
    value = value.replace(/(\d{4})(?=\d)/g, "$1 ");
    event.target.value = value;
  });

  const expiryInput = document.getElementById("expiryDate");
  expiryInput?.addEventListener("input", (event) => {
    let value = event.target.value.replace(/\D/g, "").substring(0, 4);
    if (value.length > 2) {
      value = `${value.slice(0, 2)}/${value.slice(2)}`;
    }
    event.target.value = value;
  });

  const cvvInput = document.getElementById("cvv");
  cvvInput?.addEventListener("input", (event) => {
    event.target.value = event.target.value.replace(/\D/g, "").substring(0, 4);
  });
})();
