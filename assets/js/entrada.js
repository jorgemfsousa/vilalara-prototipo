/* Passagem entre páginas (2026-12-23). Vai no <head> das páginas com banner, antes de tudo o resto.
   Sem isto, quando a foto do banner ainda não tinha chegado, via-se a página branca e a foto a entrar depois.
   Aqui a imagem da página anterior fica no ecrã até a foto nova estar pronta (no máximo 2 s).
   Nos browsers sem esta função (pagereveal) a página abre normalmente. */
(function () {
  var html = document.documentElement;
  window.addEventListener("pagereveal", function (e) {
    var vt = e.viewTransition;
    if (!vt) return;
    var fim = function () { window.dispatchEvent(new Event("vl-entrada-fim")); };
    vt.finished.then(fim, fim);
    html.classList.add("entrada-suave");
    var img = document.querySelector(".slide.landing .slide__media img");
    if (img && img.complete && img.naturalWidth) return;
    html.classList.add("espera-foto");
    var solta = function () { html.classList.remove("espera-foto"); };
    setTimeout(solta, 2000);
    var espera = function (i) {
      if (i.decode) i.decode().then(solta, solta);
      else if (i.complete) solta();
      else { i.addEventListener("load", solta, { once: true }); i.addEventListener("error", solta, { once: true }); }
    };
    if (img) espera(img);
    else document.addEventListener("DOMContentLoaded", function () {
      var i = document.querySelector(".slide.landing .slide__media img");
      if (i) espera(i); else solta();
    });
  });
})();
