/* =============================================
   BloodBank Management System — script.js
   Connects to api.php for all data operations
   ============================================= */
 
let DB = { stock: [], donors: [], requests: [], alerts: [] };
 
const activity = [
  {text:'<strong>System</strong> started — loading live data',time:'just now',color:'#1fcf72'},
  {text:'<strong>Blood stock</strong> loaded from database',time:'just now',color:'#5b8ef5'},
  {text:'<strong>Donors</strong> list refreshed',time:'just now',color:'#f5a623'},
  {text:'<strong>Requests</strong> synced from database',time:'just now',color:'#1fcf72'},
  {text:'<strong>Alerts</strong> checked from database',time:'just now',color:'#ff4560'}
];
 
/* ── HELPER FUNCTIONS ── */
function stockColor(u){return u<=2?'fr':u<=5?'fa':'fg'}
function stockChip(u){return u<=2?['ch-r','Critical']:u<=5?['ch-a','Low']:['ch-g','Good']}
function statusChip(s){return s==='Approved'?'ch-g':s==='Pending'?'ch-a':'ch-r'}
function isEligible(d){return(Date.now()-new Date(d))/86400000>=90}
function pct(u){return Math.min(100,(u/25)*100)}
function totalUnits(){return DB.stock.reduce((s,x)=>s+parseInt(x.units),0)}
function btColor(u){return u<=2?'red':u<=5?'amber':'green'}
function today(){return new Date().toISOString().split('T')[0]}
 
/* ── LOAD DATA FROM DATABASE ── */
async function loadDB(){
  try {
    const res = await fetch('api.php?action=getData');
    const data = await res.json();
    if(data.error){ showToast('DB Error: '+data.error,'err'); return; }
    DB.stock    = data.stock    || [];
    DB.donors   = data.donors   || [];
    DB.requests = data.requests || [];
    DB.alerts   = data.alerts   || [];
    render();
  } catch(e){
    document.getElementById('mc').innerHTML =
      `<div class="empty"><i class="ti ti-wifi-off"></i>Cannot connect to api.php.<br>Make sure XAMPP is running and api.php is in the bloodbank folder.</div>`;
  }
}
 
/* ── NAVIGATION ── */
let page = 'dashboard';
function go(p){
  page = p;
  document.querySelectorAll('.nav-item').forEach(n=>n.classList.remove('active'));
  const items = document.querySelectorAll('.nav-item');
  const labels = {dashboard:0,stock:1,donors:2,requests:3,alerts:5};
  if(items[labels[p]]) items[labels[p]].classList.add('active');
  render();
}
 
/* ── RENDER ROUTER ── */
function render(){
  const mc = document.getElementById('mc');
  document.getElementById('alert-badge').textContent = DB.alerts.length;
  if(page==='dashboard') mc.innerHTML = renderDash();
  else if(page==='stock') mc.innerHTML = renderStock();
  else if(page==='donors') mc.innerHTML = renderDonors();
  else if(page==='requests') mc.innerHTML = renderRequests();
  else if(page==='alerts') mc.innerHTML = renderAlerts();
}
 
/* ── DASHBOARD ── */
function renderDash(){
  const total   = totalUnits();
  const eligible= DB.donors.filter(d=>isEligible(d.donated)).length;
  const pending = DB.requests.filter(r=>r.status==='Pending').length;
  const approved= DB.requests.filter(r=>r.status==='Approved').length;
 
  const bgCards = DB.stock.map(s=>{
    const p   = pct(s.units).toFixed(0);
    const col = btColor(s.units);
    const fc  = stockColor(s.units);
    return `<div class="bc">
      <div class="bt ${col}">${s.bg}</div>
      <div class="bu">${s.units} units</div>
      <div class="bar"><div class="fill ${fc}" style="width:${p}%"></div></div>
    </div>`;
  }).join('');
 
  const recentReqs = DB.requests.slice(-3).reverse().map(r=>`
    <tr>
      <td><span style="font-weight:600;color:#ccc">${r.patient}</span></td>
      <td><span style="font-family:'Syne',sans-serif;font-weight:800;font-size:13px">${r.bg}</span></td>
      <td>${r.units}u</td>
      <td><span class="chip ${statusChip(r.status)}">${r.status}</span></td>
    </tr>`).join('');
 
  const recentDonors = DB.donors.slice(-4).reverse().map(d=>`
    <tr>
      <td><span style="font-weight:600;color:#ccc">${d.name}</span></td>
      <td><span style="font-family:'Syne',sans-serif;font-weight:800;font-size:13px">${d.bg}</span></td>
      <td><span class="chip ${isEligible(d.donated)?'ch-g':'ch-a'}">${isEligible(d.donated)?'Eligible':'Waiting'}</span></td>
    </tr>`).join('');
 
  const actFeed = activity.map(a=>`
    <div class="activity-item">
      <div class="act-dot" style="background:${a.color}"></div>
      <div class="act-text">${a.text}</div>
      <div class="act-time">${a.time}</div>
    </div>`).join('');
 
  return `
  <div class="ph">
    <div class="ph-row">
      <div>
        <div class="page-title">Dashboard</div>
        <div class="page-sub">Live overview of blood bank operations — ${new Date().toDateString()}</div>
      </div>
      <button class="btn btn-primary" onclick="openModal('addStock')">
        <i class="ti ti-plus"></i> Add Units
      </button>
    </div>
  </div>
 
  <div class="stat-grid">
    <div class="sc red">
      <div class="sl"><i class="ti ti-droplet"></i> Total Blood Units</div>
      <div class="sv">${total}</div>
      <div class="ss g"><i class="ti ti-circle-check" style="font-size:11px"></i> In Stock</div>
    </div>
    <div class="sc blue">
      <div class="sl"><i class="ti ti-users"></i> Registered Donors</div>
      <div class="sv">${DB.donors.length}</div>
      <div class="ss b"><i class="ti ti-heart-check" style="font-size:11px"></i> ${eligible} eligible now</div>
    </div>
    <div class="sc amber">
      <div class="sl"><i class="ti ti-clipboard-list"></i> Blood Requests</div>
      <div class="sv">${DB.requests.length}</div>
      <div class="ss a"><i class="ti ti-clock" style="font-size:11px"></i> ${pending} pending</div>
    </div>
    <div class="sc green">
      <div class="sl"><i class="ti ti-circle-check"></i> Approved</div>
      <div class="sv">${approved}</div>
      <div class="ss g"><i class="ti ti-trending-up" style="font-size:11px"></i> Requests fulfilled</div>
    </div>
  </div>
 
  <div class="dash-row">
    <div class="card">
      <div class="sec-title">
        <i class="ti ti-droplet"></i> Blood Stock Overview
        <span class="st-link" onclick="go('stock')">View all →</span>
      </div>
      <div class="bg-grid">${bgCards}</div>
    </div>
    <div class="card">
      <div class="sec-title"><i class="ti ti-activity"></i> Recent Activity</div>
      ${actFeed}
    </div>
  </div>
 
  <div class="dash-row2">
    <div class="card">
      <div class="sec-title">
        <i class="ti ti-clipboard-list"></i> Recent Requests
        <span class="st-link" onclick="go('requests')">View all →</span>
      </div>
      <table>
        <thead><tr><th>Patient</th><th>Blood</th><th>Units</th><th>Status</th></tr></thead>
        <tbody>${recentReqs || '<tr><td colspan="4" class="empty">No requests yet</td></tr>'}</tbody>
      </table>
    </div>
    <div class="card">
      <div class="sec-title">
        <i class="ti ti-heart"></i> Recent Donors
        <span class="st-link" onclick="go('donors')">View all →</span>
      </div>
      <table>
        <thead><tr><th>Name</th><th>Blood</th><th>Status</th></tr></thead>
        <tbody>${recentDonors || '<tr><td colspan="3" class="empty">No donors yet</td></tr>'}</tbody>
      </table>
    </div>
  </div>
 
  <div class="card">
    <div class="sec-title">
      <i class="ti ti-bell"></i> Active Alerts
      <span class="st-link" onclick="go('alerts')">View all →</span>
    </div>
    ${DB.alerts.length===0
      ? `<div class="empty"><i class="ti ti-check"></i>No active alerts</div>`
      : DB.alerts.map(a=>`
        <div class="alert-item">
          <div class="ai-icon"><i class="ti ti-alert-triangle"></i></div>
          <div>
            <div class="alert-msg">${a.msg}</div>
            <div class="alert-meta">Alert ID: ${a.id}</div>
          </div>
          <button class="alert-dismiss" onclick="dismissAlert(${a.id})" title="Dismiss"><i class="ti ti-x"></i></button>
        </div>`).join('')
    }
  </div>`;
}
 
/* ── BLOOD STOCK PAGE ── */
function renderStock(){
  return `
  <div class="ph">
    <div class="ph-row">
      <div><div class="page-title">Blood Stock</div><div class="page-sub">Current inventory across all blood groups</div></div>
      <button class="btn btn-primary" onclick="openModal('addStock')"><i class="ti ti-plus"></i> Add Units</button>
    </div>
  </div>
  <div class="bg-grid" style="margin-bottom:18px">
    ${DB.stock.map(s=>{
      const p = pct(s.units).toFixed(0);
      const [cc,cl] = stockChip(s.units);
      return `<div class="bc">
        <div class="bt ${btColor(s.units)}">${s.bg}</div>
        <div class="bu">${s.units} units</div>
        <div class="bar"><div class="fill ${stockColor(s.units)}" style="width:${p}%"></div></div>
        <div style="margin-top:8px"><span class="chip ${cc}">${cl}</span></div>
      </div>`;
    }).join('')}
  </div>
  <div class="card">
    <div class="sec-title"><i class="ti ti-table"></i> Detailed Inventory</div>
    <table>
      <thead><tr><th>Blood Group</th><th>Units Available</th><th>Capacity %</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>
        ${DB.stock.map(s=>{
          const [cc,cl] = stockChip(s.units);
          const p = pct(s.units).toFixed(0);
          return `<tr>
            <td><span style="font-family:'Syne',sans-serif;font-weight:800;font-size:15px;color:#eee">${s.bg}</span></td>
            <td style="color:#eee;font-weight:600">${s.units}</td>
            <td>
              <div style="display:flex;align-items:center;gap:8px">
                <div class="bar" style="width:80px;height:5px"><div class="fill ${stockColor(s.units)}" style="width:${p}%"></div></div>
                <span style="font-size:11px;color:#555">${p}%</span>
              </div>
            </td>
            <td><span class="chip ${cc}">${cl}</span></td>
            <td>
              <button class="tbl-btn" onclick="openModal('addStock','${s.bg}')"><i class="ti ti-plus" style="font-size:12px"></i> Add</button>
            </td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  </div>`;
}
 
/* ── DONORS PAGE ── */
function renderDonors(filter=''){
  const list = filter
    ? DB.donors.filter(d=>d.name.toLowerCase().includes(filter.toLowerCase())||d.bg.toLowerCase().includes(filter.toLowerCase()))
    : DB.donors;
  return `
  <div class="ph">
    <div class="ph-row">
      <div><div class="page-title">Donors</div><div class="page-sub">${DB.donors.length} registered donors</div></div>
      <button class="btn btn-primary" onclick="openModal('addDonor')"><i class="ti ti-plus"></i> Add Donor</button>
    </div>
  </div>
  <div class="card">
    <div class="search-wrap">
      <i class="ti ti-search"></i>
      <input class="search-input" placeholder="Search by name or blood group…" oninput="renderDonorsFilter(this.value)">
    </div>
    <table>
      <thead><tr><th>#</th><th>Name</th><th>Age</th><th>Blood</th><th>Phone</th><th>Last Donated</th><th>Eligible</th></tr></thead>
      <tbody>
        ${list.length===0
          ? `<tr><td colspan="7" class="empty">No donors found</td></tr>`
          : list.map(d=>`<tr>
              <td style="color:#333">${d.id}</td>
              <td style="color:#eee;font-weight:600">${d.name}</td>
              <td>${d.age}</td>
              <td><span style="font-family:'Syne',sans-serif;font-weight:800;font-size:13px;color:#ff4560">${d.bg}</span></td>
              <td>${d.phone}</td>
              <td>${d.donated}</td>
              <td><span class="chip ${isEligible(d.donated)?'ch-g':'ch-a'}">${isEligible(d.donated)?'Yes':'No'}</span></td>
            </tr>`).join('')
        }
      </tbody>
    </table>
  </div>`;
}
 
function renderDonorsFilter(v){
  document.getElementById('mc').innerHTML = renderDonors(v);
}
 
/* ── REQUESTS PAGE ── */
function renderRequests(){
  return `
  <div class="ph">
    <div class="ph-row">
      <div><div class="page-title">Blood Requests</div><div class="page-sub">Manage and process incoming requests</div></div>
      <button class="btn btn-primary" onclick="openModal('addRequest')"><i class="ti ti-plus"></i> New Request</button>
    </div>
  </div>
  <div class="card">
    <table>
      <thead><tr><th>#</th><th>Patient</th><th>Blood Group</th><th>Units</th><th>Status</th><th>Action</th></tr></thead>
      <tbody>
        ${DB.requests.length===0
          ? `<tr><td colspan="6" class="empty">No requests yet</td></tr>`
          : DB.requests.map(r=>`<tr>
              <td style="color:#333">${r.id}</td>
              <td style="color:#eee;font-weight:600">${r.patient}</td>
              <td><span style="font-family:'Syne',sans-serif;font-weight:800;font-size:13px;color:#ff4560">${r.bg}</span></td>
              <td>${r.units}</td>
              <td><span class="chip ${statusChip(r.status)}">${r.status}</span></td>
              <td>
                ${r.status==='Pending'
                  ? `<button class="tbl-btn btn-ok" onclick="approveReq(${r.id})"><i class="ti ti-check" style="font-size:12px"></i> Approve</button>
                     <button class="tbl-btn btn-no" style="margin-left:4px" onclick="rejectReq(${r.id})"><i class="ti ti-x" style="font-size:12px"></i></button>`
                  : `<span style="color:#333;font-size:11px">—</span>`}
              </td>
            </tr>`).join('')
        }
      </tbody>
    </table>
  </div>`;
}
 
/* ── ALERTS PAGE ── */
function renderAlerts(){
  return `
  <div class="ph">
    <div class="page-title">Alerts</div>
    <div class="page-sub">System notifications and low stock warnings</div>
  </div>
  <div class="card">
    <div class="sec-title"><i class="ti ti-bell"></i> Active Alerts <span class="nav-badge" style="margin-left:6px">${DB.alerts.length}</span></div>
    ${DB.alerts.length===0
      ? `<div class="empty"><i class="ti ti-check"></i>All clear — no active alerts</div>`
      : DB.alerts.map(a=>`
          <div class="alert-item">
            <div class="ai-icon"><i class="ti ti-alert-triangle"></i></div>
            <div style="flex:1">
              <div class="alert-msg">${a.msg}</div>
              <div class="alert-meta">Alert #${a.id}</div>
            </div>
            <button class="alert-dismiss tbl-btn" onclick="dismissAlert(${a.id})"><i class="ti ti-x" style="font-size:12px"></i> Dismiss</button>
          </div>`).join('')
    }
  </div>`;
}
 
/* ── MODAL ── */
function openModal(type, prefill){
  const config = {
    addStock:{
      icon:'ti-droplet', title:'Add Blood Units',
      body:`
        <div class="fg-group">
          <label class="fl">Blood Group</label>
          <select class="fi" id="m-bg">
            ${DB.stock.map(s=>`<option ${prefill===s.bg?'selected':''}>${s.bg}</option>`).join('')}
          </select>
        </div>
        <div class="fg-group">
          <label class="fl">Units to Add</label>
          <input class="fi" type="number" id="m-units" placeholder="Enter units" min="1" value="5">
        </div>`,
      action:'addStockSubmit'
    },
    addDonor:{
      icon:'ti-heart', title:'Register Donor',
      body:`
        <div class="form-row">
          <div class="fg-group"><label class="fl">Full Name</label><input class="fi" id="m-name" placeholder="Donor name"></div>
          <div class="fg-group"><label class="fl">Age</label><input class="fi" type="number" id="m-age" placeholder="Age" min="18" max="65"></div>
        </div>
        <div class="form-row">
          <div class="fg-group">
            <label class="fl">Blood Group</label>
            <select class="fi" id="m-bg">
              ${DB.stock.map(s=>`<option>${s.bg}</option>`).join('')}
            </select>
          </div>
          <div class="fg-group"><label class="fl">Phone</label><input class="fi" id="m-phone" placeholder="10-digit number"></div>
        </div>
        <div class="fg-group"><label class="fl">Last Donation Date</label><input class="fi" type="date" id="m-date" value="${today()}"></div>`,
      action:'addDonorSubmit'
    },
    addRequest:{
      icon:'ti-clipboard-list', title:'New Blood Request',
      body:`
        <div class="fg-group"><label class="fl">Patient Name</label><input class="fi" id="m-patient" placeholder="Patient full name"></div>
        <div class="form-row">
          <div class="fg-group">
            <label class="fl">Blood Group</label>
            <select class="fi" id="m-bg">
              ${DB.stock.map(s=>`<option>${s.bg}</option>`).join('')}
            </select>
          </div>
          <div class="fg-group"><label class="fl">Units Required</label><input class="fi" type="number" id="m-units" placeholder="Units" min="1" value="1"></div>
        </div>`,
      action:'addRequestSubmit'
    }
  };
  const c = config[type];
  if(!c) return;
  const overlay = document.createElement('div');
  overlay.className = 'modal-bg';
  overlay.id = 'modal-overlay';
  overlay.innerHTML = `
    <div class="modal">
      <div class="modal-hd">
        <div class="modal-icon"><i class="ti ${c.icon}"></i></div>
        <div class="modal-title">${c.title}</div>
        <button class="mx" onclick="closeModal()">✕</button>
      </div>
      ${c.body}
      <div class="modal-actions">
        <button class="btn btn-ghost" onclick="closeModal()">Cancel</button>
        <button class="btn btn-primary" onclick="${c.action}()"><i class="ti ti-check"></i> Confirm</button>
      </div>
    </div>`;
  overlay.addEventListener('click', e=>{if(e.target===overlay) closeModal()});
  document.body.appendChild(overlay);
}
 
function closeModal(){
  const m = document.getElementById('modal-overlay');
  if(m) m.remove();
}
 
/* ── ACTIONS (send to api.php then reload) ── */
 
async function addStockSubmit(){
  const bg = document.getElementById('m-bg').value;
  const u  = parseInt(document.getElementById('m-units').value)||0;
  if(u<1){ showToast('Enter valid units','err'); return; }
  const fd = new FormData();
  fd.append('bg', bg);
  fd.append('units', u);
  await fetch('api.php?action=addStock', {method:'POST', body:fd});
  closeModal();
  showToast(`+${u} units of ${bg} added`, 'ok');
  loadDB();
}
 
async function addDonorSubmit(){
  const name  = document.getElementById('m-name').value.trim();
  const age   = document.getElementById('m-age').value;
  const bg    = document.getElementById('m-bg').value;
  const phone = document.getElementById('m-phone').value.trim();
  const date  = document.getElementById('m-date').value;
  if(!name||!age||!phone||!date){ showToast('Fill all fields','err'); return; }
  const fd = new FormData();
  fd.append('name', name);
  fd.append('age', age);
  fd.append('bg', bg);
  fd.append('phone', phone);
  fd.append('date', date);
  await fetch('api.php?action=addDonor', {method:'POST', body:fd});
  closeModal();
  showToast(`${name} registered as donor`, 'ok');
  loadDB();
}
 
async function addRequestSubmit(){
  const patient = document.getElementById('m-patient').value.trim();
  const bg      = document.getElementById('m-bg').value;
  const units   = parseInt(document.getElementById('m-units').value)||0;
  if(!patient||units<1){ showToast('Fill all fields','err'); return; }
  const stock = DB.stock.find(s=>s.bg===bg);
  if(!stock||stock.units<units){ showToast(`Insufficient ${bg} stock`,'err'); return; }
  const fd = new FormData();
  fd.append('patient', patient);
  fd.append('bg', bg);
  fd.append('units', units);
  await fetch('api.php?action=addRequest', {method:'POST', body:fd});
  closeModal();
  showToast(`Request created for ${patient}`, 'ok');
  loadDB();
}
 
async function approveReq(id){
  const fd = new FormData();
  fd.append('id', id);
  const res  = await fetch('api.php?action=approveReq', {method:'POST', body:fd});
  const data = await res.json();
  showToast(data.result || `Request #${id} approved`, data.ok?'ok':'err');
  loadDB();
}
 
async function rejectReq(id){
  const fd = new FormData();
  fd.append('id', id);
  await fetch('api.php?action=rejectReq', {method:'POST', body:fd});
  showToast(`Request #${id} rejected`, 'warn');
  loadDB();
}
 
async function dismissAlert(id){
  const fd = new FormData();
  fd.append('id', id);
  await fetch('api.php?action=dismissAlert', {method:'POST', body:fd});
  showToast('Alert dismissed', 'ok');
  loadDB();
}
 
/* ── TOAST ── */
function showToast(msg, type='ok'){
  const t = document.createElement('div');
  t.className = `toast toast-${type}`;
  t.innerHTML = `<i class="ti ti-${type==='ok'?'check':type==='err'?'x':'alert-triangle'}" style="margin-right:6px;font-size:14px"></i>${msg}`;
  document.body.appendChild(t);
  setTimeout(()=>t.remove(), 2800);
}
 
/* ── START ── */
loadDB();