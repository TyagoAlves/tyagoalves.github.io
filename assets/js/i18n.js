/* Native client-side i18n (PT-BR / EN) — zero external services, instant full-page switch */
(function () {
  var LANG_KEY = "ta-lang";
  var origTextMap = new WeakMap();
  var origPlaceholderMap = new WeakMap();

  var EXACT_EN = {
    "Loja": "Store",
    "Projetos": "Projects",
    "Guias": "Guides",
    "Vídeos": "Videos",
    "Sobre": "About",
    "Contato": "Contact",
    "Início": "Home",
    "Blog & Guias": "Blog & Guides",
    "Explorar produtos": "Explore products",
    "Explorar a Loja →": "Browse Store →",
    "Pedir orçamento": "Request a quote",
    "Solicitar orçamento →": "Request a quote →",
    "Enviar e-mail direto": "Send direct email",
    "Ver todos os projetos →": "View all projects →",
    "Ver catálogo completo →": "View full catalog →",
    "Ver trajetória completa →": "View full background →",
    "Abrir página Sobre →": "Open About page →",
    "Abrir página →": "Open page →",
    "Abrir ao vivo →": "Open live →",
    "Abrir ao vivo": "Open live",
    "Ver no GitHub →": "View on GitHub →",
    "Ver no GitHub": "View on GitHub",
    "Abrir perfil no GitHub →": "Open GitHub profile →",
    "Conectar no LinkedIn →": "Connect on LinkedIn →",
    "Abrir canal no YouTube →": "Open YouTube channel →",
    "Abrir Instagram →": "Open Instagram →",
    "Abrir TikTok →": "Open TikTok →",
    "Copiar e-mail": "Copy email",
    "Todos": "All",
    "Cursos": "Courses",
    "Sites": "Sites",
    "Produtos": "Products",
    "Objetos": "Objects",
    "Serviços": "Services",
    "Navegação": "Navigation",
    "Projetos em Destaque": "Featured Projects",
    "Destaques para Recrutadores": "Featured for Recruiters",
    "Projetos recentes": "Recent Projects",
    "Sobre mim & Carreira": "About Me & Career",
    "Sobre mim": "About Me",
    "Tecnologias & Ferramentas": "Technologies & Tools",
    "Linguagens": "Languages",
    "Frameworks & Apps": "Frameworks & Apps",
    "Dados, Segurança & Infra": "Data, Security & Infra",
    "Experiência:": "Experience:",
    "Foco atual:": "Current focus:",
    "No YouTube:": "On YouTube:",
    "Certificação": "Certification",
    "Atuação": "Role",
    "Engenharia": "Engineering",
    "Projetos públicos": "Public projects",
    "Projetos & guias publicados": "Published projects & guides",
    "Canais de vídeo": "Video channels",
    "Atuação presencial & remota": "On-site & remote",
    "Foco em privacidade & offline": "Privacy & offline focus",
    "Certificação Foundation": "Foundation certification",
    "Conheça a Loja do Tyago": "Explore Tyago's Store",
    "Olá, eu sou o Tyago Alves": "Hi, I'm Tyago Alves",
    "Vamos conversar": "Get in Touch",
    "E-mail direto": "Direct Email",
    "Trajetória completa →": "Full background →",
    "Entrar em contato": "Get in touch",
    "Ver projetos": "View projects",
    "Catálogo completo": "Full catalog",
    "Ofertas em destaque": "Featured offers",
    "Explore por frente": "Browse by category",
    "Como funciona": "How it works",
    "Buscar": "Search",
    "Limpar": "Clear",
    "Ordenar:": "Sort:",
    "Relevância": "Relevance",
    "Menor preço": "Lowest price",
    "Maior preço": "Highest price",
    "Frente:": "Category:",
    "Origem:": "Origin:",
    "Próprios": "Original",
    "Afiliados": "Affiliate",
    "Claro": "Light",
    "Escuro": "Dark",
    "Perguntas frequentes": "FAQ",
    "Armazenamento e privacidade": "Storage and privacy",
    "O que o projeto resolve": "What this project solves",
    "Como usar": "How to use",
    "Ficha técnica": "Specs",
    "Outros projetos no blog": "Other projects",
    "Comentários": "Comments",
    "← Todos os projetos": "← All projects",
    "Ver detalhes": "View details",
    "© 2026 Tyago Alves · Projetos Open Source": "© 2026 Tyago Alves · Open Source Projects",
    "Pausar": "Pause",
    "Reproduzir": "Play",
    "Anterior": "Previous",
    "Próximo": "Next",
    "Ir para o app →": "Open app →",
    "Ir para o app": "Open app",
    "Saiba mais →": "Learn more →",
    "Saiba mais": "Learn more",
    "Ver guia →": "View guide →",
    "Ver guia": "View guide",
    "Ver vídeo →": "Watch video →",
    "Ver vídeo": "Watch video",
    "Ver no YouTube": "Watch on YouTube",
    "Assistir no YouTube": "Watch on YouTube",
    "Assistir no Instagram": "Watch on Instagram",
    "Assistir no TikTok": "Watch on TikTok",
    "Redes sociais": "Social media",
    "Links úteis": "Useful links",
    "Voltar ao início": "Back to home",
    "Página não encontrada": "Page not found",
    "Suporte & Infraestrutura": "Support & Infrastructure",
    "Gestão de Incidentes & Processos": "Incident & Process Management",
    "Desenvolvimento, IA Local & Segurança": "Development, Local AI & Security",
    "Analista de Processos (Ticket Manager) & Desenvolvedor": "Process Analyst (Ticket Manager) & Developer",
    "Aplicações web": "Web apps",
    "Ferramentas Linux": "Linux tools",
    "Segurança & Rede": "Security & Network",
    "Automação": "Automation",
    "Utilitários": "Utilities",
    "Serviços & Setup": "Services & Setup",
    "Scripts": "Scripts",
    "E-books": "E-books",
    "Templates": "Templates",
    "Hardware": "Hardware",
    "Mais vendidos": "Best sellers",
    "Em destaque": "Featured",
    "Novo": "New",
    "Grátis": "Free",
    "Sob consulta": "Quote on request"
  };

  var PHRASE_EN = [
    ["Mostrando ", "Showing "],
    [" de ", " of "],
    [" projetos", " projects"],
    [" projeto", " project"],
    [" itens no catálogo", " items in catalog"],
    ["Buscar projeto", "Search project"],
    ["Buscar guia", "Search guide"],
    ["Buscar cursos, templates, scripts, serviços...", "Search courses, templates, scripts, services..."],
    ["Blog de tecnologia, guias de Linux e projetos open source — de Brasília para a comunidade dev.", "Tech blog, Linux guides, and open-source projects — from Brasília to the dev community."],
    ["De suporte técnico, infraestrutura e gestão de incidentes (ITIL 4) para engenharia de software — resolvendo problemas reais com foco em arquitetura, automação e privacidade.", "From technical support, infrastructure, and incident management (ITIL 4) to software engineering — solving real-world problems with architecture, automation, and privacy."],
    ["Atualizações recentes em ferramentas Linux, administração de sistemas, IA local e produtividade.", "Recent updates across Linux tools, systems administration, local AI, and productivity apps."],
    ["Templates estáticos local-first, scripts prontos, utilitários web offline, cursos selecionados, periféricos testados e setups Linux sob medida — tudo em um catálogo direto, com transparência e resposta em até 1 dia útil.", "Local-first static templates, ready-to-use scripts, offline web utilities, curated courses, tested peripherals, and custom Linux setups — direct catalog with transparent pricing and replies within 1 business day."],
    ["Estudante de Análise e Desenvolvimento de Sistemas e Analista de Processos (Ticket Manager) em Brasília, DF — transformando problemas reais em software aberto e ferramentas úteis para Linux.", "Systems Analysis student and Process Analyst (Ticket Manager) based in Brasília, Brazil — turning real-world operational problems into open-source software and practical Linux tools."],
    ["Fique à vontade para mandar dúvidas sobre qualquer guia, sugerir melhorias nos projetos, trocar ideias sobre Linux e automação ou pedir um orçamento.", "Feel free to ask about any guide, suggest project improvements, chat about Linux and automation, or request a quote."],
    ["Resposta em até 1 dia útil", "Reply within 1 business day"],
    ["Painel local-first para controle de filamentos, fila de impressão, biblioteca de objetos, calculadora de preço e vendas.", "Local-first dashboard for filament tracking, print queue, 3D object library, price calculator, and sales."],
    ["Gerenciador de Tarefas em Python (tkinter + psutil) com barra de tarefas leve sem Copilot.", "Task Manager in Python (tkinter + psutil) with a lightweight taskbar free of Copilot."],
    ["Utilitário local em PowerShell 5.1 e Windows Forms para provisionamento, auditoria e espelhamento de grupos no Active Directory.", "Local PowerShell 5.1 & Windows Forms utility for Active Directory provisioning, auditing, and group mirroring."],
    ["Editor gráfico local-first e open source em Rust/Tauri com foco em performance e autonomia.", "Local-first open-source graphic editor built with Rust/Tauri focused on performance and autonomy."],
    ["Temporizador desktop com widget flutuante e histórico persistido localmente em SQLite.", "Desktop Pomodoro timer with floating widget and local SQLite history."],
    ["Arquitetura de firewall e segurança de rede baseada em FreeBSD e Packet Filter.", "Firewall and network security architecture based on FreeBSD and Packet Filter."],
    ["Ditado offline, captura de tela, OCR e histórico de área de transferência nativos no Linux.", "Offline dictation, screenshot, OCR, and clipboard history natively on Linux."]
  ];

  function detectLang() {
    try {
      var saved = localStorage.getItem(LANG_KEY);
      if (saved === "en") return "en";
      if (saved === "pt" || saved === "pt-BR") return "pt-BR";
    } catch (_) {}
    var nav = (navigator.language || navigator.userLanguage || "pt-BR").toLowerCase();
    return nav.indexOf("pt") === 0 ? "pt-BR" : "en";
  }

  function translateString(s) {
    var trimmed = s.trim();
    if (!trimmed) return s;
    if (Object.prototype.hasOwnProperty.call(EXACT_EN, trimmed)) {
      return s.replace(trimmed, EXACT_EN[trimmed]);
    }
    var out = s;
    for (var i = 0; i < PHRASE_EN.length; i++) {
      if (out.indexOf(PHRASE_EN[i][0]) !== -1) {
        out = out.split(PHRASE_EN[i][0]).join(PHRASE_EN[i][1]);
      }
    }
    return out;
  }

  function shouldSkip(node) {
    var el = node.parentElement;
    if (!el) return true;
    var tag = el.tagName;
    if (tag === "SCRIPT" || tag === "STYLE" || tag === "CODE" || tag === "PRE" || tag === "TEXTAREA" || tag === "NOSCRIPT") return true;
    if (el.id === "ta-lang-toggle" || el.closest("#ta-lang-toggle")) return true;
    if (el.closest(".ta-terminal-prompt")) return true;
    return false;
  }

  function applyLang(lang) {
    var target = lang === "en" ? "en" : "pt-BR";
    document.documentElement.lang = target;

    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      if (shouldSkip(node)) continue;
      if (!origTextMap.has(node)) {
        origTextMap.set(node, node.nodeValue);
      }
      var orig = origTextMap.get(node);
      if (target === "pt-BR") {
        if (node.nodeValue !== orig) node.nodeValue = orig;
      } else {
        var next = translateString(orig);
        if (node.nodeValue !== next) node.nodeValue = next;
      }
    }

    document.querySelectorAll("input[placeholder]").forEach(function (inp) {
      if (!origPlaceholderMap.has(inp)) {
        origPlaceholderMap.set(inp, inp.getAttribute("placeholder") || "");
      }
      var origPh = origPlaceholderMap.get(inp);
      inp.setAttribute("placeholder", target === "pt-BR" ? origPh : translateString(origPh));
    });

    var langBtn = document.getElementById("ta-lang-toggle");
    if (langBtn) {
      var lbl = langBtn.querySelector("span:last-child");
      if (lbl) lbl.textContent = target === "en" ? "EN" : "PT-BR";
      langBtn.setAttribute("data-lang", target);
    }
  }

  window.__taSetLang = function (lang) {
    var next = lang === "en" ? "en" : "pt-BR";
    try { localStorage.setItem(LANG_KEY, next); } catch (_) {}
    applyLang(next);
    try {
      window.dispatchEvent(new CustomEvent("ta:langchange", { detail: { lang: next } }));
    } catch (_) {}
  };

  window.__taGetLang = detectLang;

  function init() {
    applyLang(detectLang());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
