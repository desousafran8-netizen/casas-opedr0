// PDV — Casa São Pedro "O Pedrinho"
// Arquivo: app.js
// Usa localStorage para persistência

// ---------- State ----------
const STORAGE = {
  PRODUCTS: 'pdv_products_v1',
  SALES: 'pdv_sales_v1',
  NEXT_SALE_ID: 'pdv_next_sale_v1'
};

let products = [];
let sales = [];
let currentCart = [];
let nextSaleId = 1;

// ---------- Utils ----------
const $ = id => document.getElementById(id);
const format = n => Number(n || 0).toFixed(2);
const now = () => new Date();
const formatDateTime = d => {
  const dt = new Date(d || Date.now());
  return dt.toLocaleString();
};

// ---------- Persistence ----------
function loadAll(){
  products = JSON.parse(localStorage.getItem(STORAGE.PRODUCTS) || '[]');
  sales = JSON.parse(localStorage.getItem(STORAGE.SALES) || '[]');
  nextSaleId = Number(localStorage.getItem(STORAGE.NEXT_SALE_ID) || '1');
}
function saveProducts(){ localStorage.setItem(STORAGE.PRODUCTS, JSON.stringify(products)); }
function saveSales(){ localStorage.setItem(STORAGE.SALES, JSON.stringify(sales)); }
function saveNextSale(){ localStorage.setItem(STORAGE.NEXT_SALE_ID, String(nextSaleId)); }

// ---------- UI: Navigation & Clock ----------
document.querySelectorAll('nav button').forEach(btn=>{
  btn.addEventListener('click', ()=> {
    document.querySelectorAll('nav button').forEach(b=>b.classList.remove('active'));
    btn.classList.add('active');
    showSection(btn.dataset.section);
  });
});
function showSection(id){
  document.querySelectorAll('.content-section').forEach(s => s.classList.remove('active'));
  document.getElementById(id).classList.add('active');
  if(id === 'sales') renderSalesList();
  if(id === 'stock') renderStock();
  if(id === 'products') {} // nothing special
}

function startClock(){
  setInterval(()=>{
    $('clock').textContent = new Date().toLocaleString();
  },1000);
}

// ---------- Product Management ----------
$('productForm').addEventListener('submit', e=>{
  e.preventDefault();
  const p = {
    codigo: $('pCodigo').value.trim(),
    nome: $('pNome').value.trim(),
    marca: $('pMarca').value.trim(),
    modelo: $('pModelo').value.trim(),
    fornecedor: $('pFornecedor').value.trim(),
    categoria: $('pCategoria').value.trim(),
    cor: $('pCor').value.trim(),
    valor: parseFloat($('pValor').value) || 0,
    descricao: $('pDescricao').value.trim(),
    quantidade: parseInt($('pQuantidade').value) || 0
  };
  if(!p.codigo || !p.nome) return alert('Código e nome são obrigatórios.');
  // check duplicate code -> update if exists
  const idx = products.findIndex(x => x.codigo === p.codigo);
  if(idx >= 0){
    products[idx] = p;
  } else {
    products.push(p);
  }
  saveProducts();
  renderStock();
  alert('Produto salvo com sucesso.');
  $('productForm').reset();
});

$('btnClearForm').addEventListener('click', ()=> $('productForm').reset());

// ---------- Stock UI ----------
function renderStock(){
  const tbody = $('stockBody');
  tbody.innerHTML = '';
  products.forEach(p=>{
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${p.codigo}</td>
      <td>${p.nome} <div class="muted small">${p.marca || ''} ${p.modelo || ''}</div></td>
      <td>${p.quantidade}</td>
      <td>R$ ${format(p.valor)}</td>
      <td>
        <button class="small-btn" data-code="${p.codigo}" data-action="inc">+1</button>
        <button class="small-btn" data-code="${p.codigo}" data-action="dec">-1</button>
        <button class="small-btn" data-code="${p.codigo}" data-action="edit">Editar</button>
      </td>
    `;
    tbody.appendChild(tr);
  });

  // alerts
  const alerts = $('stockAlerts');
  alerts.innerHTML = '';
  const low = products.filter(p => p.quantidade < 5);
  if(low.length){
    const div = document.createElement('div');
    div.className = 'alert';
    div.textContent = 'Atenção: estoque abaixo de 5 unidades para: ' + low.map(x => `${x.nome} (${x.quantidade})`).join(', ');
    alerts.appendChild(div);
  }

  tbody.querySelectorAll('button').forEach(btn=>{
    btn.addEventListener('click', ()=> {
      const code = btn.dataset.code;
      const action = btn.dataset.action;
      const p = products.find(x => x.codigo === code);
      if(!p) return;
      if(action === 'inc'){ p.quantidade += 1; saveProducts(); renderStock(); }
      if(action === 'dec'){ if(confirm('Diminuir 1 unidade?')) { p.quantidade = Math.max(0, p.quantidade - 1); saveProducts(); renderStock(); } }
      if(action === 'edit'){ // fill form for editing
        $('pCodigo').value = p.codigo;
        $('pNome').value = p.nome;
        $('pMarca').value = p.marca;
        $('pModelo').value = p.modelo;
        $('pFornecedor').value = p.fornecedor;
        $('pCategoria').value = p.categoria;
        $('pCor').value = p.cor;
        $('pValor').value = p.valor;
        $('pDescricao').value = p.descricao;
        $('pQuantidade').value = p.quantidade;
        showSection('products');
      }
    });
  });
}

// ---------- Sale / Cart ----------
function newSale(){
  currentCart = [];
  $('cartBody').innerHTML = '';
  $('itemsTotal').textContent = '0.00';
  $('amountDue').value = '';
  $('amountPaid').value = '';
  $('change').textContent = '0.00';
  $('btnPrintInvoice').disabled = true;
  $('saleNumber').textContent = String(nextSaleId);
  $('saleDateTime').textContent = formatDateTime();
}
document.getElementById('btnNewSale').addEventListener('click', ()=> {
  nextSaleId = Math.max(nextSaleId, nextSaleId+0); // no-op keep id
  newSale();
});

function addToCart(product, qty = 1){
  const existing = currentCart.find(i => i.codigo === product.codigo);
  if(existing) existing.qtd += qty;
  else currentCart.push({ ...product, qtd: qty });
  renderCart();
}

function renderCart(){
  const tbody = $('cartBody');
  tbody.innerHTML = '';
  let total = 0;
  currentCart.forEach((it, idx) => {
    const lineTotal = it.qtd * it.valor;
    total += lineTotal;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${it.codigo}</td>
      <td>${it.nome}</td>
      <td><input type="number" min="1" value="${it.qtd}" data-idx="${idx}" class="qty-input" /></td>
      <td>R$ ${format(it.valor)}</td>
      <td>R$ ${format(lineTotal)}</td>
      <td><button class="small-btn remove" data-idx="${idx}">Remover</button></td>
    `;
    tbody.appendChild(tr);
  });
  $('itemsTotal').textContent = format(total);
  $('amountDue').value = format(total);
  // events
  tbody.querySelectorAll('.qty-input').forEach(inp=>{
    inp.addEventListener('change', e=>{
      const idx = Number(inp.dataset.idx);
      const v = parseInt(inp.value) || 1;
      currentCart[idx].qtd = v;
      renderCart();
    });
  });
  tbody.querySelectorAll('.remove').forEach(btn=>{
    btn.addEventListener('click', ()=>{
      const idx = Number(btn.dataset.idx);
      currentCart.splice(idx,1);
      renderCart();
    });
  });
}

// search and add
$('btnFind').addEventListener('click', ()=> performSearchAdd());
$('searchInput').addEventListener('keydown', e => { if(e.key === 'Enter') performSearchAdd(); });

function performSearchAdd(){
  const q = $('searchInput').value.trim().toLowerCase();
  if(!q) return alert('Digite código ou nome.');
  // try exact code first
  let prod = products.find(p => p.codigo.toLowerCase() === q);
  if(!prod){
    prod = products.find(p => p.nome.toLowerCase().includes(q));
  }
  if(!prod) return alert('Produto não encontrado.');
  if(prod.quantidade <= 0) return alert('Produto sem estoque.');
  addToCart(prod, 1);
  $('searchInput').value = '';
}

// complete sale
$('btnCompleteSale').addEventListener('click', () => {
  if(currentCart.length === 0) return alert('Carrinho vazio.');
  const itemsTotal = Number($('itemsTotal').textContent);
  const amountPaid = parseFloat($('amountPaid').value) || 0;
  const paymentMethod = $('paymentMethod').value;
  if(amountPaid < itemsTotal && paymentMethod === 'dinheiro') return alert('Pagamento em dinheiro menor que o total.');
  // compute troco
  const change = (amountPaid - itemsTotal) > 0 ? (amountPaid - itemsTotal) : 0;
  $('change').textContent = format(change);

  // create sale object
  const sale = {
    id: nextSaleId++,
    datetime: new Date().toISOString(),
    items: currentCart.map(i => ({ codigo: i.codigo, nome: i.nome, qtd: i.qtd, valor: i.valor })),
    total: itemsTotal,
    paymentMethod,
    paid: amountPaid,
    change: change
  };
  // update stock
  for(const it of sale.items){
    const p = products.find(x => x.codigo === it.codigo);
    if(p){
      p.quantidade = Math.max(0, p.quantidade - it.qtd);
    }
  }
  sales.unshift(sale);
  saveProducts();
  saveSales();
  saveNextSale();
  renderStock();
  renderSalesList();
  $('btnPrintInvoice').disabled = false;
  alert('Venda realizada com sucesso. Você pode imprimir a nota fiscal.');
});

// print invoice
$('btnPrintInvoice').addEventListener('click', ()=> {
  if(sales.length === 0) return alert('Nenhuma venda para imprimir.');
  const sale = sales[0]; // last realizada
  const html = buildInvoiceHtml(sale);
  const w = window.open('', '_blank');
  w.document.write(html);
  w.document.close();
  w.focus();
  w.print();
});

// build printable invoice HTML
function buildInvoiceHtml(sale){
  const itemsHtml = sale.items.map(it => `<tr><td>${it.codigo}</td><td>${it.nome}</td><td style="text-align:center">${it.qtd}</td><td style="text-align:right">R$ ${format(it.valor)}</td><td style="text-align:right">R$ ${format(it.qtd * it.valor)}</td></tr>`).join('');
  const html = `
  <html>
  <head>
    <meta charset="utf-8" />
    <title>Nota Fiscal Venda ${sale.id}</title>
    <style>
      body{font-family:Arial, sans-serif;padding:20px}
      h2{text-align:center}
      table{width:100%;border-collapse:collapse;margin-top:10px}
      td,th{border-bottom:1px solid #ddd;padding:6px}
      .right{text-align:right}
      .center{text-align:center}
    </style>
  </head>
  <body>
    <h2>Casa São Pedro "O Pedrinho"</h2>
    <div>Nº venda: ${sale.id}</div>
    <div>Data/Hora: ${formatDateTime(sale.datetime)}</div>
    <table>
      <thead><tr><th>Código</th><th>Produto</th><th>Qtd</th><th>Preço unit.</th><th>Total</th></tr></thead>
      <tbody>${itemsHtml}</tbody>
    </table>
    <hr />
    <div>Total: R$ ${format(sale.total)}</div>
    <div>Pagamento: ${sale.paymentMethod} | Recebido: R$ ${format(sale.paid)} | Troco: R$ ${format(sale.change)}</div>
    <p>Obrigado pela preferência, Volte sempre!</p>
  </body>
  </html>`;
  return html;
}

// ---------- Sales list / reports ----------
function renderSalesList(){
  const tbody = $('salesBody');
  tbody.innerHTML = '';
  let totalToday = 0;
  const today = new Date();
  const weekAgo = new Date(); weekAgo.setDate(today.getDate() - 6);

  let totalWeek = 0;
  sales.forEach(sale => {
    const dt = new Date(sale.datetime);
    const tr = document.createElement('tr');
    tr.innerHTML = `<td>${sale.id}</td><td>${formatDateTime(sale.datetime)}</td><td>${sale.items.length}</td><td>R$ ${format(sale.total)}</td><td>${sale.paymentMethod}</td>`;
    tbody.appendChild(tr);
    if(isSameDay(dt, today)) totalToday += sale.total;
    if(dt >= weekAgo) totalWeek += sale.total;
  });
  $('soldToday').textContent = format(totalToday);
  $('soldWeek').textContent = format(totalWeek);
}

function isSameDay(d1, d2){
  return d1.getFullYear() === d2.getFullYear() && d1.getMonth() === d2.getMonth() && d1.getDate() === d2.getDate();
}

// export / print sales report
$('btnExportReport').addEventListener('click', ()=>{
  const html = buildReportHtml(sales);
  const w = window.open('', '_blank');
  w.document.write(html);
  w.document.close();
  w.focus();
  w.print();
});

function buildReportHtml(salesData){
  const rows = salesData.map(s => `<tr><td>${s.id}</td><td>${formatDateTime(s.datetime)}</td><td>${s.items.length}</td><td style="text-align:right">R$ ${format(s.total)}</td><td>${s.paymentMethod}</td></tr>`).join('');
  const total = salesData.reduce((acc,s)=>acc + s.total, 0);
  return `
  <html><head><meta charset="utf-8"><title>Relatório de Vendas</title>
  <style>body{font-family:Arial;padding:18px}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ddd;padding:6px}</style></head>
  <body>
    <h2>Relatório de Vendas — Casa São Pedro "O Pedrinho"</h2>
    <div>Gerado em: ${formatDateTime()}</div>
    <table><thead><tr><th>Nº</th><th>Data/Hora</th><th>Itens</th><th>Total</th><th>Forma</th></tr></thead><tbody>${rows}</tbody></table>
    <hr /><div>Total geral: R$ ${format(total)}</div>
  </body></html>`;
}

// ---------- Initialization ----------
function init(){
  loadAll();
  renderStock();
  renderSalesList();
  startClock();
  newSale();
}
init();
