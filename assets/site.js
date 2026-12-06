(() => {
  "use strict";
  const outlet = document.getElementById("conteudo");
  const book = document.getElementById("orbbi-pages");
  const portable = Boolean(book);
  const pages = portable ? JSON.parse(book.textContent) : null;
  const media = portable ? JSON.parse(document.getElementById("orbbi-media").textContent) : {};
  const homeMarkup = portable ? outlet.innerHTML : "";
  let mountedPage = null;
  const slugOK = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  function routeInfo() {
    if (!portable) return { slug: document.body.dataset.page, params: new URLSearchParams(location.search) };
    if (!location.hash.startsWith("#/")) return { slug: "index", params: new URLSearchParams() };
    const raw = location.hash.slice(2);
    const pivot = raw.indexOf("?");
    const name = (pivot < 0 ? raw : raw.slice(0, pivot)) || "index";
    return {
      slug: Object.hasOwn(pages, name) ? name : "mapa-do-site",
      params: new URLSearchParams(pivot < 0 ? "" : raw.slice(pivot + 1))
    };
  }
  function linkTo(id, query) {
    const base = portable ? "#/" + id : id + ".html";
    return query ? base + "?" + query : base;
  }
  function contactLink(slug) {
    if (slug === "contato") return linkTo("contato");
    const params = new URLSearchParams({ origem: slug });
    const data = outlet.querySelector("[data-contexto]");
    if (data?.dataset.perfil) params.set("perfil", data.dataset.perfil);
    if (data?.dataset.assunto) params.set("assunto", data.dataset.assunto);
    return linkTo("contato", params.toString());
  }
  function paintNavigation(slug, area) {
    document.querySelectorAll("[data-nav]").forEach((a) => {
      if (a.dataset.nav === area) a.setAttribute("aria-current", slug === area ? "page" : "location");
      else a.removeAttribute("aria-current");
    });
    document.querySelectorAll("[data-contact]").forEach((a) => { a.href = contactLink(slug); });
  }
  const menu = document.querySelector(".mobile-menu");
  if (menu) {
    menu.addEventListener("click", (event) => { if (event.target.closest("a")) menu.open = false; });
    document.addEventListener("click", (event) => { if (menu.open && !menu.contains(event.target)) menu.open = false; });
    document.addEventListener("focusin", (event) => { if (menu.open && !menu.contains(event.target)) menu.open = false; });
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); }
    });
    window.matchMedia("(max-width: 57rem)").addEventListener?.("change", () => { menu.open = false; });
  }
  document.querySelector(".skip-link")?.addEventListener("click", (event) => {
    if (portable) { event.preventDefault(); outlet.focus(); }
  });

  function makeId() {
    if (globalThis.crypto?.randomUUID) return crypto.randomUUID();
    if (globalThis.crypto?.getRandomValues) {
      const b = crypto.getRandomValues(new Uint8Array(16));
      return Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
    }
    return Date.now().toString(36) + "-" + Math.random().toString(36).slice(2);
  }
  function endpoint() {
    try {
      const url = new URL(window.ORBBI_CONFIG?.webhookUrl);
      const example = /(^|\.)example\.(com|org|net)$/.test(url.hostname) || url.hostname.endsWith(".example");
      const local = url.protocol === "http:" && ["localhost","127.0.0.1","[::1]"].includes(url.hostname);
      if ((url.protocol !== "https:" && !local) || example || url.username || url.password) return null;
      return url.href;
    } catch { return null; }
  }
  function preselect(select, value) {
    if (value && [...select.options].some((o) => o.value === value)) select.value = value;
  }
  function setupForm(form, route) {
    const e = form.elements;
    const button = form.querySelector("button[type=submit]");
    const status = form.querySelector("[role=status]");
    const origin = route.params.get("origem") || route.slug;
    e.origem.value = slugOK.test(origin) && origin.length <= 72 ? origin : route.slug;
    preselect(e.perfil, route.params.get("perfil"));
    preselect(e.assunto, route.params.get("assunto"));
    button.disabled = false;
    let busy = false;
    let attempt = null;
    let acknowledged = false;
    function note(message, state) {
      status.textContent = message;
      status.dataset.state = state;
    }
    form.addEventListener("input", () => {
      if (busy) return;
      acknowledged = false;
      note("", "");
      button.disabled = false;
      button.textContent = "Enviar briefing";
    });
    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (busy || acknowledged || !form.reportValidity()) return;
      const fields = Object.fromEntries(new FormData(form).entries());
      for (const key of Object.keys(fields)) fields[key] = String(fields[key]).trim();
      for (const key of ["nome", "mensagem"]) {
        if (!fields[key]) {
          e[key].setCustomValidity("Preencha este campo com texto.");
          e[key].reportValidity(); e[key].setCustomValidity(""); return;
        }
      }
      const url = endpoint();
      if (!url) {
        note("O canal de contato ainda está em configuração. Seu briefing continua preenchido.", "erro");
        return;
      }
      const signature = JSON.stringify(fields);
      if (attempt?.signature !== signature) attempt = { signature, id: makeId(), at: new Date().toISOString() };
      const payload = {
        evento: "orbbi.contato", versao: 1, id: attempt.id, criado_em: attempt.at,
        nome: fields.nome, email: fields.email, organizacao: fields.organizacao,
        perfil: fields.perfil, assunto: fields.assunto, mercado: fields.mercado,
        mensagem: fields.mensagem, pagina_origem: fields.origem
      };
      busy = true;
      button.disabled = true;
      button.textContent = "Enviando…";
      form.setAttribute("aria-busy", "true");
      const fieldset = form.querySelector("fieldset");
      fieldset.disabled = true;
      note("Enviando o briefing.", "envio");
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 15000);
      try {
        const response = await fetch(url, {
          method: "POST", mode: "cors", credentials: "omit", referrerPolicy: "no-referrer",
          headers: { "Content-Type": "application/json", "Accept": "application/json, text/plain, */*" },
          body: JSON.stringify(payload), signal: controller.signal, redirect: "error"
        });
        if (!response.ok) {
          note(response.status === 429 ? "O canal está ocupado. Aguarde um momento e tente de novo." : "O destino recusou o envio. Revise os dados ou tente novamente.", "erro");
          return;
        }
        form.reset();
        e.origem.value = payload.pagina_origem;
        attempt = null;
        acknowledged = true;
        note("Briefing enviado. A Orbbi recebeu sua mensagem.", "sucesso");
      } catch {
        note("Não foi possível confirmar o recebimento. Seu briefing foi mantido para uma nova tentativa.", "erro");
      } finally {
        clearTimeout(timer);
        busy = false;
        fieldset.disabled = false;
        form.removeAttribute("aria-busy");
        button.disabled = acknowledged;
        button.textContent = acknowledged ? "Briefing enviado" : "Enviar briefing";
      }
    });
  }
  function setupTabs() {
    const tablist = outlet.querySelector(".view-links");
    if (!tablist) return;
    const tabs = Array.from(tablist.querySelectorAll("[data-panel]"));
    const panels = tabs.map((item) => outlet.querySelector("#" + item.dataset.panel));
    function choose(i) {
      tabs.forEach((tab, index) => {
        const active = i === index;
        tab.setAttribute("aria-selected", String(active)); tab.tabIndex = active ? 0 : -1;
        panels[index].hidden = !active;
      });
    }
    tablist.setAttribute("role", "tablist");
    tabs.forEach((tab,i) => {
      const panel = panels[i];
      tab.setAttribute("role", "tab"); tab.setAttribute("aria-controls", panel.id);
      panel.setAttribute("role", "tabpanel"); panel.setAttribute("aria-labelledby", tab.id); panel.tabIndex = 0;
      tab.addEventListener("click", (event) => { event.preventDefault(); choose(i); });
      tab.addEventListener("keydown", (event) => {
        const next = {ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1," ":i}[event.key];
        if (next === undefined) return;
        event.preventDefault(); choose(next); tabs[next].focus();
      });
    });
    choose(!portable && location.hash === "#exemplo" ? 1 : 0);
  }
  function setupIndex() {
    const filter = outlet.querySelector("#busca-pagina");
    if (!filter) return;
    const result = outlet.querySelector("#total-resultados");
    const flat = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
    filter.addEventListener("input", () => {
      const query = flat(filter.value.trim());
      let count = 0;
      outlet.querySelectorAll("[data-index-group]").forEach((group) => {
        let shown = 0;
        group.querySelectorAll("li").forEach((li) => { li.hidden = !flat(li.textContent).includes(query); if (!li.hidden) shown++; });
        group.hidden = shown === 0; count += shown;
      });
      result.textContent = count === 0 ? "Nenhuma página encontrada." : count + (count === 1 ? " página encontrada." : " páginas encontradas.");
    });
  }
  function mount(initial = false) {
    const route = routeInfo();
    if (portable) {
      if (!initial && !location.hash.startsWith("#/") && mountedPage === "index") return;
      const page = pages[route.slug];
      outlet.innerHTML = route.slug === "index" ? homeMarkup : page.body;
      outlet.querySelectorAll("img[data-orb-media]").forEach((img) => { img.src = media[img.dataset.orbMedia]; });
      document.title = page.title;
      document.querySelector('meta[name="description"]').content = page.description;
      document.body.dataset.page = route.slug;
      document.body.dataset.area = page.area;
      if (!initial) { window.scrollTo({ top: 0, behavior: "instant" }); outlet.focus({ preventScroll: true }); }
    }
    mountedPage = route.slug;
    paintNavigation(route.slug, document.body.dataset.area);
    outlet.querySelectorAll("form[data-webhook]").forEach((form) => setupForm(form, route));
    setupTabs(); setupIndex();
  }
  if (portable) window.addEventListener("hashchange", () => mount());
  mount(true);
})();
