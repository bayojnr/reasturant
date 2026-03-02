const DELIVERY_FEE = 1500;
const STORAGE_KEY = "naija_bites_cart_v1";

const cartItemsEl = document.getElementById("cart-items");
const itemsCountEl = document.getElementById("items-count");
const cartSubtotalEl = document.getElementById("cart-subtotal");
const cartDeliveryEl = document.getElementById("cart-delivery");
const cartTotalEl = document.getElementById("cart-total");
const clearCartBtn = document.getElementById("clear-cart");
const orderForm = document.getElementById("order-form");
const orderMessageEl = document.getElementById("order-message");
const whatsappOrderBtn = document.getElementById("whatsapp-order");
const RESTAURANT_WHATSAPP_NUMBER = "2348000000000";

let cart = loadCart();

function formatPrice(amount) {
  return `N${amount.toLocaleString()}`;
}

function saveCart() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
}

function loadCart() {
  try {
    const savedCart = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!savedCart || typeof savedCart !== "object") {
      return {};
    }
    return savedCart;
  } catch {
    return {};
  }
}

function cartEntries() {
  return Object.values(cart);
}

function addToCart(itemData) {
  const { id, name, price } = itemData;

  if (cart[id]) {
    cart[id].quantity += 1;
  } else {
    cart[id] = { id, name, price, quantity: 1 };
  }

  saveCart();
  renderCart();
}

function updateQuantity(id, delta) {
  const item = cart[id];
  if (!item) {
    return;
  }

  item.quantity += delta;

  if (item.quantity <= 0) {
    delete cart[id];
  }

  saveCart();
  renderCart();
}

function removeItem(id) {
  delete cart[id];
  saveCart();
  renderCart();
}

function clearCart() {
  cart = {};
  saveCart();
  renderCart();
}

function setOrderMessage(message, type = "") {
  orderMessageEl.textContent = message;
  orderMessageEl.className = "order-message";

  if (type) {
    orderMessageEl.classList.add(type);
  }
}

function calculateTotals() {
  const entries = cartEntries();
  const itemsCount = entries.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = entries.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const delivery = subtotal > 0 ? DELIVERY_FEE : 0;
  const total = subtotal + delivery;

  return { itemsCount, subtotal, delivery, total };
}

function renderCart() {
  const entries = cartEntries();
  const totals = calculateTotals();

  cartItemsEl.innerHTML = "";

  if (entries.length === 0) {
    cartItemsEl.innerHTML = '<li class="empty">Your cart is empty.</li>';
  } else {
    entries.forEach((item) => {
      const li = document.createElement("li");
      li.className = "cart-item";
      li.innerHTML = `
        <div>
          <p class="cart-name">${item.name}</p>
          <p class="cart-line-price">${formatPrice(item.price)} each</p>
        </div>
        <div class="cart-actions">
          <button class="qty-btn" data-action="decrease" data-id="${item.id}" type="button">-</button>
          <span class="qty">${item.quantity}</span>
          <button class="qty-btn" data-action="increase" data-id="${item.id}" type="button">+</button>
          <button class="remove-btn" data-action="remove" data-id="${item.id}" type="button">Remove</button>
        </div>
      `;
      cartItemsEl.appendChild(li);
    });
  }

  itemsCountEl.textContent = String(totals.itemsCount);
  cartSubtotalEl.textContent = formatPrice(totals.subtotal);
  cartDeliveryEl.textContent = formatPrice(totals.delivery);
  cartTotalEl.textContent = formatPrice(totals.total);
  clearCartBtn.disabled = entries.length === 0;
}

function validateOrderForm(formData) {
  const name = (formData.get("name") || "").toString().trim();
  const phone = (formData.get("phone") || "").toString().trim();
  const address = (formData.get("address") || "").toString().trim();

  if (cartEntries().length === 0) {
    return "Add at least one menu item to the cart.";
  }

  if (!name || !phone || !address) {
    return "Please fill in full name, phone number, and delivery address.";
  }

  if (!/^\+?\d[\d\s-]{8,}$/.test(phone)) {
    return "Enter a valid phone number.";
  }

  return "";
}

function buildOrderText(formData) {
  const totals = calculateTotals();
  const lines = cartEntries().map((item) => {
    const lineTotal = item.price * item.quantity;
    return `- ${item.name} x${item.quantity} (${formatPrice(lineTotal)})`;
  });

  const name = formData.get("name").toString().trim();
  const phone = formData.get("phone").toString().trim();
  const address = formData.get("address").toString().trim();
  const note = formData.get("note").toString().trim();

  return [
    "Hello Naija Bites, I want to place an order:",
    "",
    ...lines,
    "",
    `Subtotal: ${formatPrice(totals.subtotal)}`,
    `Delivery: ${formatPrice(totals.delivery)}`,
    `Total: ${formatPrice(totals.total)}`,
    "",
    `Name: ${name}`,
    `Phone: ${phone}`,
    `Address: ${address}`,
    `Note: ${note || "None"}`
  ].join("\n");
}

document.querySelectorAll(".add-to-cart").forEach((button) => {
  button.addEventListener("click", () => {
    const menuItem = button.closest(".menu-item");
    addToCart({
      id: menuItem.dataset.id,
      name: menuItem.dataset.name,
      price: Number(menuItem.dataset.price)
    });
    setOrderMessage("Item added to cart.");
  });
});

cartItemsEl.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLButtonElement)) {
    return;
  }

  const action = target.dataset.action;
  const id = target.dataset.id;

  if (!id) {
    return;
  }

  if (action === "increase") {
    updateQuantity(id, 1);
  }

  if (action === "decrease") {
    updateQuantity(id, -1);
  }

  if (action === "remove") {
    removeItem(id);
  }
});

clearCartBtn.addEventListener("click", () => {
  clearCart();
  setOrderMessage("Cart cleared.");
});

orderForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(orderForm);
  const validationError = validateOrderForm(formData);

  if (validationError) {
    setOrderMessage(validationError, "error");
    return;
  }

  const orderId = `NB-${Date.now().toString().slice(-6)}`;
  clearCart();
  orderForm.reset();
  setOrderMessage(`Order ${orderId} placed successfully. We will call you shortly.`, "success");
});

whatsappOrderBtn.addEventListener("click", () => {
  const formData = new FormData(orderForm);
  const validationError = validateOrderForm(formData);

  if (validationError) {
    setOrderMessage(validationError, "error");
    return;
  }

  if (!/^\d{10,15}$/.test(RESTAURANT_WHATSAPP_NUMBER)) {
    setOrderMessage("Restaurant WhatsApp number is not configured correctly.", "error");
    return;
  }

  const message = buildOrderText(formData);
  const url = `https://wa.me/${RESTAURANT_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  window.open(url, "_blank", "noopener");
  setOrderMessage("Opening WhatsApp with your order details...", "success");
});

renderCart();
