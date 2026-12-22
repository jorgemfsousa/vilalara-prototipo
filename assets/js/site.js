/* =====================================================================
   VILALARA — COMPORTAMENTOS
   Não é preciso mexer aqui para mudar fotos ou textos.
   1. Painel lateral (☰)
   2. Barra das páginas interiores: sempre visível (já não recolhe ao fazer scroll)
   3. Home: categoria visível sublinhada no menu + deslocação das fotos
   ===================================================================== */
(function () {
  "use strict";

  var reduzMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- 0. Botão "Voltar" no cabeçalho das páginas interiores (2026-12-03) ----------
     Pedido dos testes com utilizadores: um botão visível para voltar atrás.
     Se a pessoa veio de outra página do site, volta a essa página;
     se entrou diretamente, sobe para a categoria da página (ou para a home). */
  (function criarVoltar() {
    var cab = document.querySelector("header.cab-interior");
    var menu = cab && cab.querySelector(".botao-menu");
    if (!menu) return;
    var esquerda = document.createElement("div");
    esquerda.className = "cab-esquerda";
    menu.parentNode.insertBefore(esquerda, menu);
    esquerda.appendChild(menu);
    var voltar = document.createElement("button");
    voltar.type = "button";
    voltar.className = "botao-voltar";
    voltar.setAttribute("aria-label", "Voltar à página anterior");
    voltar.innerHTML = '<svg viewBox="0 0 20 12" aria-hidden="true"><path d="M19 6H1.5M6.5 1L1.5 6l5 5" fill="none" stroke="currentColor" stroke-width="1.1"/></svg><span>Voltar</span>';
    esquerda.appendChild(voltar);
    // Voltar sobe um nível na hierarquia do site (nunca segue o histórico do browser):
    // subpágina → página-mãe (último elo do caminho do menu lateral) → … → página principal da categoria → Home
    voltar.addEventListener("click", function () {
      var aqui = location.pathname.split("/").pop() || "index.html";
      var elos = document.querySelectorAll(".painel__caminho a[href]");
      var destino = elos.length ? elos[elos.length - 1].getAttribute("href") : "index.html";
      // páginas do processo de reserva (não estão no menu lateral): voltam ao passo anterior
      if (/^tarifas-/.test(aqui)) destino = "reservas.html";
      else if (/^checkout-/.test(aqui)) destino = aqui.replace(/^checkout-/, "tarifas-");
      else if (aqui === "reserva-restaurante.html") destino = "gastronomia.html";
      else if (aqui === "etiqueta-spa.html") destino = "wellness.html";
      else if (aqui === "experiencia-biologo-astronomia.html") destino = "experiencias.html";
      if (!destino || destino.split("#")[0] === aqui) destino = "index.html";
      location.href = destino;
    });
  })();

  /* ---------- 1. Painel lateral ---------- */
  var painel = document.querySelector(".painel");
  var veu = document.querySelector(".veu-painel");
  var botoesMenu = document.querySelectorAll("[data-abre-painel]");
  var botaoFechar = document.querySelector(".painel__fechar");
  var ultimoFoco = null;

  function abrirPainel() {
    if (!painel) return;
    ultimoFoco = document.activeElement;
    painel.classList.add("aberto");
    document.documentElement.classList.add("painel-aberto");   /* a página encolhe para a área ao lado do menu */
    if (veu) veu.classList.add("visivel");
    painel.removeAttribute("inert");
    botoesMenu.forEach(function (b) { b.setAttribute("aria-expanded", "true"); });
    var primeiro = painel.querySelector("a, button");
    if (primeiro) setTimeout(function () { primeiro.focus({ preventScroll: true }); }, 50);
  }

  function fecharPainel() {
    if (!painel || !painel.classList.contains("aberto")) return;
    painel.classList.remove("aberto");
    document.documentElement.classList.remove("painel-aberto");
    if (veu) veu.classList.remove("visivel");
    painel.setAttribute("inert", "");
    botoesMenu.forEach(function (b) { b.setAttribute("aria-expanded", "false"); });
    if (ultimoFoco) ultimoFoco.focus({ preventScroll: true });
  }

  if (painel) painel.setAttribute("inert", "");
  botoesMenu.forEach(function (b) { b.addEventListener("click", abrirPainel); });
  if (botaoFechar) botaoFechar.addEventListener("click", fecharPainel);
  if (veu) veu.addEventListener("click", fecharPainel);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") fecharPainel(); });

  /* ---------- 1b. Seletor de idioma (só mostra as opções, ainda sem traduções) ---------- */
  document.querySelectorAll(".idioma").forEach(function (seletor) {
    var botao = seletor.querySelector(".idioma__botao");
    var lista = seletor.querySelector(".idioma__lista");
    var atual = seletor.querySelector(".idioma__atual");
    if (!botao || !lista) return;

    function abrir(sim) {
      lista.hidden = !sim;
      botao.setAttribute("aria-expanded", sim ? "true" : "false");
    }
    botao.addEventListener("click", function (e) {
      e.stopPropagation();
      abrir(lista.hidden);
    });
    lista.querySelectorAll("button").forEach(function (opcao) {
      opcao.addEventListener("click", function () {
        lista.querySelectorAll("button").forEach(function (b) { b.removeAttribute("aria-current"); });
        opcao.setAttribute("aria-current", "true");
        if (atual) atual.textContent = opcao.textContent;
        abrir(false);
        botao.focus();
      });
    });
    document.addEventListener("click", function (e) { if (!seletor.contains(e.target)) abrir(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !lista.hidden) { abrir(false); botao.focus(); } });
  });

  /* ---------- 2. Barra interior: sempre visível ----------
     (2026-12-03, testes com utilizadores) Deixou de recolher ao fazer scroll:
     a barra fica sempre presente no topo. */
  var barra = document.querySelector(".cab-interior:not(.cab-transicao)");

  /* ---------- 2b. Barra: a cor adapta-se ao que está por baixo ----------
     Por cima de fotografias ou fundos escuros/coloridos: branca.
     Por cima de fundos brancos/claros: escura (para se ver sempre). */
  if (barra) {
    var ultimaCor = "";
    function corPorBaixo(x, y) {
      var pilha = document.elementsFromPoint(x, y);
      for (var k = 0; k < pilha.length; k++) {
        var el = pilha[k];
        if (barra.contains(el) || el.closest(".painel, .veu-painel, .zoom-foto, .palavra-voadora")) continue;
        for (var e = el; e && e !== document.documentElement; e = e.parentElement) {
          if (/^(IMG|VIDEO|PICTURE|CANVAS|IFRAME)$/.test(e.tagName)) return "foto";
          var cs = getComputedStyle(e);
          if (cs.backgroundImage && cs.backgroundImage !== "none") return "foto";
          var m = cs.backgroundColor.match(/[\d.]+/g);
          if (m && (m.length < 4 || parseFloat(m[3]) > 0.5)) {
            var lum = (0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]) / 255;
            return lum > 0.6 ? "claro" : "escuro";
          }
        }
        return "claro";   // nada pintado: fundo da página (branco)
      }
      return "claro";
    }
    /* Leitura (2026-12-22): sobre a fotografia do topo a barra é branca, com um véu por trás;
       fora dela ganha fundo sólido e todos os elementos ficam de uma só cor.
       "" = topo de uma página sem fotografia (ou Descobrir hotel): continua a ver a cor por baixo. */
    var heroTopo = document.querySelector("main .slide.landing, main .tarifas-topo");
    var semSolida = !!document.querySelector(".explorar");
    function estadoBarra() {
      if (semSolida) return "";
      if (!heroTopo) return window.scrollY > 8 ? "solida" : "";
      var y = Math.max(4, Math.min(barra.offsetHeight / 2, window.innerHeight - 1));
      var w = document.documentElement.clientWidth, n = 0, k = 0;
      [0.05, 0.25, 0.5, 0.75, 0.95].forEach(function (f) {
        var pilha = document.elementsFromPoint(w * f, y);
        for (var i = 0; i < pilha.length; i++) {
          var el = pilha[i];
          if (barra.contains(el) || !el.closest("main, footer")) continue;   /* só conta o conteúdo da página (não o aviso de cookies, o menu lateral, etc.) */
          n++; if (heroTopo.contains(el)) k++;
          return;
        }
      });
      return n && k * 2 > n ? "foto" : "solida";
    }
    function corDaBarra() {
      if (painel && painel.classList.contains("aberto") && !document.documentElement.classList.contains("menu-fixo")) return;   /* com o menu fixo (Descobrir hotel) a barra continua a ver a cor por baixo */
      var estado = estadoBarra();
      barra.classList.toggle("cab--sobre-foto", estado === "foto");
      barra.classList.toggle("cab--solida", estado === "solida");
      if (estado) {
        ultimaCor = "";
        barra.classList.toggle("cab--claro", estado === "foto");
        barra.classList.remove("cab--escuro");
        partes.forEach(function (p) { p.classList.remove("parte--escuro", "parte--claro"); });
        return;
      }
      var y = Math.max(4, Math.min(barra.offsetHeight / 2, window.innerHeight - 1));
      var w = document.documentElement.clientWidth, claros = 0, n = 0;
      [0.05, 0.25, 0.5, 0.75, 0.95].forEach(function (f) { n++; if (corPorBaixo(w * f, y) === "claro") claros++; });
      var cor = claros * 2 > n ? "escuro" : "claro";   // a maioria do fundo é clara → texto escuro
      if (cor !== ultimaCor) {
        ultimaCor = cor;
        barra.classList.toggle("cab--escuro", cor === "escuro");
        barra.classList.toggle("cab--claro", cor === "claro");
      }
      // Cada elemento da barra (☰, logo, PT, Reservar) vê o que tem por baixo dele:
      // numa zona mista uns ficam brancos e outros escuros (pedido de 2026-11-22)
      partes.forEach(function (p) {
        var r = p.getBoundingClientRect();
        if (!r.width) return;
        var cy = Math.max(2, Math.min(r.top + r.height / 2, window.innerHeight - 1)), c = 0, t = 0;
        [0.1, 0.5, 0.9].forEach(function (f) { t++; if (corPorBaixo(r.left + r.width * f, cy) === "claro") c++; });
        var corP = c * 2 > t ? "escuro" : "claro";
        p.classList.toggle("parte--escuro", corP === "escuro");
        p.classList.toggle("parte--claro", corP === "claro");
      });
    }
    var partes = Array.prototype.slice.call(barra.querySelectorAll(".botao-menu, .botao-voltar, .cab-interior__monograma, .idioma__botao, .cab-acoes > .botao-link"));
    var pedidoCor = false;
    window.addEventListener("scroll", function () {
      if (pedidoCor) return; pedidoCor = true;
      // (2026-12-22) uma leitura a cada 80 ms chega: a leitura obriga o browser a medir a página e, feita
      // a cada fotograma, fazia o scroll engasgar
      setTimeout(function () { requestAnimationFrame(function () { corDaBarra(); pedidoCor = false; }); }, 80);
    }, { passive: true });
    window.addEventListener("resize", corDaBarra);
    window.addEventListener("load", corDaBarra);
    setTimeout(corDaBarra, 300);
    corDaBarra();
  }

  /* Homepage (Leitura, 2026-12-22): fora do vídeo (ao chegar ao rodapé) o cabeçalho passa a sólido */
  var cabHome = document.querySelector(".cab-home"), slideHome = document.getElementById("home");
  if (cabHome && slideHome) {
    var estadoHome = function () { cabHome.classList.toggle("cab--solida", slideHome.getBoundingClientRect().bottom < cabHome.offsetHeight * 0.75); };
    window.addEventListener("scroll", estadoHome, { passive: true });
    window.addEventListener("resize", estadoHome);
    estadoHome();
  }

  /* Reservas: os separadores filtram os alojamentos (Todos / Suítes / Residências / Pacotes) */
  document.querySelectorAll("[data-filtro]").forEach(function (botao) {
    botao.addEventListener("click", function () {
      var f = botao.getAttribute("data-filtro");
      botao.closest("ul").querySelectorAll("[data-filtro]").forEach(function (b) {
        if (b === botao) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
      });
      document.querySelectorAll(".quarto[data-tipo]").forEach(function (q) {
        q.hidden = f === "todos" ? q.getAttribute("data-tipo") === "pacotes" : q.getAttribute("data-tipo") !== f;
      });
      marcaSozinho();
    });
  });
  // Por defeito, "Todos os quartos" mostra suítes e residências (os pacotes têm o seu separador)
  document.querySelectorAll('.quarto[data-tipo="pacotes"]').forEach(function (q) { q.hidden = true; });
  // Grelha de 3 colunas: se o último alojamento visível ficar sozinho na fila, ocupa a fila toda (versão horizontal)
  function marcaSozinho() {
    var vis = Array.prototype.filter.call(document.querySelectorAll(".quarto[data-tipo]"), function (q) { q.classList.remove("quarto--sozinho"); return !q.hidden; });
    if (vis.length % 3 === 1 && vis.length > 1) vis[vis.length - 1].classList.add("quarto--sozinho");
  }
  marcaSozinho();

  /* Menu lateral: botões + / − abrem e fecham os submenus.
     Ao abrir um submenu, os outros do mesmo nível que estavam abertos recolhem
     (só fica aberto um ramo de cada vez). */
  function mostrarSub(botao, abrir) {
    var sub = document.getElementById(botao.getAttribute("aria-controls"));
    botao.setAttribute("aria-expanded", abrir ? "true" : "false");
    if (sub) sub.hidden = !abrir;
  }
  document.querySelectorAll(".painel__abre").forEach(function (botao) {
    botao.addEventListener("click", function () {
      var abrir = botao.getAttribute("aria-expanded") !== "true";
      if (abrir) {
        var item = botao.closest("li");
        var lista = item && item.parentElement;
        if (lista) Array.prototype.forEach.call(lista.children, function (irmao) {
          if (irmao === item) return;
          var b = irmao.querySelector(":scope > .painel__linha > .painel__abre");
          if (b && b.getAttribute("aria-expanded") === "true") mostrarSub(b, false);
        });
      }
      mostrarSub(botao, abrir);
    });
  });

  /* Página interior de exemplo: mostra a categoria que veio no link (#suites, ...) */
  var nomeCategoria = document.querySelector("[data-nome-categoria]");
  function mostrarCategoria() {
    var id = (location.hash || "").replace("#", "");
    var ligacao = id && painel.querySelector('a[data-categoria="' + id + '"]');
    if (!ligacao) return;
    painel.querySelectorAll('a[aria-current]').forEach(function (a) { a.removeAttribute("aria-current"); });
    ligacao.setAttribute("aria-current", "page");
    nomeCategoria.textContent = ligacao.textContent;
    document.title = ligacao.textContent.trim() + " · Vilalara";
  }
  if (nomeCategoria && painel) {
    mostrarCategoria();
    window.addEventListener("hashchange", function () {
      mostrarCategoria();
      fecharPainel();
      window.scrollTo(0, 0);
    });
  }

  /* ---------- 2b. Landing: barra transparente enquanto a foto está no ecrã ---------- */
  var heroLanding = document.querySelector(".landing");
  if (barra && heroLanding && barra.hasAttribute("data-sobre-foto")) {
    var atualizarBarra = function () {
      var fundoHero = heroLanding.getBoundingClientRect().bottom;
      barra.classList.toggle("cab-interior--sobre-foto", fundoHero > barra.offsetHeight + 4);
    };
    window.addEventListener("scroll", atualizarBarra, { passive: true });
    window.addEventListener("resize", atualizarBarra);
    atualizarBarra();
  }

  /* ---------- 2c. Linha do tempo (bloco fixo; scroll ou clique no ano) ---------- */
  document.querySelectorAll(".linha-tempo").forEach(function (lt) {
    var anos = Array.prototype.slice.call(lt.querySelectorAll(".lt-ano"));
    var itens = Array.prototype.slice.call(lt.querySelectorAll(".lt-roda li"));
    var n = anos.length;
    if (!n) return;
    lt.style.setProperty("--n", n);
    var atual = -1;
    var empilhado = window.matchMedia("(max-width: 900px)");
    empilhado.addEventListener("change", function () { atual = -1; lerScroll(); });

    function ativar(i) {
      if (i === atual) return;
      atual = i;
      lt.style.setProperty("--i", i);
      anos.forEach(function (a, k) {
        a.classList.toggle("ativo", k === i);
        a.classList.toggle("passado", k < i);
        // no telemóvel todos os anos estão à vista (uns por baixo dos outros)
        a.setAttribute("aria-hidden", k === i || empilhado.matches ? "false" : "true");
      });
      itens.forEach(function (li, k) {
        li.classList.toggle("ativo", k === i);
        li.classList.toggle("longe", Math.abs(k - i) >= 3);
        var b = li.querySelector("button");
        if (b) { if (k === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); }
      });
    }

    function percurso() { return lt.offsetHeight - window.innerHeight; }

    function lerScroll() {
      var p = -lt.getBoundingClientRect().top / Math.max(1, percurso());
      ativar(Math.min(n - 1, Math.max(0, Math.floor(p * n))));
    }

    var pedidoLt = false;
    window.addEventListener("scroll", function () {
      if (pedidoLt) return;
      pedidoLt = true;
      requestAnimationFrame(function () { lerScroll(); pedidoLt = false; });
    }, { passive: true });
    window.addEventListener("resize", lerScroll);
    lerScroll();

    // Clique num ano → leva o scroll até esse ano
    lt.querySelectorAll("[data-ir-ano]").forEach(function (b) {
      b.addEventListener("click", function () {
        var k = parseInt(b.getAttribute("data-ir-ano"), 10);
        var topo = lt.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: topo + ((k + 0.5) / n) * percurso(), behavior: reduzMovimento ? "auto" : "smooth" });
      });
    });
  });

  /* ---------- 2d. Tipologias (bloco fixo com deslocação lateral) ---------- */
  document.querySelectorAll(".tipologias").forEach(function (bloco) {
    var pista = bloco.querySelector(".tipologias__pista");
    var tipos = Array.prototype.slice.call(bloco.querySelectorAll(".tipo"));
    var botoes = Array.prototype.slice.call(bloco.querySelectorAll("[data-ir-tipo]"));
    var n = tipos.length;
    if (!pista || !n) return;
    bloco.style.setProperty("--n", n);
    var atual = -1;
    // (2026-12-22) as fotos dos outros separadores só carregavam quando entravam no ecrã, e a troca engasgava:
    // carregam todas assim que o bloco se aproxima, e ficam já prontas a desenhar
    if ("IntersectionObserver" in window) {
      var obsFotos = new IntersectionObserver(function (es) {
        if (!es.some(function (x) { return x.isIntersecting; })) return;
        obsFotos.disconnect();
        bloco.querySelectorAll("img").forEach(function (im) {
          im.loading = "eager";
          if (im.decode) im.decode().catch(function () {});
        });
      }, { rootMargin: "100% 0px" });
      obsFotos.observe(bloco);
    }

    function percurso() { return Math.max(1, bloco.offsetHeight - window.innerHeight); }

    // Cada tipologia fica parada um pouco antes de deslizar para a seguinte
    function suavizar(x) {
      var seg = Math.floor(x), f = x - seg;
      var t = Math.min(1, Math.max(0, (f - 0.12) / 0.76));   // pausa curta (era 35%: a página descia sem nada mexer)
      t = t * t * (3 - 2 * t);
      return seg + t;
    }

    function ativar(i) {
      if (i === atual) return;
      atual = i;
      botoes.forEach(function (b, k) {
        if (k === i) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current");
      });
      tipos.forEach(function (t, k) { t.setAttribute("aria-hidden", k === i ? "false" : "true"); });
      // Se os nomes não couberem numa linha, centra o ativo SÓ dentro da lista
      // (scrollIntoView mexia também no scroll da página e prendia-a).
      var b = botoes[i];
      var lista = b && b.closest(".separadores");
      if (lista && lista.scrollWidth > lista.clientWidth) {
        var alvo = b.offsetLeft - (lista.clientWidth - b.offsetWidth) / 2;
        lista.scrollTo({ left: alvo, behavior: reduzMovimento ? "auto" : "smooth" });
      }
    }

    // 2026-12-09: scroll fluido — a pista segue o scroll com uma interpolação suave (sem travões nem íman)
    var alvoX = 0, atualX = null, aAnimar = false;
    function lerScroll() {
      var p = Math.min(1, Math.max(0, -bloco.getBoundingClientRect().top / percurso()));
      var x = p * (n - 1);
      alvoX = reduzMovimento ? Math.round(x) : suavizar(x);
      ativar(Math.round(alvoX));
      if (atualX === null || reduzMovimento) { atualX = alvoX; pista.style.setProperty("--x", atualX.toFixed(4)); return; }
      if (!aAnimar) { aAnimar = true; requestAnimationFrame(animar); }
    }
    function animar() {
      atualX += (alvoX - atualX) * 0.22;
      if (Math.abs(alvoX - atualX) < 0.0005) { atualX = alvoX; aAnimar = false; }
      pista.style.setProperty("--x", atualX.toFixed(4));
      if (aAnimar) requestAnimationFrame(animar);
    }

    window.addEventListener("scroll", lerScroll, { passive: true });
    window.addEventListener("resize", lerScroll);
    lerScroll();

    // (2026-12-09) deslocação própria, mais rápida que o "smooth" do browser (~450 ms, abranda no fim);
    // pára logo se a pessoa voltar a mexer na roda ou no ecrã
    var animScroll = null;
    function pararAnim() { if (animScroll) { cancelAnimationFrame(animScroll); animScroll = null; } }
    ["wheel", "touchstart", "keydown"].forEach(function (ev) { window.addEventListener(ev, pararAnim, { passive: true }); });
    function irPara(k) {
      var topo = bloco.getBoundingClientRect().top + window.scrollY;
      var destino = Math.round(topo + (n > 1 ? (k / (n - 1)) * percurso() : 0)) + 1;
      pararAnim();
      if (reduzMovimento) { window.scrollTo({ top: destino, behavior: "instant" }); return; }
      var inicio = window.scrollY, dist = destino - inicio, t0 = performance.now(), dur = 450;
      if (Math.abs(dist) < 2) return;
      (function passo(agora) {
        var t = Math.min(1, (agora - t0) / dur), e = 1 - Math.pow(1 - t, 3);
        window.scrollTo({ top: inicio + dist * e, behavior: "instant" });
        animScroll = t < 1 ? requestAnimationFrame(passo) : null;
      })(t0);
    }

    botoes.forEach(function (b) {
      b.addEventListener("click", function () { irPara(parseInt(b.getAttribute("data-ir-tipo"), 10)); });
    });

    // Setas ← →
    var setaAnt = bloco.querySelector("[data-tipo-anterior]");
    var setaSeg = bloco.querySelector("[data-tipo-seguinte]");
    function atualizarSetas() {
      if (setaAnt) setaAnt.disabled = atual <= 0;
      if (setaSeg) setaSeg.disabled = atual >= n - 1;
    }
    if (setaAnt) setaAnt.addEventListener("click", function () { irPara(Math.max(0, atual - 1)); });
    if (setaSeg) setaSeg.addEventListener("click", function () { irPara(Math.min(n - 1, atual + 1)); });
    var ativarOriginal = ativar;
    ativar = function (i) { ativarOriginal(i); atualizarSetas(); };
    atualizarSetas();

    // Ligação direta a um quarto (ex.: suites-residencias.html#master-suite)
    var pedidoInicial = location.hash && bloco.querySelector(".tipo" + location.hash.replace(/[^#\w-]/g, ""));
    if (pedidoInicial) {
      var k0 = tipos.indexOf(pedidoInicial);
      setTimeout(function () {
        var topo = bloco.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({ top: Math.round(topo + (n > 1 ? (k0 / (n - 1)) * percurso() : 0)) + 1, behavior: "auto" });
      }, 60);
    }

    // (2026-12-09) Sem travão (cada gesto da roda avançava só uma tipologia e prendia o scroll); fica o íman (pedido do utilizador).
    // "Íman": quando o scroll para a meio de dois quartos, completa o
    // movimento até ao quarto seguinte (ou anterior, se estava a subir).
    var ultimoY = window.scrollY, direcao = 1, temporizador = null;
    function imantar() {
      if (animScroll) return;                          // já está a completar o movimento
      var yAgora = window.scrollY;                     // (2026-12-22) o sentido é lido aqui também: o fim do scroll pode chegar antes do último evento
      if (yAgora !== ultimoY) { direcao = yAgora > ultimoY ? 1 : -1; ultimoY = yAgora; }
      var topoBloco = bloco.getBoundingClientRect().top;
      var p = -topoBloco / percurso();
      if (p <= 0.001 || p >= 0.999) return;           // fora do bloco: scroll normal
      var x = p * (n - 1);
      var base = Math.floor(x), f = x - base;
      if (f < 0.01 || f > 0.99) return;               // já está num quarto
      // (2026-12-22) segue sempre o sentido do gesto: antes, um gesto curto (menos de 12% do caminho, ~65 px)
      // era puxado de volta ao mesmo quarto e a página parecia presa
      var alvo = direcao > 0 ? (f > 0.03 ? base + 1 : base) : (f < 0.97 ? base : base + 1);
      irPara(Math.min(n - 1, Math.max(0, alvo)));
    }
    var temFimDeScroll = "onscrollend" in window;
    window.addEventListener("scroll", function () {
      var y = window.scrollY;
      if (y !== ultimoY) direcao = y > ultimoY ? 1 : -1;
      ultimoY = y;
      if (animScroll) return;
      clearTimeout(temporizador);
      temporizador = setTimeout(imantar, 140);         // íman mais rápido: atua ~0,1 s depois de o scroll parar
    }, { passive: true });
    if (temFimDeScroll) window.addEventListener("scrollend", imantar);
  });

  /* ---------- 2d-bis. Botão "Ver suíte"/"Ver restaurante" → a foto cresce até ao ecrã inteiro e abre o quarto ---------- */
  document.querySelectorAll("a[data-abre-quarto]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;
      var url = a.getAttribute("href");
      var fig = a.closest(".tipo") && a.closest(".tipo").querySelector(".tipo__foto");
      var img = fig && fig.querySelector("img");
      if (!img || reduzMovimento) return;              // sem animação: abre normalmente
      e.preventDefault();

      var r = fig.getBoundingClientRect();
      var foco = a.getAttribute("data-foco") || "50% 50%";
      var origem = getComputedStyle(img).objectPosition || "50% 50%";

      var caixa = document.createElement("div");
      caixa.className = "zoom-foto";
      caixa.style.cssText = "left:" + r.left + "px;top:" + r.top + "px;width:" + r.width + "px;height:" + r.height + "px";
      var copia = document.createElement("img");
      copia.src = img.currentSrc || img.src;
      copia.alt = "";
      var veu = document.createElement("div");
      veu.className = "zoom-foto__veu";
      caixa.appendChild(copia);
      // a foto do banner da página de destino (pode ser outro ficheiro ou outro enquadramento):
      // aparece por cima enquanto a foto cresce, para no fim ficar igual ao banner e não haver salto
      var heroUrl = a.getAttribute("data-hero");
      var copiaHero = null;
      if (heroUrl) {
        copiaHero = document.createElement("img");
        copiaHero.src = heroUrl; copiaHero.alt = ""; copiaHero.style.opacity = "0";
        caixa.appendChild(copiaHero);
      }
      caixa.appendChild(veu);
      document.body.appendChild(caixa);
      document.documentElement.classList.add("a-abrir-quarto");

      // pré-carrega a página do quarto enquanto anima
      var pre = document.createElement("link");
      pre.rel = "prefetch"; pre.href = url;
      document.head.appendChild(pre);

      // o resto da página desaparece enquanto a foto cresce, num só movimento contínuo (sem "pulso"
      // antes: a foto aumentava, voltava atrás e só depois crescia); no fim, pausa curta e muda de página
      var duracao = 1500, pausa = 300, curva = "cubic-bezier(0.65, 0, 0.35, 1)";
      crescer();
      function crescer() {
      caixa.animate([
        { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px" },
        { left: "0px", top: "0px", width: document.documentElement.clientWidth + "px", height: window.innerHeight + "px" }
      ], { duration: duracao, easing: curva, fill: "forwards" });
      // no fim, a foto fica com o mesmo enquadramento do hero da página do quarto
      copia.animate([
        { height: "100%", objectPosition: origem },
        { height: "114%", objectPosition: foco }
      ], { duration: duracao, easing: curva, fill: "forwards" });
      if (copiaHero) copiaHero.animate([
        { height: "100%", objectPosition: origem, opacity: 0 },
        { opacity: 0, offset: 0.15 },
        { opacity: 1, offset: 0.7 },
        { height: "114%", objectPosition: foco, opacity: 1 }
      ], { duration: duracao, easing: curva, fill: "forwards" });
      var anim = veu.animate([{ opacity: 0 }, { opacity: 1 }], { duration: duracao, easing: curva, fill: "forwards" });
      anim.onfinish = function () {
        try { sessionStorage.setItem("vl-transicao", "quarto"); } catch (err) {}
        setTimeout(function () { window.location.href = url; }, pausa);
      };
      }
    });
  });

  // Na página do quarto: se chegou pela animação, o texto do hero aparece suavemente
  if (document.documentElement.classList.contains("chegada-quarto")) {
    requestAnimationFrame(function () {
      setTimeout(function () { document.documentElement.classList.add("chegou"); }, 120);
    });
  }

  // Ao voltar atrás no browser, a página de suítes aparece normal
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    document.documentElement.classList.remove("a-abrir-quarto");
    document.querySelectorAll(".zoom-foto").forEach(function (z) { z.remove(); });
  });

  /* ---------- 2d-ter. Áreas do Wellness: cada área ajusta-se ao ecrã e bloqueia (como a home) ----------
     Só dentro do bloco das áreas: um gesto = uma área. Antes da primeira e depois
     da última, o scroll volta a ser normal. */
  // também nas filas de tratamentos (Rituals, Thalassoterapia, Thalasso Flows)
  var blocoAreas = document.querySelector(".areas, .linhas");
  if (blocoAreas) {
    var areas = Array.prototype.slice.call(blocoAreas.querySelectorAll(".area"));
    var bloqueado = false, yAreas = window.scrollY, direcao = 1, esperaFim, ultimaRoda = 0, ultimaForca = 0, ultimoSalto = 0;
    var noTelemovel = function () { return window.matchMedia("(max-width: 900px)").matches; };
    var topoDe = function (a) { return a.getBoundingClientRect().top + window.scrollY; };
    var maisPerto = function () {
      var vh = window.innerHeight, melhor = -1, dist = Infinity;
      areas.forEach(function (a, k) {
        var t = a.getBoundingClientRect().top;
        if (Math.abs(t) < vh * 0.5 && Math.abs(t) < dist) { dist = Math.abs(t); melhor = k; }
      });
      return melhor;
    };
    var irParaArea = function (k) {
      bloqueado = true;
      window.scrollTo({ top: topoDe(areas[k]), behavior: reduzMovimento ? "auto" : "smooth" });
      setTimeout(function () { bloqueado = false; }, 950);
    };
    var marcarAtiva = function () {
      var k = maisPerto();
      areas.forEach(function (a, j) { a.classList.toggle("ativa", j === k && Math.abs(a.getBoundingClientRect().top) < 60); });
    };

    // roda do rato / trackpad: passa uma área de cada vez
    window.addEventListener("wheel", function (e) {
      if (noTelemovel() || Math.abs(e.deltaY) < 2) return;
      var k = maisPerto();
      if (k < 0) return;                                    // fora do bloco: scroll normal
      var d = e.deltaY > 0 ? 1 : -1;
      var t = areas[k].getBoundingClientRect().top;
      var alvo = (Math.abs(t) > 4 && (d > 0 ? t > 0 : t < 0)) ? k : k + d;   // primeiro ajusta, depois avança
      if (alvo < 0 || alvo >= areas.length) return;         // saída pelo topo ou pelo fim: livre
      e.preventDefault();
      // (2026-12-22) a inércia do trackpad continua a enviar eventos depois de o dedo sair; sem isto,
      // um só gesto podia saltar duas áreas ou deixar a página presa a meio
      var agora = performance.now(), forca = Math.abs(e.deltaY);
      var novoGesto = agora - ultimaRoda > 160 || forca > ultimaForca * 1.6 + 4 || agora - ultimoSalto > 1500;
      ultimaRoda = agora; ultimaForca = forca;
      if (bloqueado || !novoGesto) return;
      ultimoSalto = agora;
      irParaArea(alvo);
    }, { passive: false });

    // toque, teclado e barra de scroll: quando o scroll para, encaixa na área mais próxima
    var encaixar = function () {
      if (bloqueado) return;
      var k = maisPerto();
      if (k < 0) return;
      var t = areas[k].getBoundingClientRect().top;
      if (Math.abs(t) <= 2) return;
      if (k === areas.length - 1 && direcao > 0 && t < 0) return;   // a sair pelo fim
      if (k === 0 && direcao < 0 && t > 0) return;                  // a sair pelo topo
      irParaArea(k);
    };
    window.addEventListener("scroll", function () {
      var y = window.scrollY;
      if (y !== yAreas) direcao = y > yAreas ? 1 : -1;
      yAreas = y;
      marcarAtiva();
      if (!("onscrollend" in window)) { clearTimeout(esperaFim); esperaFim = setTimeout(encaixar, 160); }
    }, { passive: true });
    if ("onscrollend" in window) window.addEventListener("scrollend", encaixar);
    marcarAtiva();
  }

  /* ---------- 2e. Galeria do quarto: fotos entram com o scroll e depois "pairam" ---------- */
  document.querySelectorAll(".galeria").forEach(function (galeria) {
    var fotos = Array.prototype.slice.call(galeria.querySelectorAll("figure"));
    if (reduzMovimento || !("IntersectionObserver" in window)) {
      fotos.forEach(function (f) { f.classList.add("visivel"); });
      return;
    }
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("visivel"); obs.unobserve(e.target); }
      });
    }, { threshold: 0.15 });
    fotos.forEach(function (f) { obs.observe(f); });

    // Cada foto desloca-se a uma velocidade ligeiramente diferente
    var velocidades = [0.06, 0.1, 0.04, 0.08, 0.05, 0.11, 0.07, 0.05];
    var pedidoG = false;
    function pairar() {
      var meio = window.innerHeight / 2;
      fotos.forEach(function (f, k) {
        var r = f.getBoundingClientRect();
        if (r.bottom < -200 || r.top > window.innerHeight + 200) return;
        var d = (r.top + r.height / 2 - meio) * -velocidades[k % velocidades.length];
        f.querySelector("img").style.setProperty("--pairar", d.toFixed(1) + "px");
      });
      pedidoG = false;
    }
    window.addEventListener("scroll", function () {
      if (!pedidoG) { pedidoG = true; requestAnimationFrame(pairar); }
    }, { passive: true });
    pairar();
  });

  /* ---------- 2f. Galeria editorial (Elegant Suite): entrada, "pairar" e faixa que desliza ---------- */
  document.querySelectorAll(".galeria-ed").forEach(function (gal) {
    var fotos = Array.prototype.slice.call(gal.querySelectorAll(".ge-foto"));
    var pista = gal.querySelector(".ge-faixa__pista");
    var faixa = gal.querySelector(".ge-faixa");
    if (reduzMovimento || !("IntersectionObserver" in window)) {
      fotos.forEach(function (f) { f.classList.add("visivel"); });
      return;
    }
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("visivel"); obs.unobserve(e.target); } });
    }, { threshold: 0.12 });
    fotos.forEach(function (f) { obs.observe(f); });
    var grandes = gal.querySelectorAll(".ge-abertura .ge-foto, .ge-fecho .ge-foto");
    var vel = [0.05, 0.09, 0.06, 0.1, 0.07];
    var pedido = false;
    function anima() {
      var vh = window.innerHeight, meio = vh / 2;
      grandes.forEach(function (f, k) {
        var r = f.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        f.querySelector("img").style.setProperty("--pairar", ((r.top + r.height / 2 - meio) * -vel[k % vel.length]).toFixed(1) + "px");
      });
      // a faixa anda para a esquerda enquanto atravessa o ecrã (só em ecrãs largos)
      if (pista && window.innerWidth > 900) {
        var r = faixa.getBoundingClientRect();
        var p = Math.min(1, Math.max(0, (vh - r.top) / (vh + r.height)));
        var excesso = pista.scrollWidth - document.documentElement.clientWidth;
        var inicio = document.documentElement.clientWidth * 0.06;
        pista.style.setProperty("--desliza", (inicio - p * (excesso + inicio * 2)).toFixed(1) + "px");
      }
      pedido = false;
    }
    window.addEventListener("scroll", function () { if (!pedido) { pedido = true; requestAnimationFrame(anima); } }, { passive: true });
    window.addEventListener("resize", anima);
    anima();
  });

  /* ---------- 2g. Vídeo do quarto: toca quando está no ecrã; botão Pausar / Reproduzir ---------- */
  document.querySelectorAll(".video-quarto").forEach(function (bloco) {
    var video = bloco.querySelector("video"), botao = bloco.querySelector("[data-video-botao]");
    var pausadoPeloUtilizador = reduzMovimento;
    function mostra() { var p = video.paused; botao.textContent = p ? "Reproduzir" : "Pausar"; botao.setAttribute("aria-pressed", p ? "true" : "false"); }
    video.addEventListener("play", mostra); video.addEventListener("pause", mostra);
    botao.addEventListener("click", function () {
      if (video.paused) { pausadoPeloUtilizador = false; video.play(); } else { pausadoPeloUtilizador = true; video.pause(); }
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) { if (!pausadoPeloUtilizador) video.play().catch(function () {}); } else video.pause();
      }, { threshold: 0.25 }).observe(video);
    }
    mostra();
  });

  /* ---------- 2h. Cartões de categoria (#suites, #residencias): salto quase imediato ----------
     Em vez de deslizar pela página (e passar pelas suítes a caminho das residências),
     a página desvanece, salta para o bloco e volta a aparecer. */
  document.querySelectorAll('.cartoes a[href^="#"]').forEach(function (a) {
    var alvo = a.getAttribute("href").length > 1 && document.querySelector(a.getAttribute("href"));
    if (!alvo) return;
    a.addEventListener("click", function (e) {
      e.preventDefault();
      var raiz = document.documentElement;
      var salta = function () {
        raiz.style.scrollBehavior = "auto";
        window.scrollTo(0, Math.round(alvo.getBoundingClientRect().top + window.scrollY));
        raiz.style.scrollBehavior = "";
        if (history.replaceState) history.replaceState(null, "", a.getAttribute("href"));
        raiz.classList.remove("a-saltar");
      };
      if (reduzMovimento) { salta(); return; }
      raiz.classList.add("a-saltar");
      setTimeout(salta, 160);
    });
  });

  /* ---------- 2i. Reservas: "Marcar tratamento" chega com o tratamento já escolhido ----------
     Os botões das páginas do Wellness levam a reservas.html?tratamento=<valor>#marcar-tratamento */
  var escolhaTrat = document.querySelector('#marcar-tratamento select[name="tratamento"]');
  if (escolhaTrat) {
    var pedidoTrat = new URLSearchParams(location.search).get("tratamento");
    if (pedidoTrat && escolhaTrat.querySelector('option[value="' + pedidoTrat.replace(/[^\w-]/g, "") + '"]')) {
      escolhaTrat.value = pedidoTrat;
    }
  }

  /* ---------- 2j. Banner fixo: o título acompanha a parte da foto que ainda se vê ----------
     O banner fica parado e o conteúdo sobe por cima; sem isto, o título ficava tapado logo no início.
     O texto sobe metade do scroll, para ficar sempre a meio da parte visível da foto. */
  var bannerFixo = document.querySelector(".landing--fixo");
  if (bannerFixo && !reduzMovimento) {
    var pedidoBanner = false;
    var moveTitulo = function () {
      pedidoBanner = false;
      var y = Math.min(Math.max(window.scrollY, 0), bannerFixo.offsetHeight);
      bannerFixo.style.setProperty("--sobe", (-y / 2).toFixed(1) + "px");
    };
    window.addEventListener("scroll", function () {
      if (pedidoBanner) return; pedidoBanner = true; requestAnimationFrame(moveTitulo);
    }, { passive: true });
    moveTitulo();
  }

  /* ---------- 3. Home ---------- */
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var menuHome = document.querySelector(".menu-categorias");
  if (!slides.length) return;

  var ligacoesMenu = menuHome ? menuHome.querySelectorAll("a[data-slide]") : [];

  function marcarAtiva(id) {
    ligacoesMenu.forEach(function (a) {
      if (a.getAttribute("data-slide") === id) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  // Categoria visível → sublinhada
  var observador = new IntersectionObserver(function (entradas) {
    entradas.forEach(function (e) {
      if (e.isIntersecting && e.intersectionRatio >= 0.55) marcarAtiva(e.target.id);
    });
  }, { threshold: [0.55] });
  slides.forEach(function (s) { observador.observe(s); });

  // Clique numa categoria (menu de baixo ou botão Descobrir) → abre a landing
  // com a animação: o resto do menu desaparece, a palavra vai para o centro
  // e cresce, a barra muda e aparece a seta. Depois muda de página.
  var aAbrir = false;

  function esperarQuieto(el, depois) {
    var inicio = performance.now();
    (function verificar() {
      var topo = el.getBoundingClientRect().top;
      if (Math.abs(topo) < 2 || performance.now() - inicio > 1400) { setTimeout(depois, 80); return; }
      requestAnimationFrame(verificar);
    })();
  }

  function abrirCategoria(id, url) {
    if (aAbrir) return;
    var slide = document.getElementById(id);
    var palavra = menuHome && menuHome.querySelector('a[data-slide="' + id + '"]');
    if (!slide || !palavra || reduzMovimento || getComputedStyle(menuHome).display === "none") {
      window.location.href = url;
      return;
    }
    aAbrir = true;
    if (Math.abs(slide.getBoundingClientRect().top) > 2) slide.scrollIntoView({ behavior: "smooth" });

    esperarQuieto(slide, function () {
      marcarAtiva(id);
      var r = palavra.getBoundingClientRect();
      var tamOrigem = parseFloat(getComputedStyle(palavra).fontSize);
      var medidor = document.createElement("span");
      medidor.style.fontSize = "var(--tam-titulo-landing)";
      document.body.appendChild(medidor);
      var tamDestino = parseFloat(getComputedStyle(medidor).fontSize);
      medidor.remove();

      var voadora = document.createElement("p");
      voadora.className = "palavra-voadora";
      voadora.textContent = palavra.textContent;
      voadora.style.fontSize = tamOrigem + "px";
      voadora.style.left = r.left + "px";
      voadora.style.top = r.top + "px";
      voadora.style.lineHeight = r.height + "px";
      document.body.appendChild(voadora);
      palavra.classList.add("escolhida");
      document.documentElement.classList.add("a-abrir");

      var vr = voadora.getBoundingClientRect();
      // Centro da área visível SEM a barra de scroll (é aí que o título da landing fica:
      // com innerWidth a palavra parava ~7 px ao lado do título)
      var dx = document.documentElement.clientWidth / 2 - (vr.left + vr.width / 2);
      var dy = document.documentElement.clientHeight / 2 - (vr.top + vr.height / 2);
      var escala = tamDestino / tamOrigem;
      var fim = "translate(" + dx + "px, " + dy + "px) scale(" + escala + ")";
      var curva = "cubic-bezier(0.65, 0, 0.35, 1)";
      var anim = voadora.animate([
        { transform: "translate(0, 0) scale(1)" },
        { transform: fim }
      ], { duration: 1100, easing: curva, fill: "forwards" });

      // Páginas em formato de revista (60.º Aniversário, Histórias): não têm banner.
      // A foto do hero encolhe até ao sítio do selo/título da página; por trás surge o topo da
      // página (lido do próprio HTML dela), com o selo/título e o texto a aparecer no lugar exato
      // onde vão estar → ao mudar de página não há salto.
      if (slide.hasAttribute("data-landing-revista")) {
        anim.cancel();
        voadora.remove();
        var vaiPara = function () { try { sessionStorage.setItem("vl-transicao", "revista"); } catch (err) {} window.location.href = url; };
        fetch(url).then(function (r) { return r.text(); }).then(function (html) {
          var doc = new DOMParser().parseFromString(html, "text/html");
          var topo = doc.querySelector(".revista-topo"), cab = doc.querySelector(".cab-interior");
          if (!topo) { vaiPara(); return; }
          var camada = document.createElement("div");
          camada.className = "transicao-revista";
          camada.setAttribute("aria-hidden", "true");
          if (cab) camada.appendChild(document.importNode(cab, true));
          var t = document.importNode(topo, true);
          camada.appendChild(t);
          document.body.appendChild(camada);
          var partes = Array.prototype.slice.call(t.children);
          var alvo = t.querySelector(".revista-topo__selo, .revista-topo__titulo") || t;
          partes.forEach(function (p) { p.style.opacity = "0"; });
          var cabT = camada.querySelector(".cab-interior");
          if (cabT) cabT.style.opacity = "0";
          var imgHero = slide.querySelector(".slide__media img");
          var foto = document.createElement("img");
          foto.className = "transicao-revista__foto";
          foto.src = imgHero.currentSrc || imgHero.src;
          foto.style.objectPosition = getComputedStyle(imgHero).objectPosition;
          document.body.appendChild(foto);
          var comeca = function () {
            // o texto da cópia segue as mesmas regras de quebra de linha da página (frases órfãs)
            if (window.vilalaraQuebrasFrase) window.vilalaraQuebrasFrase();
            var a = alvo.getBoundingClientRect(), W = document.documentElement.clientWidth, H = window.innerHeight;
            var lado = Math.min(a.width, a.height) || 200;
            var cx = a.left + a.width / 2, cy = a.top + a.height / 2;
            var curvaR = "cubic-bezier(0.76, 0, 0.24, 1)";
            // sempre em círculo: a foto fica no ecrã inteiro e um círculo (centrado no selo/título)
            // vai fechando — começa com o raio até ao canto mais distante e termina do tamanho do selo
            var raio = Math.max(Math.hypot(cx, cy), Math.hypot(W - cx, cy), Math.hypot(cx, H - cy), Math.hypot(W - cx, H - cy));
            foto.animate([
              { clipPath: "circle(" + raio + "px at " + cx + "px " + cy + "px)", opacity: 1 },
              { opacity: 1, offset: 0.75 },
              { clipPath: "circle(" + (lado / 2) + "px at " + cx + "px " + cy + "px)", opacity: 0 }
            ], { duration: 1300, easing: curvaR, fill: "forwards" });
            var atraso = 900;
            partes.forEach(function (p, k) {
              var ehAlvo = p === alvo || p.contains(alvo);
              p.animate(ehAlvo
                ? [{ opacity: 0, transform: "scale(0.86)" }, { opacity: 1, transform: "none" }]
                : [{ opacity: 0, transform: "translateY(16px)" }, { opacity: 1, transform: "none" }],
                { duration: 800, delay: atraso + k * 140, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
            });
            if (cabT) cabT.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, delay: 1100, fill: "forwards" });
            setTimeout(vaiPara, atraso + partes.length * 140 + 900);
          };
          var imgsT = t.querySelectorAll("img");
          Promise.all(Array.prototype.map.call(imgsT, function (i) { return i.decode ? i.decode().catch(function () {}) : null; }))
            .then(function () { requestAnimationFrame(comeca); });
        }).catch(vaiPara);
        return;
      }

      // Páginas com título no banner (ex.: Our Heritage): a palavra do menu voa para o sítio da etiqueta
      // pequena do banner e, ao mesmo tempo, o título grande ("Meio século / de história") aparece já
      // na home, no sítio exato onde está na página — ao mudar de página não há salto.
      var tituloLanding = slide.getAttribute("data-landing-titulo");
      if (tituloLanding) {
        anim.cancel();
        // páginas com faixa branca no hero: a home ganha a mesma faixa (a subir) antes de mudar de página
        if (slide.hasAttribute("data-landing-faixa")) {
          slide.classList.add("landing--com-faixa", "faixa-a-entrar");
          // a seta aparece logo com a faixa, no mesmo sítio onde está na página
          var setaT = document.createElement("span");
          setaT.className = "seta-scroll seta-transicao";
          setaT.setAttribute("aria-hidden", "true");
          setaT.innerHTML = '<svg viewBox="0 0 14 32" fill="none" stroke="currentColor" stroke-width="1"><path d="M7 0v31M1 25l6 6 6-6"/></svg>';
          slide.appendChild(setaT);
        }
        var caixaT = document.createElement("div");
        caixaT.className = "hero-quarto__texto hero-titulo-transicao";
        caixaT.setAttribute("aria-hidden", "true");
        caixaT.innerHTML = '<p class="hero-quarto__nome">' + slide.getAttribute("data-landing-nome") + '</p>' +
          '<p class="hero-quarto__titulo">' + tituloLanding + (slide.getAttribute("data-landing-script") ? ' <span class="intro__script">' + slide.getAttribute("data-landing-script") + '</span>' : '') + '</p>';
        slide.appendChild(caixaT);
        var nomeT = caixaT.querySelector(".hero-quarto__nome"), tituloT = caixaT.querySelector(".hero-quarto__titulo");
        nomeT.style.opacity = "0";
        // a palavra que voa passa a ter a mesma letra, peso e espaçamento da etiqueta do banner,
        // e anima tamanho e posição até aos valores exatos dela (no fim fica pixel a pixel por cima)
        var nr = nomeT.getBoundingClientRect(), ns = getComputedStyle(nomeT), ps = getComputedStyle(palavra);
        voadora.style.fontFamily = ns.fontFamily;
        voadora.style.fontWeight = ns.fontWeight;
        voadora.style.transformOrigin = "0 0";
        var voo = voadora.animate([
          { left: r.left + "px", top: r.top + "px", fontSize: ps.fontSize, letterSpacing: ps.letterSpacing, lineHeight: r.height + "px" },
          { left: nr.left + "px", top: nr.top + "px", fontSize: ns.fontSize, letterSpacing: ns.letterSpacing, lineHeight: ns.lineHeight === "normal" ? nr.height + "px" : ns.lineHeight }
        ], { duration: 1100, easing: curva, fill: "forwards" });
        tituloT.animate([{ opacity: 0, transform: "translateY(14px)" }, { opacity: 1, transform: "none" }],
          { duration: 800, delay: 550, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" });
        voo.onfinish = function () {
          nomeT.style.opacity = "1";
          voadora.style.visibility = "hidden";   /* está exatamente por cima da etiqueta: troca sem se notar */
          setTimeout(function () { window.location.href = url; }, 380);
        };
        return;
      }

      // 60.º Aniversário: a landing abre com o selo em vez da palavra.
      // A palavra desfaz-se (as letras afastam-se e desfocam) e o selo forma-se
      // no mesmo sítio, a rodar como se as letras se enrolassem no círculo.
      // O selo fica exatamente onde está no banner da página → passagem sem salto.
      var selo = slide.getAttribute("data-landing-selo");
      if (selo) {
        var caixa = document.createElement("div");
        caixa.className = "hero-quarto__texto hero-restaurante";
        caixa.setAttribute("aria-hidden", "true");
        caixa.innerHTML = '<img class="hero-restaurante__logo hero-restaurante__logo--60" src="' + selo + '" alt="" width="155" height="156">';
        caixa.style.opacity = "0";
        slide.appendChild(caixa);
        var imgSelo = caixa.querySelector("img");
        anim.onfinish = function () {
          var ls = parseFloat(getComputedStyle(voadora).letterSpacing) || 0;
          voadora.animate([
            { transform: fim, letterSpacing: ls + "px", opacity: 1, filter: "blur(0)" },
            { transform: fim + " scale(1.12)", letterSpacing: (ls + 6) + "px", opacity: 0, filter: "blur(6px)" }
          ], { duration: 900, easing: curva, fill: "forwards" });
          caixa.style.opacity = "1";
          var forma = imgSelo.animate([
            { opacity: 0, transform: "rotate(-75deg) scale(0.7)", filter: "brightness(0) invert(1) blur(8px)" },
            { opacity: 1, transform: "rotate(0deg) scale(1)", filter: "brightness(0) invert(1) blur(0)" }
          ], { duration: 1300, delay: 250, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "both" });
          forma.onfinish = function () { setTimeout(function () { window.location.href = url; }, 300); };
        };
        return;
      }
      anim.onfinish = function () { setTimeout(function () { window.location.href = url; }, 350); };
    });
  }

  document.querySelectorAll("[data-abre-categoria]").forEach(function (a) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return;   // abrir noutro separador funciona normalmente
      e.preventDefault();
      abrirCategoria(a.getAttribute("data-abre-categoria"), a.getAttribute("href"));
    });
  });

  // Clique em HOME → volta ao primeiro ecrã
  ligacoesMenu.forEach(function (a) {
    if (a.getAttribute("href").charAt(0) !== "#") return;
    a.addEventListener("click", function (e) {
      var alvo = document.querySelector(a.getAttribute("href"));
      if (!alvo) return;
      e.preventDefault();
      alvo.scrollIntoView({ behavior: reduzMovimento ? "auto" : "smooth" });
    });
  });

  // Ao voltar atrás no browser, a home aparece normal (sem o estado da animação)
  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    aAbrir = false;
    document.documentElement.classList.remove("a-abrir");
    document.querySelectorAll(".palavra-voadora, .slide > .hero-restaurante[aria-hidden], .hero-titulo-transicao").forEach(function (v) { v.remove(); });
    document.querySelectorAll(".seta-transicao").forEach(function (v) { v.remove(); });
    document.querySelectorAll(".slide.faixa-a-entrar").forEach(function (sl) { sl.classList.remove("landing--com-faixa", "faixa-a-entrar"); });
    document.querySelectorAll(".slide.veu-a-entrar").forEach(function (sl) { sl.classList.remove("landing--veu", "veu-a-entrar"); });
    document.querySelectorAll(".menu-categorias a.escolhida").forEach(function (a) { a.classList.remove("escolhida"); });
  });

  // Rodapé visível → esconde a barra de categorias
  var rodape = document.querySelector(".rodape");
  if (rodape && menuHome) {
    new IntersectionObserver(function (entradas) {
      menuHome.classList.toggle("escondido", entradas[0].isIntersecting);
    }, { threshold: 0.15 }).observe(rodape);
  }

  // Vídeo de fundo: parado para quem pede menos movimento; pausa quando sai do ecrã (poupa bateria)
  document.querySelectorAll(".slide__video").forEach(function (v) {
    if (reduzMovimento) { v.removeAttribute("autoplay"); v.pause(); return; }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) {
        if (e[0].isIntersecting) { if (v.dataset.pausadoPeloUtilizador) return; var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause();
      }, { threshold: 0.1 }).observe(v);
    }
  });

  // Deslocação das fotografias (a imagem anda mais devagar que o scroll)
  if (!reduzMovimento) {
    var agendado = false;
    function deslocar() {
      var alturaEcra = window.innerHeight;
      slides.forEach(function (s) {
        var topo = s.getBoundingClientRect().top;
        if (topo > alturaEcra || topo < -alturaEcra) return;
        var progresso = topo / alturaEcra;           // 1 = a entrar, 0 = no lugar, -1 = a sair
        var media = s.querySelector(".slide__media");
        if (media) media.style.setProperty("--desloc", (progresso * -10).toFixed(2) + "vh");
      });
      agendado = false;
    }
    window.addEventListener("scroll", function () {
      if (!agendado) { agendado = true; requestAnimationFrame(deslocar); }
    }, { passive: true });
    window.addEventListener("resize", deslocar);
    deslocar();
  }
})();

/* Áreas do Wellness: a foto muda conforme a opção da lista em que está o rato (ou o foco). */
(function () {
  var areas = document.querySelectorAll(".area");
  Array.prototype.forEach.call(areas, function (area) {
    var links = area.querySelectorAll(".area__lista a[data-foto]");
    var fig = area.querySelector(".area__foto");
    if (!links.length || !fig) return;
    var foto = document.createElement("img");
    foto.className = "area__foto-troca";
    foto.alt = "";
    foto.setAttribute("aria-hidden", "true");
    fig.appendChild(foto);
    var textura = null, texturaOrig = area.querySelector(".area__textura");
    if (texturaOrig) {
      textura = texturaOrig.cloneNode(false);
      textura.classList.add("area__textura-troca");
      texturaOrig.parentNode.insertBefore(textura, texturaOrig.nextSibling);
    }
    var carregadas = false;
    function preCarregar() {
      if (carregadas) return;
      carregadas = true;
      Array.prototype.forEach.call(links, function (a) { var i = new Image(); i.src = a.getAttribute("data-foto"); });
    }
    function mostra(a) {
      preCarregar();
      var src = a.getAttribute("data-foto");
      foto.src = src;
      if (textura) textura.src = src;
      area.classList.add("a-trocar");
    }
    function volta() { area.classList.remove("a-trocar"); }
    Array.prototype.forEach.call(links, function (a) {
      a.addEventListener("mouseenter", function () { mostra(a); });
      a.addEventListener("focus", function () { mostra(a); });
      a.addEventListener("mouseleave", volta);
      a.addEventListener("blur", volta);
    });
  });
})();


/* ---------------------------------------------------------------------
   Checkout (finalizar reserva): lê ?tarifa=nr|web|online&quartos=N,
   atualiza o resumo e valida o formulário (protótipo: não envia nada).
   Nas tarifas, o "Continuar" leva o número de quartos escolhido.
   --------------------------------------------------------------------- */
(function () {
  document.querySelectorAll("[data-co-continuar]").forEach(function (a) {
    a.addEventListener("click", function () {
      var sel = a.closest(".tarifa__acoes").querySelector("select");
      if (sel) a.href = a.href.split("&quartos=")[0] + "&quartos=" + (sel.selectedIndex + 1);
    });
  });

  var raiz = document.querySelector("[data-checkout]");
  if (!raiz) return;
  var TARIFAS = JSON.parse(raiz.getAttribute("data-co-tarifas"));   /* preços de cada tarifa, escritos na página */
  var UNI = (raiz.getAttribute("data-co-unidade") || "quarto|quartos").split("|");
  var q = new URLSearchParams(location.search);
  var chave = TARIFAS[q.get("tarifa")] ? q.get("tarifa") : Object.keys(TARIFAS)[0];
  var t = TARIFAS[chave];
  var selQ = raiz.querySelector("[data-co-quartos]");
  var n0 = parseInt(q.get("quartos"), 10);
  if (n0 >= 1 && n0 <= 3) selQ.value = String(n0);
  var $ = function (s) { return raiz.querySelector(s); };
  var eur = function (v) { return v.toFixed(2).replace(".", ",") + " €"; };

  $("[data-co-tarifa-nome]").textContent = t.nome;
  raiz.querySelectorAll("[data-co-cond]").forEach(function (d) { d.hidden = d.getAttribute("data-co-cond") !== chave; });
  if (!t.deposito) {
    $("[data-co-garantia]").textContent = "Esta tarifa não requer depósito. O cartão de crédito serve apenas como garantia da reserva e o pagamento é feito no hotel.";
  }

  function atualiza() {
    var n = parseInt(selQ.value, 10);
    var estadia = t.preco * n, taxa = 2 * n;
    var base = Math.round(estadia / 1.06 * 100) / 100;
    $("[data-co-estadia]").textContent = "1 noite · " + 2 * n + " hóspedes · " + n + " " + (n > 1 ? UNI[1] : UNI[0]);
    $("[data-co-base]").textContent = eur(base);
    $("[data-co-iva]").textContent = eur(estadia - base);
    $("[data-co-taxa]").textContent = eur(taxa);
    $("[data-co-total]").textContent = eur(estadia + taxa);
    $("[data-co-agora-txt]").textContent = t.deposito ? "A pagar agora (depósito)" : "A pagar agora";
    $("[data-co-agora]").textContent = eur(t.deposito ? estadia : 0);
    $("[data-co-hotel]").textContent = eur(t.deposito ? taxa : estadia + taxa);
  }
  selQ.addEventListener("change", atualiza);
  atualiza();

  var form = raiz.querySelector("form"), erro = $("[data-co-erro]"), ok = $("[data-co-ok]");
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var msg = "";
    if (!form.checkValidity()) msg = "Preencha os campos obrigatórios (*) e aceite as condições.";
    else if (form.email.value.trim().toLowerCase() !== form.email2.value.trim().toLowerCase()) msg = "Os dois e-mails não coincidem.";
    erro.textContent = msg;
    erro.hidden = !msg;
    if (!msg) { ok.hidden = false; ok.focus(); }
  });
})();

/* Ocasiões: o botão "Planear" de cada ocasião leva ao formulário e já escolhe o tipo de ocasião. */
(function () {
  var sel = document.querySelector('#pedido select[name="ocasiao"]');
  if (!sel) return;
  document.querySelectorAll("[data-ocasiao]").forEach(function (a) {
    a.addEventListener("click", function () { sel.value = a.getAttribute("data-ocasiao"); });
  });
})();

/* Formulários com data-pedido-email (experiências): valida e abre o e-mail com os dados preenchidos. */
(function () {
  document.querySelectorAll("form[data-pedido-email]").forEach(function (form) {
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.reportValidity()) return;
      var linhas = [];
      form.querySelectorAll(".pedido__campo").forEach(function (campo) {
        var rot = campo.querySelector("span"), el = campo.querySelector("input, select, textarea");
        if (!rot || !el || !el.value) return;
        var valor = el.tagName === "SELECT" ? el.options[el.selectedIndex].text : el.value;
        linhas.push(rot.textContent.replace(/ /g, " ") + ": " + valor.replace(/ /g, " "));
      });
      if (form.hospede && form.hospede.checked) linhas.push("Hospedado no Vilalara: sim");
      var sel = form.querySelector("select");
      var assunto = form.getAttribute("data-pedido-assunto") + (sel ? " · " + sel.options[sel.selectedIndex].text.replace(/ /g, " ") : "");
      location.href = "mailto:" + form.getAttribute("data-pedido-email") + "?subject=" + encodeURIComponent(assunto) + "&body=" + encodeURIComponent(linhas.join("\n"));
      var ok = form.querySelector(".pedido__ok"); if (ok) ok.hidden = false;
    });
  });
})();

/* ---------------------------------------------------------------------
   Cursor gaivota (experiência): só em dispositivos com rato.
   A gaivota é desenhada em SVG a cada fotograma (corpo + duas asas com
   ombro, cotovelo e ponta), por isso o movimento é contínuo:
   – a voar: bate as asas com a descida mais lenta e forte do que a subida
     (~0,8 a ~1,3 batidas por segundo); devagar, dá algumas batidas e plana um pouco;
   – parada: plana com as asas em "M", a ondular devagar;
   – a descer depressa: recolhe as asas e mergulha;
   – nas curvas e ao virar, inclina as asas (uma sobe, a outra desce);
   – ao mudar de lado, a cabeça e a cauda rodam para o outro lado (a meio vê-se de frente).
   – quando o rato para: pousa numa transformação contínua (o corpo muda de forma, as asas
     dobram-se e as patas descem) até ficar uma gaivota em pé; ao mexer o rato levanta voo.
   Desenho com o bico à esquerda; "lado" passa de 1 (esquerda) a -1 (direita).
   --------------------------------------------------------------------- */
(function () {
  if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  if (!document.querySelector(".explorar")) return;   /* só na página Descobrir hotel (decisão do utilizador, 2026-12-03) */
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;   /* Leitura (2026-12-22): desliga-se para quem pediu menos movimento no sistema */
  var NS = "http://www.w3.org/2000/svg";
  var el = document.createElement("div");
  el.className = "gaivota-cursor"; el.setAttribute("aria-hidden", "true");
  var svg = document.createElementNS(NS, "svg"); svg.setAttribute("viewBox", "0 0 100 50");
  var asaDir = document.createElementNS(NS, "path"), corpo = document.createElementNS(NS, "path"), asaEsq = document.createElementNS(NS, "path");
  /* corpo visto de baixo: bico fino, cabeça redonda com pescoço, peito, cauda em cunha */
  corpo.setAttribute("d", "M34.2 29.9 Q36.4 28.6 38.6 28.2 Q38.8 25.3 41.7 24.8 Q44.3 24.5 45.6 25.9 Q52.4 25.3 59.2 26.5 L64.4 26.7 L68.6 26.1 L67.9 27.9 L68.9 29.6 L64.2 29.6 Q56.4 32.6 48.6 32 Q43.4 31.6 40.9 30.4 Q38.8 30 36.8 30.2 Z");
  /* Transformação voo → em pé (como num vídeo): o corpo muda de forma ponto a ponto (os dois desenhos
     têm os mesmos pontos: bico, cabeça, nuca, costas, cauda, barriga, peito), as asas dobram-se para
     dentro do corpo e as patas saem da barriga até ao chão. */
  var asasG = document.createElementNS(NS, "g"), asasG2 = document.createElementNS(NS, "g");
  asasG.appendChild(asaDir); asasG2.appendChild(asaEsq);
  var patas = document.createElementNS(NS, "path"); patas.setAttribute("class", "gaivota-patas");
  svg.appendChild(asasG); svg.appendChild(corpo); svg.appendChild(asasG2); svg.appendChild(patas);
  var MOLDE = ["M", 2, "Q", 4, "Q", 4, "Q", 4, "Q", 4, "L", 2, "L", 2, "L", 2, "L", 2, "L", 2, "Q", 4, "Q", 4, "Q", 4];
  function numeros(d) { return d.match(/-?[0-9.]+/g).map(Number); }
  /* em voo: o desenho original, já com o "corpo mais cheio" (×1,3 na largura, ×1,55 na altura) */
  var NV = numeros(corpo.getAttribute("d")).map(function (n, k) { return k % 2 ? 28.6 + (n - 28.6) * 1.55 : 50 + (n - 50.5) * 1.3; });
  /* em pé (silhueta de perfil): cabeça redonda e alta, bico curvo, peito cheio, cauda em ponta */
  var NP = numeros("M30.9 10.1 Q33.5 8.4 36.4 7.8 Q37.6 4.2 42.6 4.1 Q47 4.2 47.4 8.2 Q48.2 15.5 56 22.5 L63.5 29 L71.3 34 L66.5 35 L69.8 37.2 L60.5 35.4 Q53.5 36.4 47 34.6 Q37.4 31.6 37.2 15.5 Q36.6 11.6 33.2 10.8 Z");
  /* patas (em pé): anca, calcanhar no chão, dedos para a frente */
  var PATAS = [[47.2, 33.8, 46.9, 45.6, 41.6, 46], [53.2, 33.8, 52.9, 46.4, 47.9, 47]];
  /* tamanho da gaivota em pé: ~74 %, centrada no ponto do rato, para ter o mesmo peso visual da gaivota em voo */
  var ESC = 0.74;
  function reduz(n, k) { return k % 2 ? 26 + (n - 26) * ESC : 50 + (n - 50) * ESC; }
  NP = NP.map(reduz);
  PATAS = PATAS.map(function (P) { return P.map(reduz); });
  el.appendChild(svg); document.body.appendChild(el);
  /* Decisão do utilizador (2026-11-18): o rato fica normal e a gaivota segue-o com atraso, pousando ao lado dele (não esconde o cursor) */

  var SX = 50, SY = 26.4;                       /* ombro (por cima do corpo) */
  function f(n) { return n.toFixed(2); }
  /* uma asa: dir = -1 (esquerda) ou 1 (direita); sobe = cotovelo, ponta = ponta da asa (com atraso);
     abre = 1 aberta, 0 recolhida (mergulho); escala = comprimento (perspetiva) */
  function asa(dir, sobe, ponta, abre, escala) {
    var L = 44 * escala * (0.5 + 0.5 * abre);
    var ex = SX + dir * L * 0.37, ey = SY - 16 * sobe;                       /* cotovelo */
    var tx = SX + dir * L - dir * (1 - abre) * 4, ty = SY - 19 * ponta + 3 + (1 - abre) * 5;   /* ponta */
    return "M" + f(SX + dir * 1.2) + " " + f(SY - 2.4) +
      " Q" + f(SX + dir * L * 0.17) + " " + f(ey - 4.8) + " " + f(ex) + " " + f(ey - 3.3) +        /* bordo de ataque: braço largo */
      " Q" + f(ex + dir * L * 0.38) + " " + f((ey + ty) / 2 - 2.6) + " " + f(tx) + " " + f(ty) +   /* mão afilada até à ponta */
      " Q" + f(ex + dir * L * 0.3) + " " + f((ey + ty) / 2 + 2.6) + " " + f(ex + dir * 1.5) + " " + f(ey + 3.4) +
      " Q" + f(ex - dir * L * 0.05) + " " + f(ey + 5.6) + " " + f(SX + dir * L * 0.14) + " " + f(SY + 5.4) +   /* bordo de fuga curvo */
      " Q" + f(SX + dir * 5) + " " + f(SY + 5.4) + " " + f(SX + dir * 3.5) + " " + f(SY + 4) + " Z";
  }

  var x = -100, y = -100, rx = -100, ry = -100, vx = 0, vy = 0, inclina = 0, ultimo = 0, antes = 0;   /* rx, ry: posição do rato; x, y: posição da gaivota, que o segue */
  var SEGUE_X = 76, SEGUE_Y = 46;   /* onde a gaivota fica em relação à ponta do rato quando ele pára (ao lado, sem o tapar) */
  var alvoLado = 1, lado = 1, vLado = 0, empurra = 0, balanco = 0, curva = 0, rumo = 0, rodar = 0;
  var pousa = 0;                               /* 0 a voar, 1 pousada (em pé) */
  var fase = 0, amp = 0.07, base = 0.5, pBase = -0.12, abre = 1, batidas = 0, planaAte = 0;
  function aproxima(v, alvo, k, dt) { return v + (alvo - v) * Math.min(1, dt * k); }

  function desenha(t) {
    var dt = Math.min(0.05, (t - (antes || t)) / 1000); antes = t;
    /* a gaivota voa atrás do rato: aproxima-se suavemente do ponto ao lado dele */
    x += (rx + SEGUE_X - x) * Math.min(1, dt * 5);
    y += (ry + SEGUE_Y - y) * Math.min(1, dt * 5);
    var parada = t - ultimo > 200;
    /* Leitura (2026-12-22): nunca fica por cima de conteúdo — se o sítio onde está é texto, lista, marcador ou botão, recolhe-se */
    if (t - viuSitio > 180) {
      viuSitio = t;
      var porBaixo = document.elementFromPoint(x, y);
      aveEmConteudo = !!(porBaixo && porBaixo.closest && porBaixo.closest(CONTEUDO));
      el.classList.toggle("em-texto", aveEmConteudo || ratoEmConteudo);
    }
    /* pousar demora ~0,8 s, levantar voo ~0,45 s, sempre ao mesmo ritmo (a suavidade vem da curva abaixo) */
    pousa = t - ultimo > 300 ? Math.min(1, pousa + dt / 0.8) : Math.max(0, pousa - dt / 0.45);
    vx *= 0.9; vy *= 0.9;
    var vel = Math.sqrt(vx * vx + vy * vy);
    var mergulho = !parada && vy > 5 && vy > Math.abs(vx) * 1.2;
    var voa = !parada && vel > 0.8;
    /* a voar devagar: 3 batidas e depois plana ~1 s (como as gaivotas); depressa: bate sempre */
    var aPlanar = !voa || (t < planaAte && vel < 8);
    var aAmp = mergulho ? 0.05 : aPlanar ? 0.07 : 0.72;
    var aBase = mergulho ? 0.55 : aPlanar ? 0.5 : 0.18;      /* cotovelos: a planar ficam levantados ("M") */
    var aPBase = mergulho ? 0.5 : aPlanar ? -0.12 : 0.08;    /* pontas: a planar descaem */
    amp = aproxima(amp, aAmp, 3, dt); base = aproxima(base, aBase, 3, dt); pBase = aproxima(pBase, aPBase, 3, dt);
    abre = aproxima(abre, mergulho ? 0.25 : 1, 5, dt);
    var freq = aPlanar ? 0.3 : 0.8 + Math.min(0.5, vel / 25);
    var antesFase = fase;
    fase += dt * freq * Math.PI * 2;
    if (!aPlanar && Math.floor(fase / (Math.PI * 2)) > Math.floor(antesFase / (Math.PI * 2))) {
      batidas++;
      if (vel < 8 && batidas >= 3) { batidas = 0; planaAte = t + 900 + Math.random() * 500; }
    }
    /* onda assimétrica: a descida (força) é mais lenta do que a subida */
    var w = fase + 0.32 * Math.sin(fase);
    var sobe = base + amp * Math.sin(w), ponta = pBase + amp * 1.15 * Math.sin(w - 0.75);

    /* curvas: a variação do rumo inclina as asas; ao mudar de lado também */
    if (voa) {
      var r = Math.atan2(vy, vx), d = r - rumo;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      curva = aproxima(curva, Math.max(-0.35, Math.min(0.35, d / Math.max(dt, 0.008) * 0.04)), 5, dt);
      rumo = r;
    } else curva = aproxima(curva, 0, 3, dt);
    /* viragem como uma mola amortecida: arranca devagar, roda e trava sem saltos (~0,6 s) */
    vLado += ((alvoLado - lado) * 36 - vLado * 12) * dt;
    lado += vLado * dt;
    var banco = -vLado * 0.075 + curva;                              /* ao virar, inclina as asas aos poucos; >0: asa esquerda sobe */
    /* perspetiva 3/4: a asa do lado da cabeça fica mais curta e um pouco mais alta (está mais longe),
       a do lado da cauda fica inteira — assim a silhueta não é simétrica (não parece um bigode) */
    var longe = 0.16 * lado;                                         /* >0: a asa esquerda é a de longe */
    var e = pousa * pousa * pousa * (pousa * (pousa * 6 - 15) + 10);   /* curva suave: arranca e chega devagar */
    var abreV = abre * (1 - e);                                      /* ao pousar, as asas dobram-se */
    asaEsq.setAttribute("d", asa(-1, sobe + banco + longe * 0.6, ponta + banco * 1.3 + longe * 0.4, abreV, 0.84 - longe));
    asaDir.setAttribute("d", asa(1, sobe - banco - longe * 0.6, ponta - banco * 1.3 - longe * 0.4, abreV, 0.84 + longe));
    var sx = lado;                                                   /* a meio da viragem vê-se de frente (corpo estreito), sem saltos */
    /* asas: encolhem e recolhem para o dorso da gaivota em pé */
    var asT = "translate(" + f(50 + 2 * e * sx) + " " + f(26.4 - 1.8 * e) + ") scale(" + f(1 - 0.88 * e) + " " + f(1 - 0.75 * e) + ") translate(-50 -26.4)";
    asasG.setAttribute("transform", asT); asasG2.setAttribute("transform", asT);
    /* corpo: cada ponto passa do desenho em voo para o desenho em pé */
    var d = "", k = 0;
    for (var m = 0; m < MOLDE.length; m += 2) {
      d += MOLDE[m];
      for (var q = 0; q < MOLDE[m + 1]; q += 2, k += 2) {
        d += f(50 + (NV[k] + (NP[k] - NV[k]) * e - 50) * sx) + " " + f(NV[k + 1] + (NP[k + 1] - NV[k + 1]) * e) + " ";
      }
    }
    corpo.setAttribute("d", d + "Z");
    /* patas: só na segunda metade, crescem da barriga até ao chão */
    var pp = Math.max(0, Math.min(1, (e - 0.5) / 0.5));
    if (pp < 0.02) patas.setAttribute("d", "");
    else {
      var dp = "";
      PATAS.forEach(function (P) {
        var bx = P[0] + (P[2] - P[0]) * pp, by = P[1] + (P[3] - P[1]) * pp;
        var tx = bx + (P[4] - P[2]) * pp, ty = by + (P[5] - P[3]) * pp;
        dp += "M" + f(50 + (P[0] - 50) * sx) + " " + f(P[1]) + " L" + f(50 + (bx - 50) * sx) + " " + f(by) + " L" + f(50 + (tx - 50) * sx) + " " + f(ty) + " ";
      });
      patas.setAttribute("d", dp);
    }

    /* inclinação do corpo: a subir/descer, para o lado da cabeça; balanço nas viragens e curvas */
    var alvoInc = voa || mergulho ? Math.max(-32, Math.min(32, Math.atan2(vy, Math.abs(vx) + 0.001) * 180 / Math.PI * 0.55)) : Math.sin(t / 900) * 3;
    inclina = aproxima(inclina, alvoInc, 5, dt);
    balanco = aproxima(balanco, banco * 14, 6, dt);
    var bob = aPlanar ? Math.sin(t / 700) * 1.2 : -Math.sin(w) * 1.1;   /* o corpo sobe ligeiramente a cada batida */
    rodar = aproxima(rodar, -inclina * lado + balanco, 5, dt);       /* o ângulo final também é suavizado: sem saltos ao virar */
    el.style.transform = "translate(" + f(x - 30) + "px," + f(y - 16.5 + bob * (1 - e)) + "px) rotate(" + f(rodar * (1 - e)) + "deg)";   /* pousada: quieta e direita */
    requestAnimationFrame(desenha);
  }
  /* Leitura (2026-12-22): a gaivota recolhe-se sobre texto, marcadores, botões e listas; pousa uma vez e
     fica quieta — só volta a levantar voo depois de um movimento largo do rato (não a cada pequeno ajuste) */
  var CONTEUDO = 'a, button, input, textarea, select, label, summary, [role="button"], [contenteditable], p, li, h1, h2, h3, h4, h5, dl, table, figcaption, nav, header, footer';
  var ratoEmConteudo = false, aveEmConteudo = false, viuSitio = 0, LARGO = 110;
  window.addEventListener("mousemove", function (e) {
    var tg0 = e.target;
    ratoEmConteudo = !!(tg0.closest && tg0.closest(CONTEUDO));
    el.classList.toggle("em-texto", aveEmConteudo || ratoEmConteudo);
    if (pousa > 0.6 && rx > -50 && Math.abs(e.clientX - rx) < LARGO && Math.abs(e.clientY - ry) < LARGO) return;   /* pousada: pequenos ajustes do rato não a levantam */
    var dx = Math.max(-40, Math.min(40, e.clientX - rx)), dy = Math.max(-40, Math.min(40, e.clientY - ry));
    if (rx < -50) { x = e.clientX + SEGUE_X; y = e.clientY + SEGUE_Y; }   /* primeira vez: aparece já junto ao rato */
    rx = e.clientX; ry = e.clientY; ultimo = performance.now();
    vx = vx * 0.6 + dx * 0.4; vy = vy * 0.6 + dy * 0.4;
    /* só vira depois de andar uns píxeis seguidos para o outro lado */
    empurra = empurra * 0.9 + dx;
    if (empurra > 14) alvoLado = -1; else if (empurra < -14) alvoLado = 1;
    el.classList.add("visivel");
  }, { passive: true });
  document.addEventListener("mouseleave", function () { el.classList.remove("visivel"); });

  /* Cor da gaivota: preta em fundos claros, branca em fundos escuros.
     Vê o que está por baixo do rato (de cima para baixo na pilha de elementos):
     foto ou vídeo → brilho dessa zona da imagem; cor de fundo opaca → brilho dessa cor. */
  var tela = document.createElement("canvas"); tela.width = tela.height = 8;
  var ctx = tela.getContext("2d", { willReadFrequently: true });
  var imagensFundo = {};
  function luz(r, g, b) { return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255; }
  function brilhoMedia(media, rect, px, py, cs) {
    var nw = media.naturalWidth || media.videoWidth, nh = media.naturalHeight || media.videoHeight;
    if (!nw || !nh) return null;
    /* object-fit: cover (o habitual no site) com object-position */
    var esc = Math.max(rect.width / nw, rect.height / nh);
    var pos = ((cs && cs.objectPosition) || "50% 50%").split(" ");
    var ox = (rect.width - nw * esc) * (parseFloat(pos[0]) / 100 || 0.5);
    var oy = (rect.height - nh * esc) * (parseFloat(pos[1] || "50%") / 100 || 0.5);
    var sx = (px - rect.left - ox) / esc, sy = (py - rect.top - oy) / esc, raio = 24 / esc;
    try {
      ctx.clearRect(0, 0, 8, 8);
      ctx.drawImage(media, Math.max(0, sx - raio), Math.max(0, sy - raio), raio * 2, raio * 2, 0, 0, 8, 8);
      var d = ctx.getImageData(0, 0, 8, 8).data, s = 0;
      for (var i = 0; i < d.length; i += 4) s += luz(d[i], d[i + 1], d[i + 2]);
      return s / 64;
    } catch (err) { return null; }
  }
  function brilhoSob(px, py) {
    var pilha = document.elementsFromPoint(px, py);
    for (var i = 0; i < pilha.length; i++) {
      var n = pilha[i];
      if (n === el || el.contains(n)) continue;
      var cs = getComputedStyle(n);
      if (cs.visibility === "hidden" || parseFloat(cs.opacity) < 0.3) continue;
      if (n.tagName === "IMG" || n.tagName === "VIDEO") {
        var v = brilhoMedia(n, n.getBoundingClientRect(), px, py, cs);
        if (v !== null) return v;
      }
      var bi = cs.backgroundImage;
      if (bi && bi !== "none") {
        var m = bi.match(/url\(["']?([^"')]+)["']?\)/);
        if (m) {
          var im = imagensFundo[m[1]];
          if (!im) { im = imagensFundo[m[1]] = new Image(); im.src = m[1]; }
          if (im.complete && im.naturalWidth) { var vb = brilhoMedia(im, n.getBoundingClientRect(), px, py, { objectPosition: cs.backgroundPosition }); if (vb !== null) return vb; }
        }
      }
      var cor = cs.backgroundColor.match(/[\d.]+/g);
      if (cor && (cor.length < 4 || parseFloat(cor[3]) > 0.5)) return luz(+cor[0], +cor[1], +cor[2]);
    }
    return 1;
  }
  var clara = false, ultimaVez = 0;
  function verFundo() {
    if (x < 0) return;
    var b = brilhoSob(x, y);
    var agoraClara = clara ? b < 0.45 : b < 0.34;                   /* só fundos mesmo escuros; histerese: não pisca na fronteira */
    if (agoraClara !== clara) { clara = agoraClara; el.classList.toggle("clara", clara); }
  }
  window.addEventListener("mousemove", function () {
    var t = performance.now();
    if (t - ultimaVez > 90) { ultimaVez = t; verFundo(); }
  }, { passive: true });
  var esperaFundo = null;                                           /* (2026-12-22) durante o scroll lê no máximo de 150 em 150 ms */
  window.addEventListener("scroll", function () {
    if (esperaFundo) return;
    esperaFundo = setTimeout(function () { esperaFundo = null; verFundo(); }, 150);
  }, { passive: true });
  setInterval(verFundo, 400);                                       /* vídeos e diapositivos mudam por baixo */
  requestAnimationFrame(desenha);
})();

/* ---------- Histórias: filtro por tema ----------
   "Todas" mostra a composição editorial; um tema mostra só esses artigos numa grelha simples. */
(function () {
  var comp = document.querySelector("[data-revista]");
  var res = document.querySelector("[data-revista-resultado]");
  var filtro = document.querySelector(".historias-filtro");
  if (!comp || !res || !filtro) return;
  filtro.addEventListener("click", function (ev) {
    var b = ev.target.closest("button[data-tema-filtro]");
    if (!b) return;
    var tema = b.getAttribute("data-tema-filtro");
    filtro.querySelectorAll("button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    res.innerHTML = "";
    if (tema === "todas") { res.hidden = true; comp.hidden = false; return; }
    comp.querySelectorAll('.rv[data-tema="' + tema + '"]').forEach(function (a) { res.appendChild(a.cloneNode(true)); });
    comp.hidden = true; res.hidden = false;
  });
})();

/* Cartões do Wellness: a frase curta fica sempre em duas linhas — a largura máxima é metade do seu comprimento */
document.querySelectorAll(".tratamentos .tratamento p").forEach(function (p) {
  var n = p.textContent.replace(/\s+/g, " ").trim().length;
  p.style.setProperty("--meia-frase", Math.ceil(n / 2) + 2 + "ch");
});

/* Tipografia (regra de design, 2026-11-21): uma frase nova não pode começar com uma só palavra
   no fim de uma linha (ex.: "… cada momento. Técnicas"). Depois de o texto estar paginado,
   mede cada início de frase; se a 1.ª palavra ficou sozinha no fim da linha e a 2.ª passou
   para a linha seguinte, troca o espaço antes da frase por uma quebra de linha.
   Volta a calcular quando a largura da janela muda. */
(function () {
  var SEL = "p, li, dd, blockquote";
  var FIM = /[.!?…][»"”’)]?( )(?=\S)/g;

  function limpa(el) {
    var bs = el.querySelectorAll("br.quebra-frase");
    if (!bs.length) return;
    bs.forEach(function (b) { b.replaceWith(document.createTextNode(" ")); });
    el.normalize();
  }

  function caixa(no, a, b) {
    var r = document.createRange();
    r.setStart(no, a); r.setEnd(no, b);
    var rs = r.getClientRects();
    return rs.length ? rs : null;
  }

  function corrigeUma(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), no;
    while ((no = w.nextNode())) {
      var t = no.data, m;
      FIM.lastIndex = 0;
      while ((m = FIM.exec(t))) {
        var esp = m.index + m[0].length - 1;      // posição do espaço antes da frase
        var s = esp + 1;
        var e1 = t.indexOf(" ", s);
        if (e1 < 0) continue;                      // 1.ª palavra continua noutro nó: ignora
        var e2 = t.indexOf(" ", e1 + 1);
        if (e2 < 0) e2 = t.length;
        if (e2 <= e1 + 1) continue;
        var r1 = caixa(no, s, e1), r2 = caixa(no, e1 + 1, e2);
        if (!r1 || !r2) continue;
        var a = r1[r1.length - 1], b = r2[0];
        if (b.top - a.top > a.height * 0.5) {     // a 2.ª palavra caiu para a linha seguinte
          var resto = no.splitText(esp);
          resto.deleteData(0, 1);
          var br = document.createElement("br");
          br.className = "quebra-frase";
          resto.parentNode.insertBefore(br, resto);
          return true;
        }
      }
    }
    return false;
  }

  function corrige() {
    document.querySelectorAll(SEL).forEach(function (el) {
      if (!el.offsetParent && getComputedStyle(el).position !== "fixed") return;
      limpa(el);
      for (var i = 0; i < 20 && corrigeUma(el); i++) {}
    });
  }

  var largura = window.innerWidth, t;
  function agenda() { clearTimeout(t); t = setTimeout(corrige, 150); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(corrige); else window.addEventListener("load", corrige);
  window.addEventListener("resize", function () {
    if (window.innerWidth === largura) return;
    largura = window.innerWidth; agenda();
  });
  document.addEventListener("click", function () { clearTimeout(t); t = setTimeout(corrige, 450); });   // separadores, painéis e filtros mostram textos novos
  window.vilalaraQuebrasFrase = corrige;   // para textos que aparecem depois (separadores, painéis)
})();

/* Pilha de fotos (Our Heritage): o progresso do scroll dentro da secção (0 → 1) abre a pilha.
   Cada foto sai um pouco depois da anterior; o título aparece quando a pilha já se abriu. */
(function () {
  var secs = document.querySelectorAll("[data-pilha]");
  if (!secs.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  function suave(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function limita(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function atualiza() {
    secs.forEach(function (sec) {
      var r = sec.getBoundingClientRect(), vh = window.innerHeight;
      var total = r.height - vh;
      var p = limita(-r.top / (total * 0.8));          // abre nos primeiros 80% e fica parado no fim
      var fotos = sec.querySelectorAll(".pilha__foto"), n = fotos.length;
      fotos.forEach(function (f, i) {
        var atraso = (i / n) * 0.35;
        f.style.setProperty("--p", suave(limita((p - atraso) / 0.65)).toFixed(4));
      });
      sec.style.setProperty("--titulo", limita((p - 0.55) / 0.3).toFixed(3));
    });
  }
  var pedido = false;
  function agenda() { if (!pedido) { pedido = true; requestAnimationFrame(function () { pedido = false; atualiza(); }); } }
  window.addEventListener("scroll", agenda, { passive: true });
  window.addEventListener("resize", agenda);
  atualiza();
})();

/* Privacidade / cookies (RGPD, 2026-11-22). Maqueta do que a plataforma de consentimento real fará.
   Uma bola discreta no canto inferior direito abre, ao centro, as "Definições de privacidade":
   categorias com interruptor (Marketing, Funcionais, Essenciais sempre ativos) e três botões com
   o mesmo peso (Guardar definições · Rejeitar · Aceitar todos). Na 1.ª visita abre sozinho (é preciso
   perguntar antes de usar cookies não essenciais). A escolha fica em localStorage ("vl-cookies"). */
(function () {
  var CHAVE = "vl-cookies";
  function lida() { try { return JSON.parse(localStorage.getItem(CHAVE) || "null"); } catch (e) { return null; } }
  function grava(v) { v.data = Date.now(); try { localStorage.setItem(CHAVE, JSON.stringify(v)); } catch (e) {} }
  var CATS = [
    { id: "marketing", nome: "Marketing", texto: "Usadas por parceiros de publicidade para mostrar anúncios adequados aos seus interesses.", detalhe: "Ex.: Meta Pixel, Google Ads. Só são ativadas com a sua autorização." },
    { id: "funcionais", nome: "Funcionais", texto: "Ajudam-nos a perceber como o site é usado, para medir e melhorar o desempenho.", detalhe: "Ex.: estatísticas de visitas (Google Analytics). Só são ativadas com a sua autorização." },
    { id: "essenciais", nome: "Essenciais", texto: "Necessárias para o site funcionar, como guardar esta escolha ou o idioma.", detalhe: "Não podem ser desligadas." }
  ];
  var bola = document.createElement("button");
  bola.type = "button";
  bola.className = "privacidade-bola";
  bola.setAttribute("aria-label", "Definições de privacidade");
  bola.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 2 4 5v6c0 5 3.4 9.4 8 11 4.6-1.6 8-6 8-11V5l-8-3z" fill="currentColor"/><path d="m8.5 12 2.4 2.4 4.6-4.8" fill="none" stroke="#2b2b2b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.appendChild(bola);

  var fundo, ultimoFoco;
  function fecha() { if (!fundo) return; fundo.remove(); fundo = null; document.documentElement.classList.remove("privacidade-aberta"); if (ultimoFoco) ultimoFoco.focus(); }
  function abre() {
    if (fundo) return;
    ultimoFoco = document.activeElement;
    var atual = lida() || { marketing: false, funcionais: false };
    fundo = document.createElement("div");
    fundo.className = "privacidade-fundo";
    fundo.innerHTML =
      '<section class="privacidade" role="dialog" aria-modal="true" aria-labelledby="privacidade-titulo">' +
        '<button type="button" class="privacidade__fechar" data-p="fechar" aria-label="Fechar"></button>' +
        '<img class="privacidade__logo" src="assets/img/marca/logo-escuro.png" alt="Vilalara Grand Hotel Algarve">' +
        '<h2 class="privacidade__titulo" id="privacidade-titulo">Definições de&nbsp;privacidade</h2>' +
        '<p class="privacidade__texto">Aqui pode escolher que tecnologias de&nbsp;terceiros podem recolher e&nbsp;tratar dados pessoais enquanto visita o&nbsp;site.</p>' +
        '<p class="privacidade__ligacoes"><a href="politica-privacidade.html">Política de&nbsp;Privacidade</a><a href="politica-cookies.html">Política de&nbsp;Cookies</a><a href="termos-condicoes.html">Termos &amp;&nbsp;Condições</a></p>' +
        '<div class="privacidade__lista">' + CATS.map(function (c) {
          var fixo = c.id === "essenciais", on = fixo || !!atual[c.id];
          return '<div class="privacidade__cat">' +
            '<div class="privacidade__cab">' +
              '<div><p class="privacidade__nome">' + c.nome + '</p><p class="privacidade__desc">' + c.texto + '</p></div>' +
              '<label class="interruptor"><input type="checkbox" name="' + c.id + '"' + (on ? " checked" : "") + (fixo ? " disabled" : "") + '><span aria-hidden="true"></span><span class="sr-only">' + c.nome + '</span></label>' +
              '<button type="button" class="privacidade__mais" data-p="mais" aria-expanded="false" aria-label="Mais sobre ' + c.nome + '"></button>' +
            '</div>' +
            '<p class="privacidade__detalhe" hidden>' + c.detalhe + '</p>' +
          '</div>';
        }).join("") + '</div>' +
        '<div class="privacidade__botoes">' +
          '<button type="button" data-p="guardar">Guardar definições</button>' +
          '<button type="button" data-p="rejeitar">Rejeitar</button>' +
          '<button type="button" data-p="aceitar">Aceitar todos</button>' +
        '</div>' +
      '</section>';
    document.body.appendChild(fundo);
    document.documentElement.classList.add("privacidade-aberta");
    var caixa = fundo.querySelector(".privacidade");
    fundo.querySelector("[data-p=fechar]").focus();
    fundo.addEventListener("click", function (e) {
      if (e.target === fundo) { if (lida()) fecha(); return; }
      var b = e.target.closest("[data-p]"); if (!b) return;
      var a = b.getAttribute("data-p");
      if (a === "mais") {
        var d = b.closest(".privacidade__cat").querySelector(".privacidade__detalhe");
        d.hidden = !d.hidden; b.setAttribute("aria-expanded", d.hidden ? "false" : "true");
      } else if (a === "guardar") {
        grava({ marketing: caixa.querySelector("[name=marketing]").checked, funcionais: caixa.querySelector("[name=funcionais]").checked }); fecha();
      } else if (a === "rejeitar") { grava({ marketing: false, funcionais: false }); fecha(); }
      else if (a === "aceitar") { grava({ marketing: true, funcionais: true }); fecha(); }
      else if (a === "fechar") { if (!lida()) grava({ marketing: false, funcionais: false }); fecha(); }   // fechar sem escolher = só essenciais
    });
    fundo.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { if (!lida()) grava({ marketing: false, funcionais: false }); fecha(); }
      if (e.key === "Tab") {   // o foco fica dentro do popup
        var f = caixa.querySelectorAll("button, a, input:not([disabled])"), p = f[0], u = f[f.length - 1];
        if (e.shiftKey && document.activeElement === p) { e.preventDefault(); u.focus(); }
        else if (!e.shiftKey && document.activeElement === u) { e.preventDefault(); p.focus(); }
      }
    });
  }
  bola.addEventListener("click", abre);
  // ligação no rodapé para abrir as definições
  document.querySelectorAll('.rodape a[href="politica-cookies.html"]').forEach(function (a) {
    var li = a.closest("li"); if (!li) return;
    var novo = document.createElement("li");
    novo.innerHTML = '<button type="button" class="rodape__cookies">Definições de&nbsp;cookies</button>';
    li.parentNode.insertBefore(novo, li.nextSibling);
    novo.querySelector("button").addEventListener("click", abre);
  });
  if (!lida()) setTimeout(abre, 900);
})();

/* Vídeo da home: botão para pausar / retomar (acessibilidade: movimento que dura mais de 5 s tem de poder parar) */
document.querySelectorAll("[data-video-pausa]").forEach(function (b) {
  var v = b.closest("section").querySelector("video");
  if (!v) { b.remove(); return; }
  function mostra() {
    var parado = v.paused;
    b.classList.toggle("video-pausa--parado", parado);
    b.setAttribute("aria-pressed", parado ? "true" : "false");
    b.querySelector(".sr-only").textContent = parado ? "Retomar o vídeo" : "Pausar o vídeo";
  }
  b.addEventListener("click", function () {
    if (v.paused) { delete v.dataset.pausadoPeloUtilizador; var p = v.play(); if (p && p.catch) p.catch(function () {}); }
    else { v.dataset.pausadoPeloUtilizador = "1"; v.pause(); }
  });
  v.addEventListener("play", mostra); v.addEventListener("pause", mostra); mostra();
});

/* Heróis das categorias: se a foto ainda não carregou, fica invisível e entra com fade (sem mancha castanha) */
document.querySelectorAll(".slide.landing .slide__media img").forEach(function (img) {
  if (img.complete && img.naturalWidth) return;
  img.classList.add("a-carregar");
  function pronta() { img.classList.remove("a-carregar"); }
  img.addEventListener("load", pronta, { once: true });
  img.addEventListener("error", pronta, { once: true });
});
