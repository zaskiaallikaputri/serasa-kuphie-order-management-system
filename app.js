"use strict";

const TAX_PERCENT = 10;

const state = {
  screen: "login", // login | role | app
  role: "owner", // owner | kasir | dapur
  page: "dash",
  cart: [], // {name, price, qty}
  pay: "Tunai", // Tunai | QRIS | Debit
  done: [true, true, true],
  modal: "", // '' | 'pay' | 'done'
  lastOrderId: "#132AJL",
};

const NAV = {
  owner: [
    { icon: "grid_view", label: "Dashboard", key: "dash" },
    { icon: "inventory_2", label: "Produk", key: "produk" },
    { icon: "shopping_cart", label: "Pesanan", key: "pesanan" },
    { icon: "description", label: "Laporan", key: "laporan" },
  ],
  kasir: [
    { icon: "grid_view", label: "Dashboard", key: "dash" },
    { icon: "point_of_sale", label: "Kasir", key: "pos" },
    { icon: "receipt_long", label: "Transaksi", key: "trx" },
    { icon: "description", label: "Laporan", key: "laporan" },
  ],
  dapur: [
    { icon: "grid_view", label: "Dashboard", key: "dash" },
    { icon: "shopping_cart", label: "Pesanan", key: "list" },
    { icon: "checklist", label: "Checklist Pesanan", key: "check" },
    { icon: "history", label: "Riwayat Pesanan", key: "riwayat" },
  ],
};

function rp(n) {
  return "Rp. " + Math.round(n).toLocaleString("id-ID");
}

function setState(patch) {
  Object.assign(state, typeof patch === "function" ? patch(state) : patch);
  render();
}

/* ---------------- navigation actions ---------------- */
const actions = {
  goRole: () => setState({ screen: "role" }),
  goLogin: () => setState({ screen: "login" }),
  goOwner: () => setState({ screen: "app", role: "owner", page: "dash" }),
  goKasir: () => setState({ screen: "app", role: "kasir", page: "pos" }),
  goDapur: () => setState({ screen: "app", role: "dapur", page: "list" }),
  logout: () => setState({ screen: "role", modal: "" }),
  goLaporan: () => setState({ page: "laporan" }),
  goPesanan: () => setState({ page: "pesanan" }),
  goProduk: () => setState({ page: "produk" }),
  goKasirPos: () => setState({ page: "pos" }),
  goKasirTrx: () => setState({ page: "trx" }),
  goDapurList: () => setState({ page: "list" }),
  goDapurCheck: () => setState({ page: "check" }),
  openPay: () => {
    if (state.cart.length) setState({ modal: "pay" });
  },
  closeModal: () => setState({ modal: "" }),
  confirmPay: () =>
    setState({
      modal: "done",
      cart: [],
      lastOrderId:
        "#" + Math.random().toString(36).slice(2, 6).toUpperCase() + "JL",
    }),
  finishOrder: () => setState({ page: "list" }),
};

function addItem(name, price) {
  setState((s) => {
    const cart = s.cart.map((l) => ({ ...l }));
    const hit = cart.find((l) => l.name === name);
    if (hit) hit.qty += 1;
    else cart.push({ name, price, qty: 1 });
    return { cart };
  });
}

function bump(name, d) {
  setState((s) => {
    const cart = s.cart.map((l) => ({ ...l }));
    const hit = cart.find((l) => l.name === name);
    if (!hit) return {};
    hit.qty += d;
    return { cart: cart.filter((l) => l.qty > 0) };
  });
}

/* ---------------- render ---------------- */
function render() {
  // top-level screens
  document
    .getElementById("view-login")
    .classList.toggle("active", state.screen === "login");
  document
    .getElementById("view-role")
    .classList.toggle("active", state.screen === "role");
  document
    .getElementById("view-app")
    .classList.toggle("active", state.screen === "app");

  if (state.screen === "app") renderApp();

  document
    .getElementById("view-payModal")
    .classList.toggle("active", state.modal === "pay");
  document
    .getElementById("view-doneModal")
    .classList.toggle("active", state.modal === "done");

  if (state.modal === "pay") {
    document.getElementById("modalTotalText").textContent = totalText();
    document.getElementById("modalPayMethod").textContent = state.pay;
  }
  if (state.modal === "done") {
    document.getElementById("lastOrderIdText").textContent = state.lastOrderId;
  }
}

function subtotal() {
  return state.cart.reduce((a, l) => a + l.price * l.qty, 0);
}
function taxVal() {
  return Math.round((subtotal() * TAX_PERCENT) / 100);
}
function totalText() {
  return rp(subtotal() + taxVal());
}

function renderApp() {
  document.getElementById("brandLine").textContent =
    state.role === "owner" ? "Serasa Kuphie" : "Serasa Kuphie Selatan";
  document.getElementById("menuLabel").style.display =
    state.role !== "owner" ? "" : "none";

  // sidebar nav
  const navList = document.getElementById("navList");
  navList.innerHTML = "";
  NAV[state.role].forEach((item) => {
    const el = document.createElement("div");
    el.className = "nav-item" + (state.page === item.key ? " is-active" : "");
    el.innerHTML =
      '<div class="active-bar"></div><span class="icon">' +
      item.icon +
      "</span><span>" +
      item.label +
      "</span>";
    el.addEventListener("click", () => setState({ page: item.key }));
    navList.appendChild(el);
  });

  // page visibility
  const activeKey = state.role + ":" + state.page;
  document.querySelectorAll(".page").forEach((p) => {
    p.classList.toggle("active", p.dataset.page === activeKey);
  });

  document.getElementById("lowStockAlert").style.display =
    activeKey === "owner:dash" ? "flex" : "none";

  if (activeKey === "kasir:pos") renderPos();
  if (activeKey === "dapur:check") renderChecklist();
}

/* ---------------- kasir POS ---------------- */
function renderPos() {
  const list = document.getElementById("cartList");
  list.innerHTML = "";
  if (state.cart.length === 0) {
    list.innerHTML =
      '<div class="cart-empty"><span class="icon">remove_shopping_cart</span>' +
      "<p>Keranjang masih kosong.<br>Ketuk produk untuk menambah.</p></div>";
  } else {
    state.cart.forEach((line) => {
      const row = document.createElement("div");
      row.className = "cart-line";
      row.innerHTML =
        '<div class="name-wrap" style="flex:1;min-width:0">' +
        '<div class="name">' +
        line.name +
        '</div><div class="price">' +
        rp(line.price) +
        "</div></div>" +
        '<div class="qtybox">' +
        '<button data-dec="' +
        line.name +
        '">–</button>' +
        '<div class="qty">' +
        line.qty +
        "</div>" +
        '<button data-inc="' +
        line.name +
        '">+</button>' +
        "</div>" +
        '<div class="total">' +
        rp(line.price * line.qty) +
        "</div>";
      list.appendChild(row);
    });
  }

  document.getElementById("cartCount").textContent =
    state.cart.reduce((a, l) => a + l.qty, 0) + " item";
  document.getElementById("subtotalText").textContent = rp(subtotal());
  document.getElementById("taxLabel").textContent =
    "Pajak & Layanan (" + TAX_PERCENT + "%)";
  document.getElementById("taxText").textContent = rp(taxVal());
  document.getElementById("totalText").textContent = totalText();
  document.getElementById("payMethodText").textContent = state.pay;

  document.querySelectorAll("#payMethods button").forEach((b) => {
    b.classList.toggle("is-active", b.dataset.pay === state.pay);
  });

  document.getElementById("btnOpenPay").style.opacity = state.cart.length
    ? "1"
    : ".5";
}

/* ---------------- dapur checklist ---------------- */
function renderChecklist() {
  document.querySelectorAll("#checkList .check-row").forEach((row) => {
    const idx = +row.dataset.idx;
    row
      .querySelector('[data-if="checked"]')
      .style.setProperty("display", state.done[idx] ? "" : "none");
    row
      .querySelector('[data-if="unchecked"]')
      .style.setProperty("display", state.done[idx] ? "none" : "");
  });

  const doneCount = state.done.filter(Boolean).length;
  const pct = Math.round((doneCount / state.done.length) * 100);

  document.getElementById("progressRing").style.background =
    "conic-gradient(#e02020 0 " + pct + "%, #ececec " + pct + "% 100%)";
  document.getElementById("progressPct").textContent = pct + " %";
  document.getElementById("doneText").textContent =
    doneCount + " / " + state.done.length + " Item selesai";
  document.getElementById("readyText").textContent =
    pct === 100 ? "Semua item sudah siap" : "Menunggu item lain diselesaikan";
}

/* ---------------- event wiring ---------------- */
document.addEventListener("click", (e) => {
  const actionEl = e.target.closest("[data-action]");
  if (actionEl && actions[actionEl.dataset.action]) {
    actions[actionEl.dataset.action]();
    return;
  }

  const productCard = e.target.closest("#productGrid .product-card");
  if (productCard) {
    addItem(productCard.dataset.name, +productCard.dataset.price);
    return;
  }

  const payBtn = e.target.closest("#payMethods button");
  if (payBtn) {
    setState({ pay: payBtn.dataset.pay });
    return;
  }

  const openPayBtn = e.target.closest("#btnOpenPay");
  if (openPayBtn) {
    actions.openPay();
    return;
  }

  const incBtn = e.target.closest("#cartList [data-inc]");
  if (incBtn) {
    bump(incBtn.dataset.inc, 1);
    return;
  }
  const decBtn = e.target.closest("#cartList [data-dec]");
  if (decBtn) {
    bump(decBtn.dataset.dec, -1);
    return;
  }

  const dapurRow = e.target.closest("#dapurListRows .dapur-open");
  if (dapurRow) {
    setState({ page: "check" });
    return;
  }

  const checkRow = e.target.closest("#checkList .check-row");
  if (checkRow) {
    const idx = +checkRow.dataset.idx;
    setState((s) => {
      const done = s.done.slice();
      done[idx] = !done[idx];
      return { done };
    });
    return;
  }
});

render();
