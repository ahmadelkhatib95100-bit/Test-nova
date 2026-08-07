
const defaultTransactions = [
  {icon:"", name:"Apple", meta:"Shopping · Aujourd’hui", amount:-129.00, dateLabel:"Aujourd’hui", photo:null},
  {icon:"€", name:"Salaire", meta:"Revenu · Hier", amount:4250.00, dateLabel:"Hier", positive:true, photo:null},
  {icon:"🚕", name:"Uber", meta:"Transport · 6 août", amount:-18.60, dateLabel:"6 août", photo:null},
  {icon:"🛒", name:"Carrefour", meta:"Courses · 5 août", amount:-84.20, dateLabel:"5 août", photo:null},
  {icon:"▶", name:"Netflix", meta:"Abonnements · 4 août", amount:-17.99, dateLabel:"4 août", photo:null}
];

let transactions = JSON.parse(localStorage.getItem("nova_transactions") || "null") || defaultTransactions;
let selectedRecipient = "Nour";
let frozen = false;
let balanceHidden = false;
let pendingPhoto = null;

function saveTransactions(){
  localStorage.setItem("nova_transactions", JSON.stringify(transactions));
}

function formatAmount(value){
  const sign = value >= 0 ? "+" : "−";
  return `${sign}${Math.abs(value).toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})} €`;
}

function txHTML(items=transactions){
  return `<div class="panel">${items.map((t,i) => `
    <div class="tx" onclick="openExpense(${i})">
      <div class="merchant-icon ${t.photo ? 'photo-icon' : ''}">
        ${t.photo ? `<img src="${t.photo}" alt="">` : (t.icon || "€")}
      </div>
      <div class="tx-main">
        <div class="tx-title">${escapeHTML(t.name)}</div>
        <div class="tx-sub">${escapeHTML(t.meta || t.dateLabel || "")}</div>
      </div>
      <div class="tx-amount ${t.amount >= 0 ? "positive":""}">${formatAmount(Number(t.amount))}</div>
    </div>`).join("")}</div>`;
}

function escapeHTML(str){
  return String(str ?? "").replace(/[&<>"']/g, s => ({
    "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"
  }[s]));
}

function home(){
  return `
  <div class="header">
    <div><div class="hello">Bonsoir</div><div class="name">Ahmad</div></div>
    <div class="avatar">A</div>
  </div>
  <section class="balance-card">
    <div class="balance-label"><span>Solde total</span><button class="link-btn" onclick="toggleBalance()">◉</button></div>
    <div class="balance">${balanceHidden ? "••••••" : "8 420,34 €"}</div>
    <div class="balance-foot"><span>↗ +8,4 % ce mois</span><span class="pill">EUR</span></div>
  </section>
  <div class="actions">
    ${action("＋","Dépense","addExpense")}
    ${action("↗","Envoyer","payments")}
    ${action("↙","Recevoir","Réception fictive")}
    ${action("•••","Plus","Fonction fictive")}
  </div>
  <div class="section-title"><h2>Dépenses & transactions</h2><button class="link-btn" onclick="showAllTransactions()">Voir tout</button></div>
  ${txHTML(transactions.slice(0,5))}
  `;
}

function action(icon,label,target){
  let js;
  if(target==="payments") js="go('payments')";
  else if(target==="addExpense") js="go('addExpense')";
  else js=`toast('${target}')`;
  return `<button class="action" onclick="${js}"><div class="action-icon">${icon}</div><small>${label}</small></button>`;
}

function addExpense(){
  const now = new Date();
  const local = new Date(now.getTime() - now.getTimezoneOffset()*60000).toISOString();
  const date = local.slice(0,10);
  const time = local.slice(11,16);
  return `
    <div class="page-title">Ajouter une dépense</div>
    <div class="expense-form">
      <label class="field-label">Nom de la dépense</label>
      <input id="expenseName" class="form-input" placeholder="Ex. Restaurant, taxi, achat..." />

      <label class="field-label">Montant</label>
      <div class="money-input-wrap">
        <input id="expenseAmount" class="form-input money-input" inputmode="decimal" placeholder="0,00" />
        <span>€</span>
      </div>

      <label class="field-label">Photo</label>
      <label class="photo-picker" for="expensePhoto">
        <div id="photoPreview" class="photo-preview">
          <span>📷</span>
          <strong>Choisir une photo</strong>
          <small>Appareil photo ou photothèque</small>
        </div>
      </label>
      <input id="expensePhoto" type="file" accept="image/*" capture="environment" hidden onchange="handleExpensePhoto(event)">

      <div class="date-time-grid">
        <div>
          <label class="field-label">Date</label>
          <input id="expenseDate" class="form-input" type="date" value="${date}">
        </div>
        <div>
          <label class="field-label">Heure</label>
          <input id="expenseTime" class="form-input" type="time" value="${time}">
        </div>
      </div>

      <label class="field-label">Catégorie</label>
      <select id="expenseCategory" class="form-input">
        <option>Shopping</option>
        <option>Restaurant</option>
        <option>Transport</option>
        <option>Courses</option>
        <option>Abonnement</option>
        <option>Voyage</option>
        <option>Autre</option>
      </select>

      <button class="primary-btn" onclick="saveExpense()">Ajouter la dépense</button>
    </div>
  `;
}

function handleExpensePhoto(event){
  const file = event.target.files?.[0];
  if(!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    pendingPhoto = e.target.result;
    const preview = document.getElementById("photoPreview");
    if(preview){
      preview.innerHTML = `<img src="${pendingPhoto}" alt="Aperçu"><div class="photo-overlay">Changer la photo</div>`;
    }
  };
  reader.readAsDataURL(file);
}

function saveExpense(){
  const name = document.getElementById("expenseName")?.value.trim();
  const rawAmount = document.getElementById("expenseAmount")?.value.trim().replace(",",".");
  const date = document.getElementById("expenseDate")?.value;
  const time = document.getElementById("expenseTime")?.value;
  const category = document.getElementById("expenseCategory")?.value || "Autre";
  const amount = Number(rawAmount);

  if(!name){ toast("Ajoute un nom"); return; }
  if(!rawAmount || !Number.isFinite(amount) || amount <= 0){ toast("Montant invalide"); return; }
  if(!date || !time){ toast("Ajoute la date et l’heure"); return; }

  const d = new Date(`${date}T${time}`);
  const dateText = d.toLocaleDateString("fr-FR",{day:"2-digit",month:"short",year:"numeric"});
  const timeText = d.toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"});

  transactions.unshift({
    icon:"€",
    name,
    meta:`${category} · ${dateText}, ${timeText}`,
    amount:-Math.abs(amount),
    dateISO:d.toISOString(),
    photo:pendingPhoto || null
  });

  saveTransactions();
  pendingPhoto = null;
  go("home");
  toast("Dépense ajoutée");
}

function openExpense(index){
  const t = transactions[index];
  if(!t) return;
  document.getElementById("content").innerHTML = `
    <button class="back-btn" onclick="go('home')">‹ Retour</button>
    <div class="page-title">${escapeHTML(t.name)}</div>
    <div class="expense-detail panel">
      ${t.photo ? `<img class="expense-detail-photo" src="${t.photo}" alt="">` : `<div class="expense-detail-placeholder">${t.icon || "€"}</div>`}
      <div class="expense-detail-amount ${t.amount>=0?'positive':''}">${formatAmount(Number(t.amount))}</div>
      <div class="tx-sub">${escapeHTML(t.meta || "")}</div>
      <button class="danger-btn" onclick="deleteExpense(${index})">Supprimer</button>
    </div>`;
}

function deleteExpense(index){
  transactions.splice(index,1);
  saveTransactions();
  go("home");
  toast("Transaction supprimée");
}

function showAllTransactions(){
  document.getElementById("content").innerHTML = `
    <button class="back-btn" onclick="go('home')">‹ Retour</button>
    <div class="page-title">Toutes les transactions</div>
    ${txHTML(transactions)}
  `;
}

function payments(){
  const people=["Nour","Rayan","Julien","Guillaume"];
  return `
    <div class="page-title">Envoyer de l’argent</div>
    <div class="section-title"><h2>Destinataires</h2></div>
    <div class="horizontal">
      ${people.map(p=>`<button class="recipient ${p===selectedRecipient?'selected':''}" onclick="selectRecipient('${p}')">
        <div class="recipient-avatar">${p[0]}</div><small>${p}</small>
      </button>`).join("")}
    </div>
    <div class="amount-box">
      <input class="amount-input" id="amount" inputmode="decimal" placeholder="0,00" />
      <div class="currency">EUR</div>
    </div>
    <button class="primary-btn" onclick="fakeTransfer()">Continuer</button>
  `;
}

function cards(){
  return `
    <div class="page-title">Mes cartes</div>
    <div class="card ${frozen?'frozen':''}">
      <div class="card-top"><span class="card-brand">NOVA</span><span>)))</span></div>
      <div class="card-number">•••• &nbsp;•••• &nbsp;•••• &nbsp;4821</div>
      <div class="card-bottom"><span>AHMAD</span><span>12/30</span></div>
    </div>
    <div class="controls">
      <button class="control" onclick="toggleFrozen()">${frozen?'🔓 Débloquer':'❄ Geler'}</button>
      <button class="control" onclick="toast('PIN fictif : ••••')"># PIN</button>
      <button class="control" onclick="toast('Réglages carte')">☰ Réglages</button>
    </div>
    <div class="panel">
      ${setting("Paiements en ligne",true)}
      ${setting("Sans contact",true)}
      ${setting("Retraits DAB",true)}
    </div>
  `;
}

function setting(name,on){
  return `<div class="setting-row"><span>${name}</span><button class="switch ${on?'on':''}" onclick="this.classList.toggle('on')"></button></div>`;
}

function analytics(){
  const expenses = transactions.filter(t => Number(t.amount) < 0);
  const total = expenses.reduce((s,t)=>s+Math.abs(Number(t.amount)),0);
  const cats = {};
  expenses.forEach(t=>{
    const c = (t.meta || "Autre").split(" · ")[0];
    cats[c]=(cats[c]||0)+Math.abs(Number(t.amount));
  });
  const entries = Object.entries(cats).sort((a,b)=>b[1]-a[1]).slice(0,6);
  const max = Math.max(...entries.map(e=>e[1]),1);

  return `
    <div class="page-title">Analyse</div>
    <div class="panel" style="padding:18px">
      <div class="hello">Dépenses enregistrées</div>
      <div class="big-number">${total.toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2})} €</div>
      <div class="chart">
        ${entries.length ? entries.map(c=>`<div class="bar-wrap"><div class="bar" style="height:${Math.round(c[1]/max*150)+20}px"></div><div class="bar-label">${escapeHTML(c[0])}</div></div>`).join("") : `<div class="tx-sub">Aucune dépense</div>`}
      </div>
    </div>
    <div style="height:18px"></div>
    <div class="panel">
      ${entries.map(c=>`<div class="setting-row"><span>${escapeHTML(c[0])}</span><strong>${c[1].toLocaleString('fr-FR',{minimumFractionDigits:2})} €</strong></div>`).join("")}
    </div>
  `;
}

function profile(){
  return `
    <div class="page-title">Profil</div>
    <div class="panel">
      <div class="profile-head">
        <div class="profile-avatar">A</div>
        <div><div class="tx-title" style="font-size:18px">Ahmad</div><div class="tx-sub">Compte personnel</div></div>
      </div>
    </div>
    <div style="height:18px"></div>
    <div class="panel">
      ${menu("Informations personnelles")}
      ${menu("Documents")}
      ${menu("Notifications")}
      ${menu("Face ID et code")}
      ${menu("Appareils connectés")}
      ${menu("Confidentialité")}
    </div>
  `;
}

function menu(name){ return `<div class="menu-item" onclick="toast('${name}')"><span>${name}</span><span>›</span></div>`; }

const views={home,payments,cards,analytics,profile,addExpense};

function go(tab){
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));
  document.getElementById("content").innerHTML=views[tab]();
  window.scrollTo({top:0,behavior:"instant"});
}

function toast(msg){
  const el=document.getElementById("toast");
  el.textContent=msg; el.classList.add("show");
  clearTimeout(window.__toast);
  window.__toast=setTimeout(()=>el.classList.remove("show"),1700);
}
function selectRecipient(p){ selectedRecipient=p; go("payments"); }
function toggleFrozen(){ frozen=!frozen; go("cards"); toast(frozen?"Carte gelée":"Carte débloquée"); }
function toggleBalance(){ balanceHidden=!balanceHidden; go("home"); }
function fakeTransfer(){
  const v=document.getElementById("amount")?.value.trim();
  if(!v){ toast("Entre un montant"); return; }
  toast(`Simulation : ${v} € vers ${selectedRecipient}`);
}

document.querySelectorAll(".tab").forEach(b=>b.addEventListener("click",()=>go(b.dataset.tab)));

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("./sw.js"));
}

go("home");
