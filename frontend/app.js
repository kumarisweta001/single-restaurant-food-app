const Rs = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

const state = {
  menu: null,
  cart: JSON.parse(localStorage.getItem('cart') || '[]')
};

const el = s => document.querySelector(s);
const els = s => Array.from(document.querySelectorAll(s));

function saveCart(){ localStorage.setItem('cart', JSON.stringify(state.cart)); renderCartCount(); }
function addToCart(item){
  const line = state.cart.find(l => l.id === item.id);
  if(line) line.qty += 1; else state.cart.push({ ...item, qty: 1 });
  saveCart();
}
function changeQty(id, delta){
  const i = state.cart.findIndex(l => l.id === id);
  if(i>-1){
    state.cart[i].qty += delta;
    if(state.cart[i].qty <= 0) state.cart.splice(i,1);
    saveCart(); renderCart();
  }
}
function subtotal(){ return state.cart.reduce((s,l)=> s + l.price*l.qty, 0); }

async function fetchMenu(){
  const res = await fetch(`${window.BACKEND_URL}/api/menu`);
  const data = await res.json();
  state.menu = data;
  renderMenu();
}
function renderMenu(){
  if(!state.menu) return;
  el('#restaurant-name').textContent = state.menu.restaurant?.name || 'Restaurant';
  const container = el('#menu');
  container.innerHTML = '';
  state.menu.categories.forEach(cat => {
    const card = document.createElement('div');
    card.className = 'card';
    const h = document.createElement('h2'); h.textContent = cat.name;
    const grid = document.createElement('div'); grid.className = 'grid';
    card.appendChild(h); card.appendChild(grid);
    cat.items.forEach(it => {
      const wrap = document.createElement('div'); wrap.className = 'item card';
      wrap.innerHTML = `
        <img src="${it.image || 'assets/placeholder.jpg'}" alt="${it.name}"/>
        <div class="item-info">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px">
            <strong>${it.name}</strong>
            <span class="price">${Rs.format(it.price)}</span>
          </div>
          <p class="muted">${it.desc || ''}</p>
          <span class="badge">${it.veg ? 'VEG' : 'NON-VEG'}</span>
        </div>
        <button class="btn primary add" data-id="${it.id}">Add</button>
      `;
      grid.appendChild(wrap);
    });
    container.appendChild(card);
  });
  els('.add').forEach(b => b.addEventListener('click', () => {
    const item = findItem(b.dataset.id);
    addToCart({ id: item.id, name: item.name, price: item.price, image: item.image });
  }));
}
function findItem(id){
  for(const c of state.menu.categories){
    const it = c.items.find(i => i.id===id);
    if(it) return it;
  }
  return null;
}

function renderCartCount(){
  el('#cart-count').textContent = state.cart.reduce((s,l)=> s + l.qty, 0);
}

function openDrawer(){ el('#cart-drawer').classList.remove('hidden'); renderCart(); }
function closeDrawer(){ el('#cart-drawer').classList.add('hidden'); }

function renderCart(){
  const container = el('#cart-items');
  container.innerHTML = '';
  state.cart.forEach(line => {
    const row = document.createElement('div'); row.className = 'cart-line';
    row.innerHTML = `
      <img src="${line.image || 'assets/placeholder.jpg'}" alt="${line.name}"/>
      <div><strong>${line.name}</strong><div class="muted">${Rs.format(line.price)}</div></div>
      <div class="qty">
        <button data-id="${line.id}" data-d="-1">-</button>
        <span>${line.qty}</span>
        <button data-id="${line.id}" data-d="1">+</button>
      </div>
      <div>${Rs.format(line.price*line.qty)}</div>
    `;
    container.appendChild(row);
  });
  els('.qty button').forEach(b => b.addEventListener('click', () => changeQty(b.dataset.id, Number(b.dataset.d))));
  const sub = subtotal();
  el('#subtotal').textContent = Rs.format(sub);
  const delivery = 30;
  el('#delivery').textContent = Rs.format(delivery);
  el('#grand').textContent = Rs.format(sub + delivery);
}

async function placeOrder(evt){
  evt.preventDefault();
  if(state.cart.length===0) return;
  const form = new FormData(evt.currentTarget);
  const customer = { name: form.get('name'), phone: form.get('phone'), address: form.get('address') };
  const items = state.cart.map(l => ({ id: l.id, name: l.name, price: l.price, qty: l.qty }));
  const res = await fetch(`${window.BACKEND_URL}/api/orders`, {
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body: JSON.stringify({ items, customer })
  });
  const data = await res.json();
  if(res.ok){
    state.cart = []; saveCart(); renderCart();
    trackOrder(data.id);
  } else {
    alert(data.error || 'Failed to place order');
  }
}

let pollTimer = null;
async function trackOrder(id){
  el('#order-status').classList.remove('hidden');
  const box = el('#order-status');
  async function poll(){
    const r = await fetch(`${window.BACKEND_URL}/api/orders/${id}`);
    if(!r.ok) return;
    const o = await r.json();
    box.textContent = `Order #${o.id} — Status: ${o.status}`;
    if(['delivered','cancelled'].includes(o.status)){ clearInterval(pollTimer); }
  }
  await poll();
  pollTimer = setInterval(poll, 4000);
}

document.addEventListener('DOMContentLoaded', () => {
  el('#year').textContent = new Date().getFullYear();
  fetchMenu();
  renderCartCount();
  el('#view-cart').addEventListener('click', openDrawer);
  el('#close-drawer').addEventListener('click', closeDrawer);
  el('#checkout-form').addEventListener('submit', placeOrder);
});
