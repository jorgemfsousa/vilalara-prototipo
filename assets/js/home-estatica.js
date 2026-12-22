/* Homepage estática (2026-12-04, a partir do teste 2) — ao passar o rato numa categoria, o hero inteiro troca
   para a foto dela (por cima do vídeo); ao sair da barra volta o vídeo. Ao clicar, a foto já está
   no sítio do hero da página: sobe a faixa branca e a página abre sem salto. Só em computador. */
(function () {
  // computador: o hero troca ao passar o rato; telemóvel/tablet: as categorias ficam em lista sobre o vídeo
  // e, ao tocar, a foto aparece e a página abre com a mesma transição (2026-12-05)
  var html = document.documentElement;
  html.classList.add("home-estatica");
  window.scrollTo(0, 0);

  var menu = document.querySelector(".menu-categorias");
  if (!menu) return;
  var ligacoes = Array.prototype.slice.call(menu.querySelectorAll("a[data-abre-categoria]"));

  var camada = document.createElement("div");
  camada.className = "hero-troca";
  camada.setAttribute("aria-hidden", "true");
  document.getElementById("home").appendChild(camada);
  var fotos = {};
  ligacoes.forEach(function (a) {
    var id = a.getAttribute("data-abre-categoria");
    var slide = document.getElementById(id);
    var img = slide && slide.querySelector(".slide__media img");
    if (!img) return;
    var f = document.createElement("img");
    f.decoding = "async";
    f.src = img.getAttribute("src");
    // (2026-12-22) fica já pronta a desenhar: sem isto a primeira troca de cada foto engasgava
    if (f.decode) f.decode().catch(function () {});
    f.alt = "";
    f.style.objectPosition = (slide.querySelector(".slide__media").style.getPropertyValue("--foco") || "50% 50%").trim();
    camada.appendChild(f);
    fotos[id] = { img: f, faixa: slide.hasAttribute("data-landing-faixa") };
    // Leitura (2026-12-22): ao passar o rato aparece o nome da secção e a frase do topo da página dela
    // (os mesmos textos e a mesma posição do banner da página, por isso a entrada continua sem salto)
    if (id !== "60-aniversario") {
      var nome = slide.getAttribute("data-landing-nome") || a.textContent;
      var tit = slide.getAttribute("data-landing-titulo"), scr = slide.getAttribute("data-landing-script");
      var leg = document.createElement("div");
      leg.className = "hero-troca__legenda";
      leg.innerHTML = '<p class="hero-quarto__nome"></p>' + (tit ? '<p class="hero-quarto__titulo">' + tit + (scr ? ' <span class="intro__script">' + scr + '</span>' : '') + '</p>' : '');
      leg.firstChild.innerHTML = nome;
      if (!slide.hasAttribute("data-landing-faixa")) leg.style.top = "50svh";
      camada.appendChild(leg);
      fotos[id].legenda = leg;
    }
    // 60.º Aniversário: o selo aparece a branco no mesmo sítio onde está dentro da página
    if (id === "60-aniversario") {
      var selo = document.createElement("img");
      selo.className = "hero-troca__selo";
      selo.src = "assets/img/60-anos/selo-60.svg";
      selo.alt = "";
      camada.appendChild(selo);
      fotos[id].selo = selo;
    }
  });

  var aAbrir = false, saida;
  function mostra(id) {
    if (aAbrir || !fotos[id]) return;
    clearTimeout(saida);
    Object.keys(fotos).forEach(function (k) { fotos[k].img.classList.toggle("ativa", k === id); if (fotos[k].selo) fotos[k].selo.classList.toggle("ativa", k === id); if (fotos[k].legenda) fotos[k].legenda.classList.toggle("ativa", k === id); });
    html.classList.add("a-escolher");
  }
  function esconde() {
    if (aAbrir) return;
    // pequena espera: ao passar de uma categoria para a seguinte não pisca o vídeo
    saida = setTimeout(function () {
      Object.keys(fotos).forEach(function (k) { fotos[k].img.classList.remove("ativa"); if (fotos[k].selo) fotos[k].selo.classList.remove("ativa"); if (fotos[k].legenda) fotos[k].legenda.classList.remove("ativa"); });
      html.classList.remove("a-escolher");
    }, 120);
  }
  ligacoes.forEach(function (a) {
    var id = a.getAttribute("data-abre-categoria");
    a.addEventListener("mouseenter", function () { mostra(id); });
    a.addEventListener("focus", function () { mostra(id); });
    a.addEventListener("mouseleave", esconde);
    a.addEventListener("blur", esconde);
  });

  // clique: a foto já está no sítio; sobe a faixa e muda de página (substitui a transição antiga)
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest(".menu-categorias a[data-abre-categoria]");
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); e.stopPropagation();
    if (aAbrir) return;
    var id = a.getAttribute("data-abre-categoria"), url = a.getAttribute("href");
    if (!fotos[id]) { location.href = url; return; }
    if (window.scrollY > 0) window.scrollTo(0, 0);   /* se estava a ver o rodapé, volta ao vídeo */
    mostra(id);
    aAbrir = true;
    html.classList.add("a-entrar");
    var espera = 450;
    if (fotos[id].faixa) {
      var faixa = document.createElement("div");
      faixa.className = "faixa-teste";
      if (id === "wellness") faixa.style.background = "var(--cor-wellness-fundo)";   /* página com tema escuro */
      document.body.appendChild(faixa);
      faixa.animate([{ transform: "scaleY(0)" }, { transform: "none" }], { duration: 700, delay: 250, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
      espera = 1100;
    }
    // 60.º Aniversário: a foto dá lugar ao fundo claro e o selo passa de branco a escuro, sem sair do sítio
    if (fotos[id].selo) {
      var fundo = document.createElement("div");
      fundo.className = "hero-troca__fundo";
      camada.insertBefore(fundo, fotos[id].selo);
      void fundo.offsetWidth;
      html.classList.add("a-entrar-60");
      // a página abre com o topo já no lugar (sem animações de entrada lentas)
      try { sessionStorage.setItem("vl-transicao", "revista"); } catch (err) {}
      espera = 650;
    }
    setTimeout(function () { location.href = url; }, espera);
  }, true);

  window.addEventListener("pageshow", function (e) {
    if (!e.persisted) return;
    aAbrir = false;
    html.classList.remove("a-entrar", "a-escolher", "a-entrar-60");
    document.querySelectorAll(".hero-troca__fundo").forEach(function (f) { f.remove(); });
    Object.keys(fotos).forEach(function (k) { fotos[k].img.classList.remove("ativa"); if (fotos[k].selo) fotos[k].selo.classList.remove("ativa"); if (fotos[k].legenda) fotos[k].legenda.classList.remove("ativa"); });
    document.querySelectorAll(".faixa-teste").forEach(function (f) { f.remove(); });
  });
})();
