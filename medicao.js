// Medição das páginas do Bruno (link da bio, site pessoal e página de venda). Um arquivo só pras três.
// Visitas: Vercel Analytics, sem cookie, carrega pelo HTML. Clarity e pixel da Meta: só depois que a pessoa aceita.
// Sem os números abaixo, o serviço fica desligado e o aviso nem aparece.
(() => {
  const CLARITY = "1008ggow106"; // código do projeto no Clarity (letras e números)
  const PIXEL = "2622929588211210"; // identificação do conjunto de dados da Meta (só números)

  const eu = document.currentScript, tema = eu?.dataset.tema || "escuro", pagina = eu?.dataset.pagina || "pagina";
  const temClarity = /^[a-z0-9]{6,20}$/.test(CLARITY), temPixel = /^\d{10,20}$/.test(PIXEL);
  const CHAVE = "bc-medicao", VALE = 180 * 864e5; // pergunta de novo depois de 6 meses
  const guarda = v => { try { localStorage.setItem(CHAVE, JSON.stringify({ v, em: Date.now() })); } catch {} };
  const escolha = () => { try { const e = JSON.parse(localStorage.getItem(CHAVE)); return e && Date.now() - e.em < VALE ? e.v : null; } catch { return null; } };
  const nasceu = (tag, props = {}, ...filhos) => { const e = Object.assign(document.createElement(tag), props); e.append(...filhos); return e; };

  // segurança: onde a página exige, só estes endereços podem virar script. Texto virando HTML continua proibido
  const HOSTS = ["connect.facebook.net", "www.clarity.ms", "scripts.clarity.ms"];
  const confere = u => { const x = new URL(u, location.href); if (x.protocol === "https:" && HOSTS.includes(x.hostname)) return x.href; throw new TypeError("script de fora barrado"); };
  let regra = { createScriptURL: confere };
  if (window.trustedTypes) try { regra = trustedTypes.createPolicy("default", { createScriptURL: confere }); } catch {}
  const carrega = url => document.head.append(nasceu("script", { async: true, src: regra.createScriptURL(url) }));

  let ligado = false;
  function liga() {
    if (ligado) return; ligado = true;
    if (temClarity) {
      window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
      clarity("consentv2", { ad_Storage: "denied", analytics_Storage: "granted" });
      clarity("set", "pagina", pagina);
      carrega("https://www.clarity.ms/tag/" + CLARITY);
    }
    if (temPixel) {
      const f = window.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
      window._fbq = f; f.push = f; f.loaded = true; f.version = "2.0"; f.queue = [];
      fbq("set", "autoConfig", false, PIXEL); // a Meta só recebe os eventos escritos aqui, não o que ela achar na página
      fbq("init", PIXEL); fbq("track", "PageView");
      if (pagina === "venda") fbq("track", "ViewContent", { content_name: "Pacote Skills Virais", value: 57, currency: "BRL" });
      carrega("https://connect.facebook.net/en_US/fbevents.js");
    }
  }

  // cliques: vai o nome do botão e o site de destino, nunca o que a pessoa digita
  document.addEventListener("click", e => {
    const b = e.target.closest?.("a,button,summary"); if (!ligado || !b || b.closest(".med")) return;
    const botao = (b.dataset.medir || b.getAttribute("aria-label") || b.textContent).replace(/\s+/g, " ").trim().slice(0, 60) || b.tagName;
    let destino = ""; try { if (b.href) destino = new URL(b.href).hostname; } catch {}
    const tipo = destino === "wa.me" ? "whatsapp" : destino === "pay.cakto.com.br" ? "ir para o checkout" : "clique: " + botao;
    if (temClarity) clarity("event", tipo);
    if (temPixel) destino === "wa.me" ? fbq("track", "Contact", { pagina }) : fbq("trackCustom", destino === "pay.cakto.com.br" ? "IrParaCheckout" : "Clique", { pagina, botao, destino });
  }, true);

  function desliga() { // a pessoa mudou de ideia: apaga os cookies e recarrega sem os rastreadores
    guarda("nao");
    const partes = location.hostname.split("."), doms = [""].concat(partes.map((_, i) => "; domain=." + partes.slice(i).join(".")));
    for (const c of ["_clck", "_clsk", "_fbp", "_fbc"]) for (const d of doms) document.cookie = `${c}=; max-age=0; path=/${d}`;
    if (ligado) location.reload();
  }

  function pergunta() {
    document.querySelector(".med")?.remove();
    const nao = nasceu("button", { type: "button", textContent: "Recusar" }), sim = nasceu("button", { type: "button", textContent: "Aceitar" });
    const caixa = nasceu("section", { className: "med med-" + tema },
      nasceu("p", {}, "Posso usar cookies para ver como esta página é usada e medir meus anúncios? ", nasceu("a", { href: "privacidade.html", textContent: "Saiba mais" })),
      nasceu("div", {}, nao, sim));
    caixa.setAttribute("aria-label", "Aviso de cookies");
    nao.onclick = () => { caixa.remove(); desliga(); };
    sim.onclick = () => { caixa.remove(); guarda("sim"); liga(); };
    document.body.append(caixa);
  }

  const comeca = () => {
    const estado = document.querySelector("[data-med-estado]"), mudar = document.querySelector("[data-med-mudar]");
    if (estado) { // página de privacidade: mostra a escolha e deixa mudar
      const mostra = () => { const e = escolha(); estado.textContent = e === "sim" ? "Você aceitou os cookies." : e === "nao" ? "Você recusou os cookies." : "Você ainda não escolheu. Nenhum cookie de medição está ativo."; mudar.textContent = e === "sim" ? "Recusar agora" : "Aceitar"; };
      mudar.onclick = () => { escolha() === "sim" ? desliga() : guarda("sim"); mostra(); }; mostra(); return; // nesta página nada é ligado
    }
    if (!temClarity && !temPixel) return;
    const e = navigator.globalPrivacyControl ? "nao" : escolha(); // navegador que já pede pra não rastrear conta como recusa
    if (e === "sim") return liga(); if (e) return;
    if (pagina !== "venda") return pergunta();
    let relogio; const mostra = () => { clearTimeout(relogio); removeEventListener("scroll", mostra); pergunta(); }; // na venda, não cobre o botão de compra na abertura
    addEventListener("scroll", mostra, { passive: true }); relogio = setTimeout(mostra, 8000);
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", comeca) : comeca();
})();
