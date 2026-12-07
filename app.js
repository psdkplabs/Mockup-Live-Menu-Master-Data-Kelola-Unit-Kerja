(() => {
  // Deep clone seed data so mutations stay clean during session
  const state = {
    role: "superadmin", // 'superadmin' | 'admin_upt'
    submenu: "unit",    // 'unit' | 'dok' | 'area'
    mainTab: "unit",    // 'unit' | 'subunit' | 'draft'
    subUnitTab: "satwas", // 'satwas' | 'wilker'
    draftSubTab: "unit",  // 'unit' | 'satwas' | 'wilker'
    search: "",
    statusFilter: "all", // 'all' | 'active' | 'inactive'
    pageSize: 10,
    page: 1,
    selectedIds: new Set(),
    draftSelectedIds: new Set(["dr-u1", "dr-u2"]),
    pusatHideKelasField: false, // toggleable in Add Pusat modal so FE can preview hide vs disabled

    unitKerja: JSON.parse(JSON.stringify(window.PSDKP_DATA.unitKerja)),
    satwas: JSON.parse(JSON.stringify(window.PSDKP_DATA.satwas)),
    wilker: JSON.parse(JSON.stringify(window.PSDKP_DATA.wilker)),
    drafts: JSON.parse(JSON.stringify(window.PSDKP_DATA.drafts)),
    riwayatJakarta: JSON.parse(JSON.stringify(window.PSDKP_DATA.riwayatJakarta)),
    berkasCatalog: window.PSDKP_DATA.berkasCatalog,
  };

  // ======================== ICONS ========================
  const ICONS = {
    riwayat: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/><path d="M12 7v5l3 2"/></svg>`,
    edit: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
    power: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18.36 6.64a9 9 0 1 1-12.73 0"/><line x1="12" y1="2" x2="12" y2="12"/></svg>`,
    publish: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>`,
    trash: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`,
    search: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>`,
    pin: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
    filter: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></svg>`,
    cols: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="12" y1="3" x2="12" y2="21"/></svg>`
  };

  // ======================== HELPERS ========================
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, s => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[s]));
  }

  function nowLabel() {
    const d = new Date();
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    return `07 Des 2026, ${hh}:${mm}`;
  }

  function totalDraftCount() {
    return state.drafts.unit.length + state.drafts.satwas.length + state.drafts.wilker.length;
  }

  function showToast(message, type = "info", duration = 4200) {
    const container = $("#toast-container");
    const el = document.createElement("div");
    el.className = `toast ${type}`;
    el.innerHTML = `<strong style="font-size:15px;">${type === "error" ? "!" : type === "success" ? "✓" : "!"}</strong><span>${esc(message)}</span>`;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = "0";
      el.style.transition = "opacity 0.25s";
      setTimeout(() => el.remove(), 260);
    }, duration);
  }

  function openModal(html, layer = 1) {
    const el = $(layer === 1 ? "#modal-layer-1" : "#modal-layer-2");
    el.innerHTML = html;
    el.classList.add("open");
    el.onclick = (e) => {
      if (e.target === el) closeModal(layer);
    };
  }

  function closeModal(layer = 1) {
    const el = $(layer === 1 ? "#modal-layer-1" : "#modal-layer-2");
    el.classList.remove("open");
    el.innerHTML = "";
  }

  function closeAllModals() {
    closeModal(2);
    closeModal(1);
  }

  function currentDataset() {
    if (state.mainTab === "unit") return state.unitKerja;
    if (state.mainTab === "subunit") return state.subUnitTab === "satwas" ? state.satwas : state.wilker;
    return state.drafts[state.draftSubTab];
  }

  function getSelectedRows() {
    const ds = currentDataset();
    return ds.filter(r => state.selectedIds.has(r.id));
  }

  function hasDifferentKelasSelected() {
    const rows = getSelectedRows();
    if (rows.length < 2) return false;
    const classes = new Set(rows.map(r => r.kelasUnit || "-"));
    return classes.size > 1;
  }

  // ======================== GLOBAL SHELL EVENTS ========================
  $("#btn-toggle-spec").onclick = () => $("#spec-drawer").classList.toggle("open");
  $("#btn-close-spec").onclick = () => $("#spec-drawer").classList.remove("open");

  $("#profile-trigger").onclick = (e) => {
    e.stopPropagation();
    $("#role-dropdown").classList.toggle("open");
  };

  $$("#role-dropdown .dropdown-item").forEach(btn => {
    btn.onclick = () => {
      const nextRole = btn.dataset.role;
      state.role = nextRole;
      state.selectedIds.clear();
      if (nextRole === "admin_upt" && state.mainTab === "draft") {
        state.mainTab = "unit";
      }
      $("#role-dropdown").classList.remove("open");
      updateProfileHeader();
      render();
      showToast(
        nextRole === "admin_upt"
          ? "Simulasi Role: Admin UPT — Tab Draft, tombol Aksi, dan Checkbox disembunyikan."
          : "Simulasi Role: Superadmin — Akses penuh termasuk Tab Draft & tombol Aksi.",
        "info",
        3000
      );
    };
  });

  $$(".nav-subitem").forEach(btn => {
    btn.onclick = () => {
      $$(".nav-subitem").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      state.submenu = btn.dataset.submenu;
      state.page = 1;
      state.selectedIds.clear();
      render();
    };
  });

  $$(".nav-item[data-dummy]").forEach(btn => {
    btn.onclick = () => showToast(`Menu "${btn.textContent.trim()}" berada di luar lingkup perubahan Kelola Unit Kerja.`, "info", 2400);
  });

  document.addEventListener("click", () => {
    $$(".dropdown-menu.open, .filter-popover.open").forEach(m => m.classList.remove("open"));
  });

  function updateProfileHeader() {
    const isAdmin = state.role === "admin_upt";
    $("#profile-name").textContent = isAdmin ? "admin.upt.bitung" : "pengelola.internal";
    $("#profile-role").textContent = isAdmin ? "Admin UPT" : "Superuser";
  }

  // ======================== MAIN RENDER ========================
  function render() {
    const main = $("#app-main");
    if (state.submenu === "dok") {
      main.innerHTML = renderDokUnitKerja();
      return;
    }
    if (state.submenu === "area") {
      main.innerHTML = renderAreaPengawasan();
      return;
    }

    const isSuper = state.role === "superadmin";
    const draftTotal = totalDraftCount();

    main.innerHTML = `
      <div class="breadcrumb">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        <span>Dashboard</span><span>&rsaquo;</span>
        <span>Master Data</span><span>&rsaquo;</span>
        <span class="current">Unit Kerja</span>
      </div>

      <div class="main-tabs">
        <button class="tab-btn ${state.mainTab === "unit" ? "active" : ""}" data-main-tab="unit">Unit Kerja</button>
        <button class="tab-btn ${state.mainTab === "subunit" ? "active" : ""}" data-main-tab="subunit">Sub Unit</button>
        ${isSuper ? `
          <button class="tab-btn ${state.mainTab === "draft" ? "active" : ""}" data-main-tab="draft">
            Draft <span class="tab-count">${draftTotal}</span>
          </button>
        ` : ""}
      </div>

      ${state.mainTab === "subunit" ? `
        <div class="sub-tabs">
          <button class="subtab-btn ${state.subUnitTab === "satwas" ? "active" : ""}" data-subunit-tab="satwas">Satwas</button>
          <button class="subtab-btn ${state.subUnitTab === "wilker" ? "active" : ""}" data-subunit-tab="wilker">Wilker</button>
        </div>
      ` : ""}

      ${state.mainTab === "draft" ? `
        <div class="sub-tabs">
          <button class="subtab-btn ${state.draftSubTab === "unit" ? "active" : ""}" data-draft-tab="unit">Unit Kerja (${state.drafts.unit.length})</button>
          <button class="subtab-btn ${state.draftSubTab === "satwas" ? "active" : ""}" data-draft-tab="satwas">Satwas (${state.drafts.satwas.length})</button>
          <button class="subtab-btn ${state.draftSubTab === "wilker" ? "active" : ""}" data-draft-tab="wilker">Wilker (${state.drafts.wilker.length})</button>
        </div>
      ` : ""}

      ${renderActionStrip()}
      ${renderTableCard()}
    `;

    bindMainEvents();
  }

  function renderActionStrip() {
    const isSuper = state.role === "superadmin";
    if (!isSuper) {
      return `
        <div class="action-strip">
          <div class="info-banner neutral">
            Akses <strong>Admin UPT</strong> &mdash; Tab Draft, Checkbox, tombol Aksi, dan tombol On/Off disembunyikan. Hanya dapat melihat <strong>Riwayat</strong> &amp; mengedit <strong>Informasi Umum</strong>.
          </div>
        </div>
      `;
    }

    if (state.mainTab === "draft") {
      const selCount = state.drafts[state.draftSubTab].filter(d => state.draftSelectedIds.has(d.id)).length;
      return `
        <div class="action-strip">
          <div class="info-banner">
            Data Draft hasil aksi sebelum di-publish ke seluruh menu/modul. Klik Edit untuk revisi atau klik <strong>Publish</strong>.
          </div>
          <button class="btn-primary" id="btn-publish-draft" ${state.drafts[state.draftSubTab].length === 0 ? "disabled" : ""}>
            Publish${selCount > 0 ? ` (${selCount})` : ""}
          </button>
        </div>
      `;
    }

    const selRows = getSelectedRows();
    const diffClass = hasDifferentKelasSelected();
    let leftStatus = `<div></div>`;
    if (selRows.length > 0) {
      leftStatus = `
        <div class="selection-pill ${diffClass ? "error" : ""}">
          <span>${selRows.length} data terceklis${diffClass ? " • Beda Kelas Unit (Akan muncul validasi error saat klik Perubahan)" : " • Kelas Unit sama (Hanya aksi Perubahan yang aktif)"}</span>
          <button class="selection-clear" id="btn-clear-sel">Reset Ceklis</button>
        </div>
      `;
    }

    return `
      <div class="action-strip">
        ${leftStatus}
        <div class="dropdown-anchor">
          <button class="btn-primary" id="btn-aksi-trigger">Aksi</button>
          <div class="dropdown-menu" id="aksi-dropdown">
            ${renderAksiDropdownItems()}
          </div>
        </div>
      </div>
    `;
  }

  function renderAksiDropdownItems() {
    const hasChecked = state.selectedIds.size > 0;
    const disAttr = hasChecked ? `class="dropdown-item disabled" disabled title="Nonaktif saat data diceklis — ceklis hanya untuk aksi Perubahan"` : `class="dropdown-item"`;
    const noteHtml = hasChecked ? `<span class="dropdown-note">Nonaktif</span>` : "";

    if (state.mainTab === "unit") {
      return `
        <button ${disAttr} data-aksi="add-unit"><span>Penambahan Unit Kerja Baru</span>${noteHtml}</button>
        <button ${disAttr} data-aksi="up-unit"><span>Peningkatan Unit Kerja</span>${noteHtml}</button>
        <button class="dropdown-item" data-aksi="chg-unit"><span>Perubahan Unit Kerja</span></button>
        <button ${disAttr} data-aksi="dn-unit"><span>Penurunan Unit Kerja</span>${noteHtml}</button>
      `;
    }
    if (state.mainTab === "subunit" && state.subUnitTab === "satwas") {
      return `
        <button ${disAttr} data-aksi="add-satwas"><span>Penambahan Satwas Baru</span>${noteHtml}</button>
        <button ${disAttr} data-aksi="up-satwas"><span>Peningkatan Satwas</span>${noteHtml}</button>
        <button class="dropdown-item" data-aksi="chg-satwas"><span>Perubahan Satwas</span></button>
        <button ${disAttr} data-aksi="dn-satwas"><span>Penurunan Satwas</span>${noteHtml}</button>
      `;
    }
    return `
      <button ${disAttr} data-aksi="add-wilker"><span>Penambahan Wilker Baru</span>${noteHtml}</button>
      <button class="dropdown-item" data-aksi="chg-wilker"><span>Perubahan Wilker</span></button>
    `;
  }

  function renderTableCard() {
    const ds = currentDataset();
    const q = state.search.trim().toLowerCase();
    const filtered = ds.filter(r => {
      if (state.mainTab !== "draft") {
        if (state.statusFilter === "active" && !r.aktif) return false;
        if (state.statusFilter === "inactive" && r.aktif) return false;
      }
      if (!q) return true;
      return Object.values(r).some(v => typeof v === "string" && v.toLowerCase().includes(q));
    });

    const total = filtered.length;
    const totalPages = Math.max(1, Math.ceil(total / state.pageSize));
    if (state.page > totalPages) state.page = totalPages;
    const startIdx = (state.page - 1) * state.pageSize;
    const slice = filtered.slice(startIdx, startIdx + state.pageSize);
    const showStart = total === 0 ? 0 : startIdx + 1;
    const showEnd = Math.min(total, startIdx + state.pageSize);

    return `
      <div class="table-section">
        <div class="table-toolbar">
          <div class="table-toolbar-left">
            ${state.statusFilter !== "all" && state.mainTab !== "draft" ? `
              <span class="selection-pill">
                Filter: ${state.statusFilter === "active" ? "Aktif" : "Tidak Aktif"}
                <button class="selection-clear" id="btn-reset-filter">Reset</button>
              </span>
            ` : ""}
          </div>
          <div class="table-toolbar-right">
            <div class="search-box">
              <span class="search-icon">${ICONS.search}</span>
              <input type="text" id="table-search" placeholder="Cari disini..." value="${esc(state.search)}" />
            </div>
            <button class="icon-outline-btn" title="Atur Kolom" onclick="void(0)">${ICONS.cols}</button>
            <button class="icon-outline-btn ${state.statusFilter !== "all" ? "active" : ""}" id="btn-filter-trigger" title="Filter Data">${ICONS.filter}</button>
            ${state.mainTab !== "draft" ? `
              <div class="filter-popover" id="filter-popover">
                <label>Filter Status Data</label>
                <select id="status-filter">
                  <option value="all" ${state.statusFilter === "all" ? "selected" : ""}>Semua Data (${ds.length})</option>
                  <option value="active" ${state.statusFilter === "active" ? "selected" : ""}>Aktif (${ds.filter(x => x.aktif).length})</option>
                  <option value="inactive" ${state.statusFilter === "inactive" ? "selected" : ""}>Tidak Aktif / Arsip (${ds.filter(x => !x.aktif).length})</option>
                </select>
              </div>
            ` : ""}
          </div>
        </div>

        <div class="table-scroll">
          ${renderTableHtml(slice)}
        </div>

        <div class="table-footer">
          <div class="pager-left">
            <span>Baris</span>
            <select id="page-size">
              <option value="10" ${state.pageSize === 10 ? "selected" : ""}>10</option>
              <option value="20" ${state.pageSize === 20 ? "selected" : ""}>20</option>
              <option value="50" ${state.pageSize === 50 ? "selected" : ""}>50</option>
            </select>
            <span>${showStart}&ndash;${showEnd} dari ${total}</span>
          </div>
          <div class="pager-right">
            <button class="page-num" data-page="${state.page - 1}" ${state.page <= 1 ? "disabled" : ""}>&lsaquo;</button>
            ${Array.from({ length: totalPages }, (_, i) => i + 1).map(p => `
              <button class="page-num ${p === state.page ? "active" : ""}" data-page="${p}">${p}</button>
            `).join("")}
            <button class="page-num" data-page="${state.page + 1}" ${state.page >= totalPages ? "disabled" : ""}>&rsaquo;</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderTableHtml(rows) {
    const isSuper = state.role === "superadmin";

    if (state.mainTab === "unit") {
      const activeIds = rows.filter(r => r.aktif).map(r => r.id);
      const allChecked = activeIds.length > 0 && activeIds.every(id => state.selectedIds.has(id));
      return `
        <table class="data-table">
          <thead>
            <tr>
              ${isSuper ? `<th class="col-check"><input type="checkbox" class="cb-input" id="cb-all" ${allChecked ? "checked" : ""} title="Pilih semua unit aktif di halaman ini" /></th>` : ""}
              <th style="min-width:270px;">Nama Unit Kerja</th>
              <th>Nama Akronim</th>
              <th>Kode Satker</th>
              <th>Provinsi</th>
              <th>Kelas Unit</th>
              <th style="width:142px;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length === 0 ? `<tr><td colspan="7" style="text-align:center;padding:32px;color:#94A3B8;">Tidak ada data yang cocok.</td></tr>` : rows.map(r => `
              <tr class="${r.aktif ? "" : "row-inactive"}">
                ${isSuper ? `
                  <td class="col-check">
                    <input type="checkbox" class="cb-input cb-row" data-id="${r.id}" ${state.selectedIds.has(r.id) ? "checked" : ""} ${!r.aktif ? `disabled title="Unit Tidak Aktif tidak dapat diceklis"` : ""} />
                  </td>
                ` : ""}
                <td>
                  <div class="unit-name-cell">
                    <span>${esc(r.nama)}</span>
                    ${r.prevName ? `<button class="rel-subtext" data-open-riwayat="${r.id}">↳ Aktif • Sebelumnya: ${esc(r.prevName)}</button>` : ""}
                    ${r.replacedBy ? `<button class="rel-subtext link" data-open-riwayat="${r.id}">↳ Tidak Aktif &rarr; ${esc(r.replacedBy)} &nearr;</button>` : ""}
                  </div>
                </td>
                <td>${esc(r.akronim)}</td>
                <td>${esc(r.kodeSatker)}</td>
                <td>${esc(r.provinsi)}</td>
                <td>${esc(r.kelasUnit)}</td>
                <td>
                  <div class="row-actions">
                    <button class="act-btn riwayat" data-open-riwayat="${r.id}" title="Lihat Riwayat &amp; Status">${ICONS.riwayat}</button>
                    <button class="act-btn edit" data-open-edit-unit="${r.id}" title="Edit Informasi Umum">${ICONS.edit}</button>
                    ${isSuper ? `
                      <button class="act-btn ${r.aktif ? "off" : "on"}" data-toggle-status="unit:${r.id}" title="${r.aktif ? "Nonaktifkan Unit Kerja (Masuk Draft)" : "Aktifkan Unit Kerja (Masuk Draft)"}">${ICONS.power}</button>
                    ` : ""}
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    if (state.mainTab === "subunit" && state.subUnitTab === "satwas") {
      const activeIds = rows.filter(r => r.aktif).map(r => r.id);
      const allChecked = activeIds.length > 0 && activeIds.every(id => state.selectedIds.has(id));
      return `
        <table class="data-table">
          <thead>
            <tr>
              ${isSuper ? `<th class="col-check"><input type="checkbox" class="cb-input" id="cb-all" ${allChecked ? "checked" : ""} /></th>` : ""}
              <th>Nama Satwas</th>
              <th>Unit Kerja</th>
              <th>Alamat</th>
              <th style="width:142px;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `
              <tr class="${r.aktif ? "" : "row-inactive"}">
                ${isSuper ? `<td class="col-check"><input type="checkbox" class="cb-input cb-row" data-id="${r.id}" ${state.selectedIds.has(r.id) ? "checked" : ""} ${!r.aktif ? "disabled" : ""} /></td>` : ""}
                <td>${esc(r.nama)}</td>
                <td>${esc(r.unitKerja)}</td>
                <td style="white-space:normal;min-width:260px;max-width:360px;">${esc(r.alamat)}</td>
                <td>
                  <div class="row-actions">
                    <button class="act-btn riwayat" data-open-riwayat="upt-01-new" title="Lihat Contoh Riwayat (UPT Jakarta)">${ICONS.riwayat}</button>
                    <button class="act-btn edit" data-open-edit-satwas="${r.id}" title="Edit Informasi Umum Satwas">${ICONS.edit}</button>
                    ${isSuper ? `<button class="act-btn ${r.aktif ? "off" : "on"}" data-toggle-status="satwas:${r.id}" title="${r.aktif ? "Nonaktifkan Satwas (Masuk Draft)" : "Aktifkan Satwas (Masuk Draft)"}">${ICONS.power}</button>` : ""}
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    if (state.mainTab === "subunit" && state.subUnitTab === "wilker") {
      const activeIds = rows.filter(r => r.aktif).map(r => r.id);
      const allChecked = activeIds.length > 0 && activeIds.every(id => state.selectedIds.has(id));
      return `
        <table class="data-table">
          <thead>
            <tr>
              ${isSuper ? `<th class="col-check"><input type="checkbox" class="cb-input" id="cb-all" ${allChecked ? "checked" : ""} /></th>` : ""}
              <th>Unit Kerja</th>
              <th>Nama Satwas</th>
              <th>Nama Wilker</th>
              <th>Alamat</th>
              <th style="width:142px;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => `
              <tr class="${r.aktif ? "" : "row-inactive"}">
                ${isSuper ? `<td class="col-check"><input type="checkbox" class="cb-input cb-row" data-id="${r.id}" ${state.selectedIds.has(r.id) ? "checked" : ""} ${!r.aktif ? "disabled" : ""} /></td>` : ""}
                <td>${esc(r.unitKerja)}</td>
                <td>${esc(r.satwas)}</td>
                <td>${esc(r.nama)}</td>
                <td style="white-space:normal;min-width:240px;max-width:340px;">${esc(r.alamat)}</td>
                <td>
                  <div class="row-actions">
                    <button class="act-btn riwayat" data-open-riwayat="upt-01-new" title="Lihat Contoh Riwayat (UPT Jakarta)">${ICONS.riwayat}</button>
                    <button class="act-btn edit" data-open-edit-wilker="${r.id}" title="Edit Informasi Umum Wilker">${ICONS.edit}</button>
                    ${isSuper ? `<button class="act-btn ${r.aktif ? "off" : "on"}" data-toggle-status="wilker:${r.id}" title="${r.aktif ? "Nonaktifkan Wilker (Masuk Draft)" : "Aktifkan Wilker (Masuk Draft)"}">${ICONS.power}</button>` : ""}
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    // DRAFT TABLE
    const sub = state.draftSubTab;
    const allChecked = rows.length > 0 && rows.every(r => state.draftSelectedIds.has(r.id));
    if (sub === "unit") {
      return `
        <table class="data-table">
          <thead>
            <tr>
              <th class="col-check"><input type="checkbox" class="cb-input" id="cb-draft-all" ${allChecked ? "checked" : ""} /></th>
              <th>Nama Unit Kerja</th>
              <th>Nama Akronim</th>
              <th>Kelas Unit</th>
              <th>Jenis Aksi</th>
              <th>Terakhir Diubah</th>
              <th style="width:142px;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length === 0 ? `<tr><td colspan="7" style="text-align:center;padding:32px;color:#94A3B8;">Belum ada data Draft Unit Kerja.</td></tr>` : rows.map(d => `
              <tr>
                <td class="col-check"><input type="checkbox" class="cb-input cb-draft-row" data-id="${d.id}" ${state.draftSelectedIds.has(d.id) ? "checked" : ""} /></td>
                <td>${esc(d.nama)}</td>
                <td>${esc(d.akronim || "-")}</td>
                <td>${esc(d.kelasUnit || "-")}</td>
                <td><span class="badge ${esc(d.badgeClass)}">${esc(d.jenisAksi)}</span></td>
                <td>${esc(d.updatedAt)}</td>
                <td>
                  <div class="row-actions">
                    <button class="act-btn edit" data-draft-edit="${d.id}" title="Edit Revisi Draft">${ICONS.edit}</button>
                    <button class="act-btn publish" data-draft-publish-one="${d.id}" title="Publish Draft Ini">${ICONS.publish}</button>
                    <button class="act-btn hapus" data-draft-delete="${d.id}" title="Hapus Draft">${ICONS.trash}</button>
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    if (sub === "satwas") {
      return `
        <table class="data-table">
          <thead>
            <tr>
              <th class="col-check"><input type="checkbox" class="cb-input" id="cb-draft-all" ${allChecked ? "checked" : ""} /></th>
              <th>Nama Satwas</th>
              <th>Unit Kerja Induk</th>
              <th>Kelas Unit</th>
              <th>Jenis Aksi</th>
              <th>Terakhir Diubah</th>
              <th style="width:142px;">Aksi</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length === 0 ? `<tr><td colspan="7" style="text-align:center;padding:32px;color:#94A3B8;">Belum ada data Draft Satwas.</td></tr>` : rows.map(d => `
              <tr>
                <td class="col-check"><input type="checkbox" class="cb-input cb-draft-row" data-id="${d.id}" ${state.draftSelectedIds.has(d.id) ? "checked" : ""} /></td>
                <td>${esc(d.nama)}</td>
                <td>${esc(d.unitInduk || "-")}</td>
                <td>${esc(d.kelasUnit || "Satuan Pengawasan")}</td>
                <td><span class="badge ${esc(d.badgeClass)}">${esc(d.jenisAksi)}</span></td>
                <td>${esc(d.updatedAt)}</td>
                <td>
                  <div class="row-actions">
                    <button class="act-btn edit" data-draft-edit="${d.id}" title="Edit Revisi Draft">${ICONS.edit}</button>
                    <button class="act-btn publish" data-draft-publish-one="${d.id}" title="Publish Draft Ini">${ICONS.publish}</button>
                    <button class="act-btn hapus" data-draft-delete="${d.id}" title="Hapus Draft">${ICONS.trash}</button>
                  </div>
                </td>
              </tr>
            `).join("")}
          </tbody>
        </table>
      `;
    }

    return `
      <table class="data-table">
        <thead>
          <tr>
            <th class="col-check"><input type="checkbox" class="cb-input" id="cb-draft-all" ${allChecked ? "checked" : ""} /></th>
            <th>Unit Kerja</th>
            <th>Nama Satwas</th>
            <th>Nama Wilker</th>
            <th>Jenis Aksi</th>
            <th>Terakhir Diubah</th>
            <th style="width:142px;">Aksi</th>
          </tr>
        </thead>
        <tbody>
          ${rows.length === 0 ? `<tr><td colspan="7" style="text-align:center;padding:32px;color:#94A3B8;">Belum ada data Draft Wilker.</td></tr>` : rows.map(d => `
            <tr>
              <td class="col-check"><input type="checkbox" class="cb-input cb-draft-row" data-id="${d.id}" ${state.draftSelectedIds.has(d.id) ? "checked" : ""} /></td>
              <td>${esc(d.unitKerja || "-")}</td>
              <td>${esc(d.satwas || "-")}</td>
              <td>${esc(d.nama)}</td>
              <td><span class="badge ${esc(d.badgeClass)}">${esc(d.jenisAksi)}</span></td>
              <td>${esc(d.updatedAt)}</td>
              <td>
                <div class="row-actions">
                  <button class="act-btn edit" data-draft-edit="${d.id}" title="Edit Revisi Draft">${ICONS.edit}</button>
                  <button class="act-btn publish" data-draft-publish-one="${d.id}" title="Publish Draft Ini">${ICONS.publish}</button>
                  <button class="act-btn hapus" data-draft-delete="${d.id}" title="Hapus Draft">${ICONS.trash}</button>
                </div>
              </td>
            </tr>
          `).join("")}
        </tbody>
      </table>
    `;
  }

  // ======================== BIND MAIN TABLE EVENTS ========================
  function bindMainEvents() {
    $$("[data-main-tab]").forEach(btn => {
      btn.onclick = () => {
        state.mainTab = btn.dataset.mainTab;
        state.page = 1;
        state.search = "";
        state.selectedIds.clear();
        render();
      };
    });

    $$("[data-subunit-tab]").forEach(btn => {
      btn.onclick = () => {
        state.subUnitTab = btn.dataset.subunitTab;
        state.page = 1;
        state.search = "";
        state.selectedIds.clear();
        render();
      };
    });

    $$("[data-draft-tab]").forEach(btn => {
      btn.onclick = () => {
        state.draftSubTab = btn.dataset.draftTab;
        state.page = 1;
        state.search = "";
        render();
      };
    });

    const searchInput = $("#table-search");
    if (searchInput) {
      searchInput.oninput = (e) => {
        state.search = e.target.value;
        state.page = 1;
        render();
        const fresh = $("#table-search");
        if (fresh) {
          fresh.focus();
          fresh.setSelectionRange(fresh.value.length, fresh.value.length);
        }
      };
    }

    const filterBtn = $("#btn-filter-trigger");
    const filterPop = $("#filter-popover");
    if (filterBtn && filterPop) {
      filterBtn.onclick = (e) => {
        e.stopPropagation();
        filterPop.classList.toggle("open");
      };
      filterPop.onclick = (e) => e.stopPropagation();
    }
    const resetFilterBtn = $("#btn-reset-filter");
    if (resetFilterBtn) {
      resetFilterBtn.onclick = () => {
        state.statusFilter = "all";
        state.page = 1;
        render();
      };
    }

    const statusSel = $("#status-filter");
    if (statusSel) {
      statusSel.onchange = (e) => {
        state.statusFilter = e.target.value;
        state.page = 1;
        render();
      };
    }

    const pageSizeSel = $("#page-size");
    if (pageSizeSel) {
      pageSizeSel.onchange = (e) => {
        state.pageSize = Number(e.target.value);
        state.page = 1;
        render();
      };
    }

    $$(".page-num[data-page]").forEach(btn => {
      btn.onclick = () => {
        const p = Number(btn.dataset.page);
        if (p >= 1) { state.page = p; render(); }
      };
    });

    // Clear selection
    const clearBtn = $("#btn-clear-sel");
    if (clearBtn) {
      clearBtn.onclick = () => { state.selectedIds.clear(); render(); };
    }

    // Checkboxes (Active tables)
    const cbAll = $("#cb-all");
    if (cbAll) {
      cbAll.onchange = (e) => {
        $$(".cb-row:not(:disabled)").forEach(cb => {
          if (e.target.checked) state.selectedIds.add(cb.dataset.id);
          else state.selectedIds.delete(cb.dataset.id);
        });
        render();
      };
    }
    $$(".cb-row").forEach(cb => {
      cb.onchange = (e) => {
        if (e.target.checked) state.selectedIds.add(cb.dataset.id);
        else state.selectedIds.delete(cb.dataset.id);
        render();
      };
    });

    // Checkboxes (Draft table)
    const cbDraftAll = $("#cb-draft-all");
    if (cbDraftAll) {
      cbDraftAll.onchange = (e) => {
        $$(".cb-draft-row").forEach(cb => {
          if (e.target.checked) state.draftSelectedIds.add(cb.dataset.id);
          else state.draftSelectedIds.delete(cb.dataset.id);
        });
        render();
      };
    }
    $$(".cb-draft-row").forEach(cb => {
      cb.onchange = (e) => {
        if (e.target.checked) state.draftSelectedIds.add(cb.dataset.id);
        else state.draftSelectedIds.delete(cb.dataset.id);
        render();
      };
    });

    // Aksi dropdown
    const aksiBtn = $("#btn-aksi-trigger");
    const aksiMenu = $("#aksi-dropdown");
    if (aksiBtn && aksiMenu) {
      aksiBtn.onclick = (e) => {
        e.stopPropagation();
        aksiMenu.classList.toggle("open");
      };
      $$("[data-aksi]", aksiMenu).forEach(item => {
        item.onclick = (e) => {
          e.stopPropagation();
          if (item.disabled) return;
          aksiMenu.classList.remove("open");
          handleAksi(item.dataset.aksi);
        };
      });
    }

    // Row actions: Riwayat, Edit, Toggle Status
    $$("[data-open-riwayat]").forEach(btn => {
      btn.onclick = () => openRiwayatModal("nomenklatur");
    });

    $$("[data-open-edit-unit]").forEach(btn => {
      btn.onclick = () => openEditModal("unit", btn.dataset.openEditUnit);
    });
    $$("[data-open-edit-satwas]").forEach(btn => {
      btn.onclick = () => openEditModal("satwas", btn.dataset.openEditSatwas);
    });
    $$("[data-open-edit-wilker]").forEach(btn => {
      btn.onclick = () => openEditModal("wilker", btn.dataset.openEditWilker);
    });

    $$("[data-toggle-status]").forEach(btn => {
      btn.onclick = () => {
        const [kind, id] = btn.dataset.toggleStatus.split(":");
        openConfirmToggleStatusModal(kind, id);
      };
    });

    // Draft actions: Publish all/selected, Publish one, Delete, Edit
    const pubBtn = $("#btn-publish-draft");
    if (pubBtn) {
      pubBtn.onclick = () => {
        const subList = state.drafts[state.draftSubTab];
        const targets = subList.filter(d => state.draftSelectedIds.has(d.id));
        const idsToPublish = targets.length > 0 ? targets.map(d => d.id) : subList.map(d => d.id);
        openConfirmPublishModal(idsToPublish);
      };
    }
    $$("[data-draft-publish-one]").forEach(btn => {
      btn.onclick = () => openConfirmPublishModal([btn.dataset.draftPublishOne]);
    });
    $$("[data-draft-delete]").forEach(btn => {
      btn.onclick = () => openConfirmDeleteDraftModal(btn.dataset.draftDelete);
    });
    $$("[data-draft-edit]").forEach(btn => {
      btn.onclick = () => {
        if (state.draftSubTab === "unit") openPerubahanModal("unit", false);
        else if (state.draftSubTab === "satwas") openPerubahanModal("satwas", false);
        else openPerubahanModal("wilker", false);
      };
    });
  }

  // ======================== AKSI ROUTER ========================
  function handleAksi(code) {
    const hasChecked = state.selectedIds.size > 0;
    if (hasChecked && hasDifferentKelasSelected()) {
      openErrorBedaKelasModal();
      return;
    }

    switch (code) {
      case "add-unit": openAddUnitModal("UPT"); break;
      case "up-unit": openPeningkatanUnitModal("Satwas"); break;
      case "chg-unit": openPerubahanModal("unit", hasChecked); break;
      case "dn-unit": openPenurunanUnitModal("Satwas"); break;
      case "add-satwas": openAddSubUnitModal("satwas"); break;
      case "up-satwas": openPeningkatanSatwasModal(); break;
      case "chg-satwas": openPerubahanModal("satwas", hasChecked); break;
      case "dn-satwas": openPenurunanSatwasModal(); break;
      case "add-wilker": openAddSubUnitModal("wilker"); break;
      case "chg-wilker": openPerubahanModal("wilker", hasChecked); break;
    }
  }

  // ======================== MODAL 1: VALIDASI ERROR BEDA KELAS ========================
  function openErrorBedaKelasModal() {
    const rows = getSelectedRows();
    const classes = [...new Set(rows.map(r => r.kelasUnit))].join(" & ");
    openModal(`
      <div class="modal-box compact" style="border:1px solid #FCA5A5;">
        <div class="modal-header">
          <h3><span class="err-icon-circle">!</span> Validasi Gagal &mdash; Kelas Unit Berbeda</h3>
          <button class="modal-close" id="m-close">&times;</button>
        </div>
        <div class="modal-body">
          <div class="alert-box red">
            <strong>Tidak dapat melakukan Perubahan sekaligus</strong> karena data yang diceklis memiliki Kelas Unit yang berbeda (<strong>${esc(classes)}</strong>).<br/><br/>
            Silakan pilih (ceklis) data dengan <strong>Kelas Unit yang sama</strong> terlebih dahulu.
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-danger" id="m-ok">Mengerti</button>
        </div>
      </div>
    `, 2);
    $("#m-close", $("#modal-layer-2")).onclick = () => closeModal(2);
    $("#m-ok", $("#modal-layer-2")).onclick = () => closeModal(2);
  }

  // ======================== MODAL 2: PENAMBAHAN UNIT KERJA (UPT vs PUSAT) ========================
  function openAddUnitModal(kategori = "UPT") {
    const isPusat = kategori === "Pusat";
    const hideKelas = isPusat && state.pusatHideKelasField;

    openModal(`
      <div class="modal-box">
        <div class="modal-header">
          <h3>Tambah Unit Kerja Baru</h3>
          <button class="modal-close" id="m-close">&times;</button>
        </div>
        <form class="modal-body" id="form-add-unit">
          <div class="section-heading"><span class="title">Data Unit Kerja</span></div>

          <div class="form-grid-2">
            <div class="field">
              <label>Nama Unit <span class="req">*</span></label>
              <input type="text" name="nama" placeholder="Contoh: Pangkalan PSDKP Nusantara" required />
            </div>
            <div class="field">
              <label>Nama Akronim <span class="req">*</span></label>
              <input type="text" name="akronim" placeholder="Contoh: UPT-21" required />
            </div>
          </div>

          <div class="form-grid-2">
            <div class="field">
              <label>Kode Satker <span class="req">*</span></label>
              <input type="text" name="kodeSatker" placeholder="Contoh: 000021" required />
            </div>
            <div class="field">
              <label>Kategori Unit <span class="req">*</span></label>
              <select name="kategori" id="add-kategori-select">
                <option value="UPT" ${!isPusat ? "selected" : ""}>UPT</option>
                <option value="Pusat" ${isPusat ? "selected" : ""}>Pusat</option>
              </select>
            </div>
          </div>

          <div class="form-grid-2">
            <div class="field">
              <label>Jenis Unit <span class="req">*</span></label>
              ${isPusat ? `
                <select name="jenisUnit">
                  <option value="Eselon II">Eselon II</option>
                  <option value="Eselon III">Eselon III</option>
                </select>
              ` : `
                <select name="jenisUnit" disabled>
                  <option value="Pangkalan" selected>Pangkalan</option>
                </select>
              `}
            </div>
            ${!hideKelas ? `
              <div class="field ${isPusat ? "is-disabled" : ""}">
                <label>Kelas Unit ${!isPusat ? `<span class="req">*</span>` : ""}</label>
                ${isPusat ? `
                  <select name="kelasUnit" disabled>
                    <option value="-">Tidak ada kelas unit (Kategori Pusat)</option>
                  </select>
                ` : `
                  <select name="kelasUnit" required>
                    <option value="">Pilih (Kelas I / II / III)</option>
                    <option value="Pangkalan PSDKP Kelas I">Pangkalan PSDKP Kelas I</option>
                    <option value="Pangkalan PSDKP Kelas II">Pangkalan PSDKP Kelas II</option>
                    <option value="Pangkalan PSDKP Kelas III">Pangkalan PSDKP Kelas III</option>
                  </select>
                `}
              </div>
            ` : `<div></div>`}
          </div>

          ${isPusat ? `
            <div class="pusat-toggle-helper">
              <span><strong>Opsi FE untuk Kategori Pusat:</strong> Field Kelas Unit saat ini <em>${hideKelas ? "Disembunyikan (Hidden)" : "Tetap tampil (Disabled)"}</em></span>
              <button type="button" class="btn-outline" id="btn-toggle-pusat-kelas" style="height:26px;padding:0 10px;font-size:11px;">
                Ubah ke ${hideKelas ? "Disabled" : "Hidden"}
              </button>
            </div>
          ` : ""}

          ${renderInformasiUmumFields({})}
        </form>
        <div class="modal-footer">
          <button class="btn-outline" id="m-cancel">Batal</button>
          <button class="btn-primary" id="m-submit">Simpan ke Draft</button>
        </div>
      </div>
    `, 1);

    $("#m-close").onclick = () => closeModal(1);
    $("#m-cancel").onclick = () => closeModal(1);
    $("#add-kategori-select").onchange = (e) => openAddUnitModal(e.target.value);
    const tglBtn = $("#btn-toggle-pusat-kelas");
    if (tglBtn) {
      tglBtn.onclick = () => {
        state.pusatHideKelasField = !state.pusatHideKelasField;
        openAddUnitModal("Pusat");
      };
    }

    $("#m-submit").onclick = () => {
      const fd = new FormData($("#form-add-unit"));
      const nama = (fd.get("nama") || "").trim() || (isPusat ? "Direktorat Pengawasan Baru (Pusat)" : "Pangkalan PSDKP Baru");
      const akronim = (fd.get("akronim") || "").trim() || (isPusat ? "DIT-NEW" : "UPT-21");
      const kelasUnit = isPusat ? "-" : (fd.get("kelasUnit") || "Pangkalan PSDKP Kelas II");
      openConfirmSaveToDraftModal({
        tab: "unit",
        entry: {
          id: "dr-" + Date.now(),
          nama,
          akronim,
          kelasUnit,
          jenisAksi: "Penambahan Unit Kerja",
          badgeClass: "penambahan",
          updatedAt: nowLabel(),
          payload: { action: "PENAMBAHAN", kategori, provinsi: (fd.get("provinsi") || "DKI JAKARTA").toUpperCase() }
        }
      });
    };
  }

  function renderInformasiUmumFields(r) {
    return `
      <div class="section-heading"><span class="title">Informasi Umum</span></div>
      <div class="form-grid-2">
        <div class="field">
          <label>Email <span class="req">*</span></label>
          <input type="email" name="email" value="${esc(r.email || "")}" placeholder="nama.unit@kkp.go.id" />
        </div>
        <div class="field">
          <label>No Telp <span class="req">*</span></label>
          <input type="text" name="telp" value="${esc(r.telp || "")}" placeholder="021xxxxxxx" />
        </div>
      </div>
      <div class="form-grid-2">
        <div class="field">
          <label>Provinsi <span class="req">*</span></label>
          <select name="provinsi">
            <option value="DKI JAKARTA" ${(r.provinsi || "").includes("JAKARTA") ? "selected" : ""}>DKI Jakarta</option>
            <option value="JAWA TENGAH" ${(r.provinsi || "").includes("TENGAH") ? "selected" : ""}>Jawa Tengah</option>
            <option value="BALI" ${(r.provinsi || "").includes("BALI") ? "selected" : ""}>Bali</option>
            <option value="SULAWESI UTARA" ${(r.provinsi || "").includes("SULAWESI") ? "selected" : ""}>Sulawesi Utara</option>
            <option value="SUMATERA UTARA" ${(r.provinsi || "").includes("SUMATERA") ? "selected" : ""}>Sumatera Utara</option>
          </select>
        </div>
        <div class="field">
          <label>Kota / Kabupaten <span class="req">*</span></label>
          <select name="kota">
            <option>${esc(r.kota || "Kota Jakarta Utara")}</option>
            <option>Kota Jakarta Pusat</option>
            <option>Kota Bitung</option>
            <option>Kota Medan</option>
          </select>
        </div>
      </div>
      <div class="form-grid-2">
        <div class="field">
          <label>Kecamatan <span class="req">*</span></label>
          <select name="kecamatan"><option>${esc(r.kecamatan || "Penjaringan")}</option></select>
        </div>
        <div class="field">
          <label>Kelurahan <span class="req">*</span></label>
          <select name="kelurahan"><option>${esc(r.kelurahan || "Penjaringan")}</option></select>
        </div>
      </div>
      <!-- Kode Pos full-width sesuai penyesuaian -->
      <div class="field">
        <label>Kode Pos</label>
        <input type="text" name="kodePos" value="${esc(r.kodePos || "")}" placeholder="14440" />
      </div>
      <div class="field">
        <label>Alamat <span class="req">*</span></label>
        <textarea name="alamat" placeholder="Masukkan alamat lengkap unit...">${esc(r.alamat || "")}</textarea>
      </div>
      <!-- Jenis Koordinat sejajar Latitude, Longitude & Map Pin -->
      <div class="form-row-coord">
        <div class="field">
          <label>Jenis Koordinat <span class="req">*</span></label>
          <select name="jenisKoordinat">
            <option value="Derajat Desimal" selected>Derajat Desimal</option>
            <option value="DMS (Derajat Menit Detik)">DMS (Derajat Menit Detik)</option>
          </select>
        </div>
        <div class="field">
          <label>Latitude <span class="req">*</span></label>
          <input type="text" name="lat" value="${esc(r.lat || "")}" placeholder="-6.102410" />
        </div>
        <div class="field">
          <label>Longitude <span class="req">*</span></label>
          <input type="text" name="lng" value="${esc(r.lng || "")}" placeholder="106.798210" />
        </div>
        <button type="button" class="map-pin-btn" title="Pilih titik di peta" onclick="void(0)">${ICONS.pin}</button>
      </div>
      <div class="field">
        <label>Pilih foto</label>
        <div class="upload-box">Unggah file disini... (JPG / PNG, maks. 5MB)</div>
      </div>
    `;
  }

  // ======================== MODAL 3: EDIT DATA (NOMENKLATUR DISABLED + INFO UMUM) ========================
  function openEditModal(kind, id) {
    const list = kind === "unit" ? state.unitKerja : kind === "satwas" ? state.satwas : state.wilker;
    const rec = list.find(x => x.id === id) || list[0];
    const title = kind === "unit" ? "Edit Data Unit Kerja" : kind === "satwas" ? "Edit Data Satwas" : "Edit Data Wilayah Kerja";
    const aksiName = kind === "unit" ? "Perubahan Unit Kerja" : kind === "satwas" ? "Perubahan Satwas" : "Perubahan Wilker";

    openModal(`
      <div class="modal-box">
        <div class="modal-header">
          <h3>${title}</h3>
          <button class="modal-close" id="m-close">&times;</button>
        </div>
        <form class="modal-body" id="form-edit-data">
          <div class="section-heading">
            <span class="title">Data ${kind === "unit" ? "Unit Kerja" : kind === "satwas" ? "Satwas" : "Wilayah Kerja"}</span>
            <span class="section-pill">Disabled untuk semua role &mdash; Ubah via Aksi Perubahan</span>
          </div>

          <div class="disabled-click-wrap" id="disabled-nomenklatur-zone">
            ${kind === "unit" ? `
              <div class="form-grid-2" style="margin-bottom:10px;">
                <div class="field"><label>Nama Unit <span class="req">*</span></label><input value="${esc(rec.nama)}" disabled /></div>
                <div class="field"><label>Nama Akronim <span class="req">*</span></label><input value="${esc(rec.akronim)}" disabled /></div>
              </div>
              <div class="form-grid-2" style="margin-bottom:10px;">
                <div class="field"><label>Kode Satker <span class="req">*</span></label><input value="${esc(rec.kodeSatker)}" disabled /></div>
                <div class="field"><label>Kategori Unit <span class="req">*</span></label><select disabled><option>${esc(rec.kategori || "UPT")}</option></select></div>
              </div>
              <div class="form-grid-2">
                <div class="field"><label>Jenis Unit <span class="req">*</span></label><select disabled><option>${esc(rec.jenisUnit || "Pangkalan")}</option></select></div>
                <div class="field"><label>Kelas Unit <span class="req">*</span></label><select disabled><option>${esc(rec.kelasUnit)}</option></select></div>
              </div>
            ` : `
              <div class="form-grid-2">
                <div class="field"><label>Nama ${kind === "satwas" ? "Satwas" : "Wilker"} <span class="req">*</span></label><input value="${esc(rec.nama)}" disabled /></div>
                <div class="field"><label>Unit Kerja Induk <span class="req">*</span></label><input value="${esc(rec.unitKerja)}" disabled /></div>
              </div>
            `}
            <div class="disabled-click-shield" title="Klik untuk melihat info validasi"></div>
          </div>

          ${renderInformasiUmumFields(rec)}
        </form>
        <div class="modal-footer">
          <button class="btn-outline" id="m-cancel">Batal</button>
          <button class="btn-primary" id="m-submit">Simpan</button>
        </div>
      </div>
    `, 1);

    // Automatically show blue validation toast centered on top (matching Figma!)
    setTimeout(() => {
      if ($("#modal-layer-1").classList.contains("open")) {
        showToast(`Perubahan data Nomenklatur dapat dilakukan melalui aksi "${aksiName}"`, "info", 4200);
      }
    }, 350);

    $("#disabled-nomenklatur-zone").onclick = () => {
      showToast(`Perubahan data Nomenklatur dapat dilakukan melalui aksi "${aksiName}"`, "info", 3800);
    };
    $("#m-close").onclick = () => closeModal(1);
    $("#m-cancel").onclick = () => closeModal(1);
    $("#m-submit").onclick = () => {
      const fd = new FormData($("#form-edit-data"));
      openModal(`
        <div class="modal-box compact">
          <div class="modal-header">
            <h3>Konfirmasi Perubahan Data</h3>
            <button class="modal-close" id="c-close">&times;</button>
          </div>
          <div class="modal-body">
            <p style="font-weight:500;">Apakah Anda yakin ingin menyimpan perubahan data ini?</p>
            <div class="alert-box amber">
              Perhatian: Perubahan Informasi Umum (email, no telp, alamat, titik koordinat, dan foto bangunan) akan langsung memperbarui data aktif dan tercatat pada <strong>Riwayat Informasi Umum</strong>.
            </div>
          </div>
          <div class="modal-footer">
            <button class="btn-outline" id="c-cancel">Batal</button>
            <button class="btn-primary" id="c-ok">Ya, Simpan Perubahan</button>
          </div>
        </div>
      `, 2);
      $("#c-close", $("#modal-layer-2")).onclick = () => closeModal(2);
      $("#c-cancel", $("#modal-layer-2")).onclick = () => closeModal(2);
      $("#c-ok", $("#modal-layer-2")).onclick = () => {
        rec.email = fd.get("email") || rec.email;
        rec.telp = fd.get("telp") || rec.telp;
        rec.kodePos = fd.get("kodePos") || rec.kodePos;
        rec.alamat = fd.get("alamat") || rec.alamat;
        rec.lat = fd.get("lat") || rec.lat;
        rec.lng = fd.get("lng") || rec.lng;
        // Record to Riwayat Informasi Umum!
        state.riwayatJakarta.informasiUmum.unshift({
          title: `Pembaruan Informasi Umum — ${rec.nama}`,
          tag: "Informasi Umum",
          tagType: "tag-blue",
          meta1: `Tanggal: ${nowLabel()} • Oleh: ${state.role === "admin_upt" ? "Admin UPT Jakarta" : "Superadmin"}`,
          meta2: `Koordinat: ${rec.lat}, ${rec.lng} • Alamat: ${rec.alamat}`,
          berkasKey: null
        });
        closeAllModals();
        render();
        showToast("Perubahan Informasi Umum berhasil disimpan & dicatat di Riwayat Informasi Umum.", "success");
      };
    };
  }

  // ======================== MODAL 4: PENINGKATAN UNIT KERJA (SATWAS / WILKER + KATEGORI UPT) ========================
  function openPeningkatanUnitModal(asal = "Satwas") {
    const isSatwas = asal === "Satwas";
    const options = isSatwas ? state.satwas.filter(s => s.aktif) : state.wilker.filter(w => w.aktif);
    openModal(`
      <div class="modal-box">
        <div class="modal-header">
          <h3>Peningkatan Unit Kerja</h3>
          <button class="modal-close" id="m-close">&times;</button>
        </div>
        <form class="modal-body" id="form-up-unit">
          <div class="field">
            <label>Jenis Unit Asal <span class="req">*</span></label>
            <select id="up-asal-select">
              <option value="Satwas" ${isSatwas ? "selected" : ""}>Satuan Pengawasan (Satwas)</option>
              <option value="Wilker" ${!isSatwas ? "selected" : ""}>Wilayah Kerja (Wilker)</option>
            </select>
          </div>
          <div class="field">
            <label>${isSatwas ? "Satuan Pengawasan" : "Wilayah Kerja"} <span class="req">*</span></label>
            <select name="sourceName">
              ${options.map(o => `<option value="${esc(o.nama)}">${esc(o.nama)}</option>`).join("")}
            </select>
          </div>
          <div class="form-grid-2">
            <div class="field"><label>Nama Unit <span class="req">*</span></label><input name="nama" placeholder="Contoh: Pangkalan PSDKP Kelas III Pandeglang" /></div>
            <div class="field"><label>Nama Akronim <span class="req">*</span></label><input name="akronim" placeholder="UPT-21" /></div>
          </div>
          <div class="form-grid-2">
            <div class="field is-disabled">
              <label>Kategori Unit <span class="req">*</span></label>
              <select disabled><option value="UPT" selected>UPT</option></select>
            </div>
            <div class="field is-disabled">
              <label>Jenis Unit <span class="req">*</span></label>
              <select disabled><option value="Pangkalan" selected>Pangkalan</option></select>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="field">
              <label>Kelas Unit <span class="req">*</span></label>
              <select name="kelasUnit">
                <option value="Pangkalan PSDKP Kelas III">Pangkalan PSDKP Kelas III</option>
                <option value="Pangkalan PSDKP Kelas II">Pangkalan PSDKP Kelas II</option>
                <option value="Pangkalan PSDKP Kelas I">Pangkalan PSDKP Kelas I</option>
              </select>
            </div>
            <div class="field"><label>Kode Satker <span class="req">*</span></label><input name="kodeSatker" placeholder="000021" /></div>
          </div>
        </form>
        <div class="modal-footer">
          <button class="btn-outline" id="m-cancel">Batal</button>
          <button class="btn-primary" id="m-submit">Simpan ke Draft</button>
        </div>
      </div>
    `, 1);

    $("#m-close").onclick = () => closeModal(1);
    $("#m-cancel").onclick = () => closeModal(1);
    $("#up-asal-select").onchange = (e) => openPeningkatanUnitModal(e.target.value);
    $("#m-submit").onclick = () => {
      const fd = new FormData($("#form-up-unit"));
      openConfirmSaveToDraftModal({
        tab: "unit",
        entry: {
          id: "dr-" + Date.now(),
          nama: (fd.get("nama") || "").trim() || `Pangkalan PSDKP Baru (dari ${fd.get("sourceName")})`,
          akronim: (fd.get("akronim") || "").trim() || "UPT-NEW",
          kelasUnit: fd.get("kelasUnit"),
          jenisAksi: "Peningkatan Unit Kerja",
          badgeClass: "peningkatan",
          updatedAt: nowLabel(),
          payload: { action: "PENINGKATAN" }
        }
      });
    };
  }

  // ======================== MODAL 5: PENURUNAN UNIT KERJA (RADIO SATWAS / WILKER) ========================
  function openPenurunanUnitModal(target = "Satwas") {
    const isSatwas = target === "Satwas";
    const activeUnits = state.unitKerja.filter(u => u.aktif && u.kategori === "UPT");
    openModal(`
      <div class="modal-box">
        <div class="modal-header">
          <h3>Penurunan Unit Kerja</h3>
          <button class="modal-close" id="m-close">&times;</button>
        </div>
        <form class="modal-body" id="form-dn-unit">
          <div class="field">
            <label>Unit Kerja <span class="req">*</span></label>
            <select name="unitAsal">
              ${activeUnits.map(u => `<option value="${esc(u.nama)}">${esc(u.nama)}</option>`).join("")}
            </select>
          </div>
          <div class="radio-group">
            <span style="font-weight:600;">Pilih Jenis Unit :</span>
            <label class="radio-opt"><input type="radio" name="dnTarget" value="Satwas" ${isSatwas ? "checked" : ""} /> Satwas</label>
            <label class="radio-opt"><input type="radio" name="dnTarget" value="Wilker" ${!isSatwas ? "checked" : ""} /> Wilker</label>
          </div>
          <div class="form-grid-2">
            <div class="field"><label>Nama ${isSatwas ? "Satwas" : "Wilker"} <span class="req">*</span></label><input name="nama" placeholder="Nama ${isSatwas ? "Satwas" : "Wilker"} baru..." /></div>
            <div class="field">
              <label>Unit Kerja Induk <span class="req">*</span></label>
              <select name="induk">
                ${activeUnits.map(u => `<option value="${esc(u.nama)}">${esc(u.nama)}</option>`).join("")}
              </select>
            </div>
          </div>
          ${isSatwas ? `
            <div class="field">
              <label>Kelas Unit <span class="req">*</span></label>
              <select name="kelasUnit"><option value="Satuan Pengawasan">Satuan Pengawasan</option></select>
            </div>
          ` : `
            <div class="form-grid-2">
              <div class="field">
                <label>Satuan Pengawasan <span class="req">*</span></label>
                <select name="satwasInduk">
                  ${state.satwas.filter(s => s.aktif).map(s => `<option value="${esc(s.nama)}">${esc(s.nama)}</option>`).join("")}
                </select>
              </div>
              <div class="field">
                <label>Kelas Unit <span class="req">*</span></label>
                <select name="kelasUnit"><option value="Wilayah Kerja">Wilayah Kerja</option></select>
              </div>
            </div>
          `}
        </form>
        <div class="modal-footer">
          <button class="btn-outline" id="m-cancel">Batal</button>
          <button class="btn-primary" id="m-submit">Simpan ke Draft</button>
        </div>
      </div>
    `, 1);

    $("#m-close").onclick = () => closeModal(1);
    $("#m-cancel").onclick = () => closeModal(1);
    $$('input[name="dnTarget"]').forEach(r => {
      r.onchange = (e) => openPenurunanUnitModal(e.target.value);
    });
    $("#m-submit").onclick = () => {
      const fd = new FormData($("#form-dn-unit"));
      openConfirmSaveToDraftModal({
        tab: "unit",
        entry: {
          id: "dr-" + Date.now(),
          nama: (fd.get("nama") || "").trim() || `${fd.get("unitAsal")} (Turun ke ${target})`,
          akronim: "-",
          kelasUnit: fd.get("kelasUnit"),
          jenisAksi: "Penurunan Unit Kerja",
          badgeClass: "penurunan",
          updatedAt: nowLabel(),
          payload: { action: "PENURUNAN" }
        }
      });
    };
  }

  // ======================== MODAL 6: PERUBAHAN (METODE 1 SEARCH / METODE 2 CEKLIS) ========================
  function openPerubahanModal(kind, isMetode2) {
    const selRows = isMetode2 ? getSelectedRows() : [];
    const activeList = (kind === "unit" ? state.unitKerja : kind === "satwas" ? state.satwas : state.wilker).filter(x => x.aktif);
    const title = kind === "unit" ? "Perubahan Unit Kerja" : kind === "satwas" ? "Perubahan Satwas" : "Perubahan Wilayah Kerja";

    openModal(`
      <div class="modal-box">
        <div class="modal-header">
          <h3>${title} <span class="badge tag-blue">${isMetode2 ? "Metode 2: Ceklis" : "Metode 1: Search"}</span></h3>
          <button class="modal-close" id="m-close">&times;</button>
        </div>
        <form class="modal-body" id="form-chg">
          ${isMetode2 ? `
            <div class="chips-box">
              <div class="chips-header">
                <span>${kind === "unit" ? "Unit Kerja" : kind === "satwas" ? "Satwas" : "Wilker"} yang akan diubah</span>
                <span class="tab-count" style="background:#2563EB;color:#fff;">${selRows.length}</span>
              </div>
              ${selRows.map(r => `<div class="chip-item"><span>${esc(r.nama)}</span><span class="badge tag-gray">${esc(r.kelasUnit)}</span></div>`).join("")}
            </div>
          ` : `
            <div class="field">
              <label>Pilih ${kind === "unit" ? "Unit Kerja" : kind === "satwas" ? "Satuan Pengawasan" : "Wilayah Kerja"} <span class="req">*</span></label>
              <select name="targetId">
                ${activeList.map(r => `<option value="${r.id}">${esc(r.nama)}</option>`).join("")}
              </select>
            </div>
          `}

          ${kind === "unit" ? `
            <div class="form-grid-2">
              <div class="field">
                <label>Nama Baru (Opsional)</label>
                <input name="namaBaru" placeholder="Contoh: Pangkalan PSDKP Kelas I ..." />
              </div>
              <div class="field">
                <label>Kategori Unit <span class="req">*</span></label>
                <select name="kategori"><option value="UPT">UPT</option><option value="Pusat">Pusat</option></select>
              </div>
            </div>
            <div class="form-grid-2">
              <div class="field"><label>Jenis Unit <span class="req">*</span></label><select name="jenisUnit"><option>Pangkalan</option><option>Eselon II</option><option>Eselon III</option></select></div>
              <div class="field">
                <label>Kelas Unit <span class="req">*</span></label>
                <select name="kelasUnit">
                  <option value="Pangkalan PSDKP Kelas I">Pangkalan PSDKP Kelas I</option>
                  <option value="Pangkalan PSDKP Kelas II">Pangkalan PSDKP Kelas II</option>
                  <option value="Pangkalan PSDKP Kelas III">Pangkalan PSDKP Kelas III</option>
                </select>
              </div>
            </div>
          ` : `
            <div class="form-grid-2">
              <div class="field is-disabled">
                <label>Jenis Unit <span class="req">*</span></label>
                <select disabled><option>${kind === "satwas" ? "Satuan Pengawasan (Satwas)" : "Wilayah Kerja (Wilker)"}</option></select>
              </div>
              <div class="field">
                <label>Kelas Unit <span class="req">*</span></label>
                <select name="kelasUnit"><option>${kind === "satwas" ? "Satuan Pengawasan" : "Wilayah Kerja"}</option></select>
              </div>
            </div>
          `}
        </form>
        <div class="modal-footer">
          <button class="btn-outline" id="m-cancel">Batal</button>
          <button class="btn-primary" id="m-submit">Simpan ke Draft</button>
        </div>
      </div>
    `, 1);

    $("#m-close").onclick = () => closeModal(1);
    $("#m-cancel").onclick = () => closeModal(1);
    $("#m-submit").onclick = () => {
      const fd = new FormData($("#form-chg"));
      const targetRec = isMetode2 ? selRows[0] : activeList.find(x => x.id === fd.get("targetId")) || activeList[0];
      const namaBaru = (fd.get("namaBaru") || "").trim() || `${targetRec.nama} (Pembaruan)`;
      const tab = kind;
      const jenisAksi = kind === "unit" ? "Perubahan Unit Kerja" : kind === "satwas" ? "Perubahan Satwas" : "Perubahan Wilker";

      openConfirmSaveToDraftModal({
        tab,
        entry: {
          id: "dr-" + Date.now(),
          nama: isMetode2 && selRows.length > 1 ? `${selRows[0].nama} (+${selRows.length - 1} lainnya)` : namaBaru,
          akronim: targetRec.akronim || "-",
          unitInduk: targetRec.unitKerja || "-",
          unitKerja: targetRec.unitKerja || "-",
          satwas: targetRec.satwas || "-",
          kelasUnit: fd.get("kelasUnit") || targetRec.kelasUnit,
          jenisAksi,
          badgeClass: "perubahan",
          updatedAt: nowLabel(),
          targetId: targetRec.id,
          payload: { action: "PERUBAHAN", newName: namaBaru, newClass: fd.get("kelasUnit") || targetRec.kelasUnit }
        }
      });
    };
  }

  // ======================== MODAL 7: PENINGKATAN & PENURUNAN SATWAS (EXACT 29/11!) ========================
  function openPeningkatanSatwasModal() {
    openModal(`
      <div class="modal-box">
        <div class="modal-header">
          <h3>Peningkatan Satwas <span class="badge tag-blue">Wilker &rarr; Satwas</span></h3>
          <button class="modal-close" id="m-close">&times;</button>
        </div>
        <form class="modal-body" id="form-up-sw">
          <div class="field">
            <label>Cari Wilayah Kerja <span class="req">*</span></label>
            <select name="wilkerAsal">
              ${state.wilker.filter(w => w.aktif).map(w => `<option value="${esc(w.nama)}">${esc(w.nama)} — ${esc(w.satwas)}</option>`).join("")}
            </select>
          </div>
          <div class="form-grid-2">
            <div class="field"><label>Nama Satwas <span class="req">*</span></label><input name="nama" placeholder="Contoh: Satuan Pengawasan SDKP Labuan" /></div>
            <div class="field">
              <label>Unit Kerja <span class="req">*</span></label>
              <select name="unitInduk">
                ${state.unitKerja.filter(u => u.aktif && u.kategori === "UPT").map(u => `<option value="${esc(u.nama.toUpperCase())}">${esc(u.nama)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="field is-disabled"><label>Jenis Unit <span class="req">*</span></label><select disabled><option>Satuan Pengawasan (Satwas)</option></select></div>
            <div class="field"><label>Kelas Unit <span class="req">*</span></label><select name="kelasUnit"><option>Satuan Pengawasan</option></select></div>
          </div>
        </form>
        <div class="modal-footer">
          <button class="btn-outline" id="m-cancel">Batal</button>
          <button class="btn-primary" id="m-submit">Simpan ke Draft</button>
        </div>
      </div>
    `, 1);
    $("#m-close").onclick = () => closeModal(1);
    $("#m-cancel").onclick = () => closeModal(1);
    $("#m-submit").onclick = () => {
      const fd = new FormData($("#form-up-sw"));
      openConfirmSaveToDraftModal({
        tab: "satwas",
        entry: {
          id: "dr-" + Date.now(),
          nama: (fd.get("nama") || "").trim() || `Satwas Baru (dari ${fd.get("wilkerAsal")})`,
          unitInduk: fd.get("unitInduk"),
          kelasUnit: "Satuan Pengawasan",
          jenisAksi: "Peningkatan Satwas",
          badgeClass: "peningkatan",
          updatedAt: nowLabel()
        }
      });
    };
  }

  function openPenurunanSatwasModal() {
    openModal(`
      <div class="modal-box">
        <div class="modal-header">
          <h3>Penurunan Satwas <span class="badge tag-gray">Satwas &rarr; Wilker</span></h3>
          <button class="modal-close" id="m-close">&times;</button>
        </div>
        <form class="modal-body" id="form-dn-sw">
          <div class="field">
            <label>Cari Satuan Pengawasan <span class="req">*</span></label>
            <select name="satwasAsal">
              ${state.satwas.filter(s => s.aktif).map(s => `<option value="${esc(s.nama)}">${esc(s.nama)}</option>`).join("")}
            </select>
          </div>
          <div class="form-grid-2">
            <div class="field"><label>Nama Wilker <span class="req">*</span></label><input name="nama" placeholder="Contoh: Wilker Pandeglang" /></div>
            <div class="field">
              <label>Unit Kerja <span class="req">*</span></label>
              <select name="unitInduk">
                ${state.unitKerja.filter(u => u.aktif && u.kategori === "UPT").map(u => `<option value="${esc(u.nama.toUpperCase())}">${esc(u.nama)}</option>`).join("")}
              </select>
            </div>
          </div>
          <div class="form-grid-2">
            <div class="field">
              <label>Satuan Pengawasan <span class="req">*</span></label>
              <select name="satwasInduk">
                ${state.satwas.filter(s => s.aktif).map(s => `<option value="${esc(s.nama)}">${esc(s.nama)}</option>`).join("")}
              </select>
            </div>
            <div class="field"><label>Kelas Unit <span class="req">*</span></label><select name="kelasUnit"><option>Wilayah Kerja</option></select></div>
          </div>
        </form>
        <div class="modal-footer">
          <button class="btn-outline" id="m-cancel">Batal</button>
          <button class="btn-primary" id="m-submit">Simpan ke Draft</button>
        </div>
      </div>
    `, 1);
    $("#m-close").onclick = () => closeModal(1);
    $("#m-cancel").onclick = () => closeModal(1);
    $("#m-submit").onclick = () => {
      const fd = new FormData($("#form-dn-sw"));
      openConfirmSaveToDraftModal({
        tab: "satwas",
        entry: {
          id: "dr-" + Date.now(),
          nama: (fd.get("nama") || "").trim() || `Wilker Baru (dari ${fd.get("satwasAsal")})`,
          unitInduk: fd.get("unitInduk"),
          kelasUnit: "Wilayah Kerja",
          jenisAksi: "Penurunan Satwas",
          badgeClass: "penurunan",
          updatedAt: nowLabel()
        }
      });
    };
  }

  function openAddSubUnitModal(kind) {
    const isSatwas = kind === "satwas";
    openModal(`
      <div class="modal-box">
        <div class="modal-header">
          <h3>Penambahan ${isSatwas ? "Satwas" : "Wilayah Kerja"} Baru</h3>
          <button class="modal-close" id="m-close">&times;</button>
        </div>
        <form class="modal-body" id="form-add-sub">
          <div class="section-heading"><span class="title">Data ${isSatwas ? "Satwas" : "Wilayah Kerja"}</span></div>
          <div class="form-grid-2">
            <div class="field"><label>Nama ${isSatwas ? "Satwas" : "Wilker"} <span class="req">*</span></label><input name="nama" placeholder="Masukkan nama..." /></div>
            <div class="field">
              <label>Unit Kerja Induk <span class="req">*</span></label>
              <select name="unitInduk">
                ${state.unitKerja.filter(u => u.aktif && u.kategori === "UPT").map(u => `<option value="${esc(u.nama.toUpperCase())}">${esc(u.nama)}</option>`).join("")}
              </select>
            </div>
          </div>
          ${!isSatwas ? `
            <div class="field">
              <label>Satuan Pengawasan Induk <span class="req">*</span></label>
              <select name="satwasInduk">
                ${state.satwas.filter(s => s.aktif).map(s => `<option value="${esc(s.nama)}">${esc(s.nama)}</option>`).join("")}
              </select>
            </div>
          ` : ""}
          ${renderInformasiUmumFields({})}
        </form>
        <div class="modal-footer">
          <button class="btn-outline" id="m-cancel">Batal</button>
          <button class="btn-primary" id="m-submit">Simpan ke Draft</button>
        </div>
      </div>
    `, 1);
    $("#m-close").onclick = () => closeModal(1);
    $("#m-cancel").onclick = () => closeModal(1);
    $("#m-submit").onclick = () => {
      const fd = new FormData($("#form-add-sub"));
      openConfirmSaveToDraftModal({
        tab: kind,
        entry: {
          id: "dr-" + Date.now(),
          nama: (fd.get("nama") || "").trim() || (isSatwas ? "Satwas Baru" : "Wilker Baru"),
          unitInduk: fd.get("unitInduk"),
          unitKerja: fd.get("unitInduk"),
          satwas: fd.get("satwasInduk") || "-",
          kelasUnit: isSatwas ? "Satuan Pengawasan" : "Wilayah Kerja",
          jenisAksi: isSatwas ? "Penambahan Satwas" : "Penambahan Wilker",
          badgeClass: "penambahan",
          updatedAt: nowLabel()
        }
      });
    };
  }

  // ======================== CONFIRMATION MODALS ========================
  function openConfirmSaveToDraftModal({ tab, entry }) {
    openModal(`
      <div class="modal-box compact">
        <div class="modal-header">
          <h3>Konfirmasi Simpan ke Draft</h3>
          <button class="modal-close" id="c-close">&times;</button>
        </div>
        <div class="modal-body">
          <p style="font-weight:500;">Apakah Anda yakin ingin menyimpan pengajuan <strong>${esc(entry.jenisAksi)}</strong> ini ke Draft?</p>
          <div class="alert-box blue">
            Data belum langsung mengubah transaksi aktif. Pengajuan akan masuk ke <strong>Tab Draft</strong> terlebih dahulu; saat di-Publish, nomenklatur lama otomatis diduplikasi menjadi Tidak Aktif.
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-outline" id="c-cancel">Batal</button>
          <button class="btn-primary" id="c-ok">Ya, Simpan ke Draft</button>
        </div>
      </div>
    `, 2);
    $("#c-close", $("#modal-layer-2")).onclick = () => closeModal(2);
    $("#c-cancel", $("#modal-layer-2")).onclick = () => closeModal(2);
    $("#c-ok", $("#modal-layer-2")).onclick = () => {
      state.drafts[tab].unshift(entry);
      state.draftSelectedIds.add(entry.id);
      state.selectedIds.clear();
      state.mainTab = "draft";
      state.draftSubTab = tab;
      closeAllModals();
      render();
      showToast(`Pengajuan "${entry.jenisAksi}" berhasil masuk ke Tab Draft.`, "success");
    };
  }

  function openConfirmToggleStatusModal(kind, id) {
    const list = kind === "unit" ? state.unitKerja : kind === "satwas" ? state.satwas : state.wilker;
    const rec = list.find(x => x.id === id);
    if (!rec) return;
    const willDeactivate = rec.aktif;
    const labelEntity = kind === "unit" ? "Unit Kerja" : kind === "satwas" ? "Satwas" : "Wilker";
    const aksiLabel = `${willDeactivate ? "Nonaktifkan" : "Aktifkan"} ${labelEntity}`;

    openModal(`
      <div class="modal-box compact">
        <div class="modal-header">
          <h3>Konfirmasi Perubahan Status Unit</h3>
          <button class="modal-close" id="c-close">&times;</button>
        </div>
        <div class="modal-body">
          <p style="font-weight:500;">Apakah Anda yakin ingin <strong>${willDeactivate ? "menonaktifkan" : "mengaktifkan kembali"}</strong> <em>${esc(rec.nama)}</em>?</p>
          <div class="alert-box ${willDeactivate ? "amber" : "blue"}">
            Perubahan status tidak langsung mengubah data transaksi. Data akan masuk ke <strong>Tab Draft</strong> sebagai <strong>${esc(aksiLabel)}</strong> terlebih dahulu sebelum di-publish.
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-outline" id="c-cancel">Batal</button>
          <button class="${willDeactivate ? "btn-danger" : "btn-primary"}" id="c-ok">Simpan ke Draft</button>
        </div>
      </div>
    `, 2);

    $("#c-close", $("#modal-layer-2")).onclick = () => closeModal(2);
    $("#c-cancel", $("#modal-layer-2")).onclick = () => closeModal(2);
    $("#c-ok", $("#modal-layer-2")).onclick = () => {
      const entry = {
        id: "dr-" + Date.now(),
        nama: rec.nama,
        akronim: rec.akronim || "-",
        unitInduk: rec.unitKerja || "-",
        unitKerja: rec.unitKerja || "-",
        satwas: rec.satwas || "-",
        kelasUnit: rec.kelasUnit || "-",
        jenisAksi: aksiLabel,
        badgeClass: willDeactivate ? "nonaktif" : "aktif-aksi",
        updatedAt: nowLabel(),
        targetId: rec.id,
        payload: { action: "TOGGLE_STATUS", nextStatus: !willDeactivate }
      };
      state.drafts[kind].unshift(entry);
      state.draftSelectedIds.add(entry.id);
      state.mainTab = "draft";
      state.draftSubTab = kind;
      closeModal(2);
      render();
      showToast(`"${aksiLabel}" untuk ${rec.nama} masuk ke Tab Draft.`, "success");
    };
  }

  function openConfirmDeleteDraftModal(draftId) {
    openModal(`
      <div class="modal-box compact">
        <div class="modal-header">
          <h3>Konfirmasi Hapus Data Draft</h3>
          <button class="modal-close" id="c-close">&times;</button>
        </div>
        <div class="modal-body">
          <p style="font-weight:500;">Apakah Anda yakin ingin menghapus data draft ini?</p>
          <div class="alert-box red">
            Peringatan: Data perubahan pada Draft ini akan dihapus secara permanen dan tidak dapat dikembalikan. Penghapusan ini tidak memengaruhi data aktif yang sudah berlaku.
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-outline" id="c-cancel">Batal</button>
          <button class="btn-danger" id="c-ok">Ya, Hapus Draft</button>
        </div>
      </div>
    `, 2);
    $("#c-close", $("#modal-layer-2")).onclick = () => closeModal(2);
    $("#c-cancel", $("#modal-layer-2")).onclick = () => closeModal(2);
    $("#c-ok", $("#modal-layer-2")).onclick = () => {
      state.drafts[state.draftSubTab] = state.drafts[state.draftSubTab].filter(d => d.id !== draftId);
      state.draftSelectedIds.delete(draftId);
      closeModal(2);
      render();
      showToast("Data draft berhasil dihapus.", "success");
    };
  }

  function openConfirmPublishModal(draftIds) {
    openModal(`
      <div class="modal-box compact">
        <div class="modal-header">
          <h3>Konfirmasi Publish Data Draft</h3>
          <button class="modal-close" id="c-close">&times;</button>
        </div>
        <div class="modal-body">
          <p style="font-weight:500;">Anda akan mem-publish <strong>${draftIds.length} data draft</strong> ke seluruh menu dan modul terkait (Pegawai, Kewenangan, Area Pengawasan, dll.).</p>
          <div class="alert-box blue">
            Data nomenklatur lama otomatis <strong>diduplikasi menjadi Tidak Aktif</strong>, data baru menjadi <strong>Aktif</strong>, dan tercatat pada <strong>Riwayat</strong>.
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-outline" id="c-cancel">Batal</button>
          <button class="btn-primary" id="c-ok">Ya, Publish Sekarang</button>
        </div>
      </div>
    `, 2);

    $("#c-close", $("#modal-layer-2")).onclick = () => closeModal(2);
    $("#c-cancel", $("#modal-layer-2")).onclick = () => closeModal(2);
    $("#c-ok", $("#modal-layer-2")).onclick = () => {
      const sub = state.draftSubTab;
      const toApply = state.drafts[sub].filter(d => draftIds.includes(d.id));

      // Execute LIVE duplication & status updates on unitKerja/satwas/wilker!
      toApply.forEach(d => {
        if (sub === "unit" && d.payload) {
          if (d.payload.action === "TOGGLE_STATUS" && d.targetId) {
            const target = state.unitKerja.find(u => u.id === d.targetId);
            if (target) target.aktif = d.payload.nextStatus;
          } else if (d.payload.action === "PERUBAHAN" && d.targetId && d.payload.newName) {
            const oldRec = state.unitKerja.find(u => u.id === d.targetId);
            if (oldRec) {
              oldRec.aktif = false;
              oldRec.replacedBy = d.payload.newName;
              const newRec = {
                ...oldRec,
                id: "upt-pub-" + Date.now(),
                nama: d.payload.newName,
                kelasUnit: d.payload.newClass || oldRec.kelasUnit,
                aktif: true,
                prevName: oldRec.nama,
                replacedBy: null
              };
              state.unitKerja.unshift(newRec);
              state.riwayatJakarta.nomenklatur.unshift({
                title: newRec.nama,
                status: "Aktif",
                tag: "Perubahan Unit Kerja",
                tagType: "tag-blue",
                tanggalPenetapan: "07 Desember 2026",
                nomorPenetapan: "Permen KP Nomor 19 Tahun 2026",
                penerbit: "KEMENTERIAN KELAUTAN DAN PERIKANAN",
                berkasKey: "permen-19-2026"
              });
            }
          } else if (d.payload.action === "PENAMBAHAN") {
            state.unitKerja.unshift({
              id: "upt-add-" + Date.now(),
              nama: d.nama,
              akronim: d.akronim || "UPT-NEW",
              kodeSatker: "000021",
              kategori: d.payload.kategori || "UPT",
              jenisUnit: d.payload.kategori === "Pusat" ? "Eselon II" : "Pangkalan",
              kelasUnit: d.kelasUnit || "-",
              provinsi: d.payload.provinsi || "KALIMANTAN TIMUR",
              aktif: true
            });
          }
        } else if ((sub === "satwas" || sub === "wilker") && d.payload?.action === "TOGGLE_STATUS" && d.targetId) {
          const list = sub === "satwas" ? state.satwas : state.wilker;
          const target = list.find(x => x.id === d.targetId);
          if (target) target.aktif = d.payload.nextStatus;
        }
      });

      state.drafts[sub] = state.drafts[sub].filter(d => !draftIds.includes(d.id));
      draftIds.forEach(id => state.draftSelectedIds.delete(id));
      state.mainTab = sub === "unit" ? "unit" : "subunit";
      if (sub !== "unit") state.subUnitTab = sub;
      closeModal(2);
      render();
      showToast(`${toApply.length} data Draft berhasil di-publish ke seluruh menu dan modul.`, "success");
    };
  }

  // ======================== MODAL 8: RIWAYAT OPSI A (2 TAB + VERTICAL TIMELINE) ========================
  function openRiwayatModal(activeTab = "nomenklatur") {
    const itemsNom = state.riwayatJakarta.nomenklatur;
    const itemsInfo = state.riwayatJakarta.informasiUmum;

    const bodyHtml = activeTab === "nomenklatur"
      ? `<div class="timeline">${itemsNom.map((it, idx) => `
          <div class="timeline-item">
            <div class="timeline-rail">
              <span class="timeline-dot ${idx === 0 ? "latest" : ""}"></span>
              ${idx < itemsNom.length - 1 ? `<span class="timeline-line"></span>` : ""}
            </div>
            <div class="timeline-content">
              <div class="timeline-title-row">
                <span class="timeline-title">${esc(it.title)}</span>
                <span class="badge ${it.status === "Aktif" ? "aktif" : "tidak-aktif"}">${esc(it.status)}</span>
                <span class="badge ${esc(it.tagType)}">${esc(it.tag)}</span>
              </div>
              <div class="timeline-meta">Tanggal Penetapan: ${esc(it.tanggalPenetapan)}</div>
              <div class="timeline-meta">Nomor Penetapan: ${esc(it.nomorPenetapan)}</div>
              <div class="timeline-meta muted">Penerbit: ${esc(it.penerbit)}</div>
              ${it.berkasKey ? `<button class="link-berkas" data-open-berkas="${it.berkasKey}">Lihat Berkas</button>` : ""}
            </div>
          </div>
        `).join("")}</div>`
      : `<div class="timeline">${itemsInfo.map((it, idx) => `
          <div class="timeline-item">
            <div class="timeline-rail">
              <span class="timeline-dot ${idx === 0 ? "latest" : ""}"></span>
              ${idx < itemsInfo.length - 1 ? `<span class="timeline-line"></span>` : ""}
            </div>
            <div class="timeline-content">
              <div class="timeline-title-row">
                <span class="timeline-title">${esc(it.title)}</span>
                <span class="badge ${esc(it.tagType)}">${esc(it.tag)}</span>
              </div>
              <div class="timeline-meta">${esc(it.meta1)}</div>
              <div class="timeline-meta muted">${esc(it.meta2)}</div>
              ${it.berkasKey ? `<button class="link-berkas" data-open-berkas="${it.berkasKey}">Lihat Berkas</button>` : ""}
            </div>
          </div>
        `).join("")}</div>`;

    openModal(`
      <div class="modal-box wide">
        <div class="modal-header" style="border-bottom:none;padding-bottom:8px;">
          <h3>Riwayat Unit Kerja (Contoh: UPT Jakarta)</h3>
          <button class="modal-close" id="m-close">&times;</button>
        </div>
        <div class="modal-tabs">
          <button class="modal-tab-btn ${activeTab === "nomenklatur" ? "active" : ""}" data-riw-tab="nomenklatur">Riwayat Nomenklatur &amp; Status</button>
          <button class="modal-tab-btn ${activeTab === "info" ? "active" : ""}" data-riw-tab="info">Riwayat Informasi Umum</button>
        </div>
        <div class="modal-body">${bodyHtml}</div>
        <div class="modal-footer">
          <button class="btn-outline" id="m-tutup">Tutup</button>
        </div>
      </div>
    `, 1);

    $("#m-close").onclick = () => closeModal(1);
    $("#m-tutup").onclick = () => closeModal(1);
    $$("[data-riw-tab]").forEach(b => {
      b.onclick = () => openRiwayatModal(b.dataset.riwTab);
    });
    $$("[data-open-berkas]").forEach(b => {
      b.onclick = () => openBerkasPreviewModal(b.dataset.openBerkas);
    });
  }

  function openBerkasPreviewModal(key) {
    const b = state.berkasCatalog[key] || state.berkasCatalog["permen-19-2026"];
    openModal(`
      <div class="modal-box compact">
        <div class="modal-header">
          <h3>${esc(b.title)}</h3>
          <button class="modal-close" id="b-close">&times;</button>
        </div>
        <div class="modal-body">
          <div style="background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:14px 16px;display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:13px;color:#111827;">${esc(b.fileName)}</strong>
              <span class="badge ${b.isOld ? "tag-gray" : "tag-blue"}">${esc(b.status)}</span>
            </div>
            <div style="font-size:12px;color:#475569;"><strong>Nomor Penetapan:</strong> ${esc(b.nomor)}</div>
            <div style="font-size:12px;color:#475569;"><strong>Tanggal Penetapan:</strong> ${esc(b.tanggal)}</div>
            <div style="font-size:12px;color:#64748B;margin-top:4px;">${esc(b.deskripsi)}</div>
          </div>
        </div>
        <div class="modal-footer">
          <button class="btn-outline" id="b-tutup">Tutup</button>
        </div>
      </div>
    `, 2);
    $("#b-close", $("#modal-layer-2")).onclick = () => closeModal(2);
    $("#b-tutup", $("#modal-layer-2")).onclick = () => closeModal(2);
  }

  // ======================== SIDEBAR SUBMENUS (DOK & AREA PENGAWASAN) ========================
  function renderDokUnitKerja() {
    return `
      <div class="breadcrumb"><span>Dashboard</span><span>&rsaquo;</span><span>Master Data</span><span>&rsaquo;</span><span class="current">Dok Unit Kerja</span></div>
      <div class="action-strip">
        <div class="info-banner neutral">Submenu <strong>Dok Unit Kerja</strong> (Baseline Fix &mdash; selaras navigasi dengan update Unit Kerja 05/12/2026).</div>
      </div>
      <div class="table-card">
        <table class="data-table">
          <thead><tr><th>Nomor Dokumen</th><th>Perihal</th><th>Tanggal Penetapan</th><th>Status</th></tr></thead>
          <tbody>
            <tr>
              <td><strong>Permen KP Nomor 19 Tahun 2026</strong></td>
              <td>Organisasi dan Tata Kerja UPT Pangkalan PSDKP</td>
              <td>11 November 2026</td>
              <td><span class="badge aktif">Berlaku</span></td>
            </tr>
            <tr>
              <td><strong>Permen KP Nomor 18 Tahun 2026</strong></td>
              <td>Kriteria Klasifikasi UPT Pangkalan PSDKP</td>
              <td>11 November 2026</td>
              <td><span class="badge aktif">Berlaku</span></td>
            </tr>
            <tr class="row-inactive">
              <td>Permen KP Nomor 69/PERMEN-KP/2020</td>
              <td>Organisasi dan Tata Kerja UPT PSDKP (Dicabut oleh Permen KP 19/2026)</td>
              <td>15 Desember 2020</td>
              <td><span class="badge tidak-aktif">Dicabut</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  function renderAreaPengawasan() {
    return `
      <div class="breadcrumb"><span>Dashboard</span><span>&rsaquo;</span><span>Master Data</span><span>&rsaquo;</span><span class="current">Area Pengawasan</span></div>
      <div class="action-strip">
        <div class="info-banner neutral">Submenu <strong>Area Pengawasan</strong> (Baseline Fix &mdash; menjadi referensi pola ceklis multi-select pada Perubahan Unit Kerja).</div>
      </div>
      <div class="table-card">
        <table class="data-table">
          <thead><tr><th>Provinsi</th><th>Kabupaten / Kota</th><th>Unit Kerja Pengawas</th><th>Satwas</th></tr></thead>
          <tbody>
            <tr><td>DKI JAKARTA</td><td>Kota Jakarta Utara</td><td>Pangkalan PSDKP Kelas I Jakarta</td><td>-</td></tr>
            <tr><td>BANTEN</td><td>Kab. Pandeglang</td><td>Pangkalan PSDKP Kelas I Jakarta</td><td>Satuan Pengawasan SDKP Pandeglang</td></tr>
            <tr><td>JAWA TENGAH</td><td>Kota Tegal</td><td>Pangkalan PSDKP Kelas I Jakarta</td><td>Satuan Pengawasan SDKP Tegal</td></tr>
          </tbody>
        </table>
      </div>
    `;
  }

  // Initial Boot
  updateProfileHeader();
  render();
})();
