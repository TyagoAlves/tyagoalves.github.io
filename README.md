# tyagoalves.github.io

Portal pessoal, blog de guias, catálogo de projetos open source e **Tyago Store**, hospedado no **GitHub Pages** em [https://tyagoalves.github.io/](https://tyagoalves.github.io/).

## Arquitetura do repositório

```text
tyagoalves.github.io/
├── index.html                  # Página inicial (busca no topo, hero carrossel, projetos e guias)
├── 404.html                    # Página 404 estilizada nos temas claro e escuro
├── sitemap.xml                 # Mapa de URLs publicadas (36 rotas)
├── robots.txt                  # Diretivas de indexação
├── .nojekyll                   # Publicação estática direta no GitHub Pages
├── .geminiignore               # Ignora binários de imagem e .git/ para economizar contexto
├── assets/
│   ├── wintools-painel.png     # Capa canônica do WinTools (caminho estável, intocável)
│   ├── css/
│   │   ├── chrome.css          # Menu fixo (headroom + glassmorphism + mobile) e rodapé único
│   │   ├── home.css            # Estilos exclusivos da página inicial
│   │   ├── portal.css          # Estilos das páginas de listagem (/projetos/, /guias/, /sobre/, /contato/, 404)
│   │   └── theme.css           # Sistema de design das páginas detalhadas (padrão WinTools)
│   ├── js/
│   │   ├── nav.js              # Renderização do header/footer, persistência de tema e troca de prints claro/escuro
│   │   └── theme.js            # Botões de copiar código, sincronização de mídia e lightbox de capa
│   └── img/
│       ├── apps/               # Prints 1280×720 em pares -dark.png / -light.png dos 7 apps web local-first
│       └── projetos/           # Capturas e ilustrações dos projetos e guias
├── docs/
│   └── MEDIA_INDEX.md          # Índice tabular de todas as imagens (caminho, dimensões, tema e uso)
├── scripts/
│   └── validate.py             # Validador local determinístico (links, imagens, JSON, XML e WinTools)
├── guias/index.html            # Blog & Guias práticos
├── sobre/index.html            # Perfil, experiência e stack
├── contato/index.html          # Canais diretos e e-mail com cópia rápida
├── projetos/
│   ├── index.html              # Catálogo unificado de projetos (busca sem acento + filtros)
│   ├── <21 slugs>/index.html   # Páginas dedicadas de projetos e guias no padrão WinTools
│   └── tiling-i3wm/            # Inclui endpoints públicos install.sh, tiling-menu.py e window-controls.py
└── loja/
    ├── index.html              # Vitrine da Tyago Store (busca, carrossel, categorias, grade única, serviços e FAQ)
    ├── css/loja.css            # Tema nativo claro/escuro da Loja
    ├── js/loja.js              # Busca, carrossel, filtros, ordenação e renderização do catálogo
    ├── data/produtos.json      # Fonte de dados dos 8 itens nomeados nas 5 frentes
    ├── assets/                 # 8 capas 1280×720 otimizadas dos itens da Loja
    └── <8 slugs>/index.html    # Páginas individuais de cada item da Loja no padrão WinTools
```

## Sistema compartilhado de chrome e tema

- **Cabeçalho e rodapé únicos**: injetados por `assets/js/nav.js` em `#site-navbar` e `#loja-footer`, estilizados por `assets/css/chrome.css` com caminhos absolutos (`/`) para funcionar em qualquer profundidade de URL (inclusive em 404 aninhado).
- **Persistência de tema**: sincronizada entre todas as páginas e abas via `localStorage` (`tyagoalves-theme`, `theme`, `wintools-theme`), alternando `data-theme="dark" | "light"` em `<html>` e `<body>` e trocando automaticamente imagens com `data-src-light` / `data-src-dark`.
- **Índice de mídias**: consulte [`docs/MEDIA_INDEX.md`](docs/MEDIA_INDEX.md) para localizar caminhos de imagens sem precisar abrir binários.

## Validação local (zero-token)

Antes de qualquer commit ou publicação, execute o validador determinístico:

```bash
python3 scripts/validate.py
```

Ele verifica automaticamente:
- Resolução de todos os links internos, CSS, JS, `img[src]`, `data-src-light`/`data-src-dark` e `og:image` nos 36 HTMLs.
- Sintaxe JavaScript (`node --check`), integridade de `loja/data/produtos.json` e rotas de `sitemap.xml`.
- Ausência de dependências legadas (`style/layout.js`, `style/style.css`, patches inline antigos e redirects meta-refresh na Loja).
- Integridade intocada do WinTools (`assets/wintools-painel.png` e ausência de pasta `wintools/`).

## Repositórios separados com GitHub Pages

O GitHub Pages publica cada repositório no mesmo domínio `tyagoalves.github.io`:

- [`wintools`](https://github.com/TyagoAlves/wintools) → `https://tyagoalves.github.io/wintools/`
- [`OpenDesign-Rust`](https://github.com/TyagoAlves/OpenDesign-Rust) → `https://tyagoalves.github.io/OpenDesign-Rust/`
- [`Anonimizador-Local-Presidio-JS`](https://github.com/TyagoAlves/Anonimizador-Local-Presidio-JS) → `https://tyagoalves.github.io/Anonimizador-Local-Presidio-JS/`
- Apps web local-first (`dashboard-financeiro`, `dashboard-financeiro-app`, `planos-para-2027`, `quadro-kanban-de-atividades`, `tiktok-gadgets-conteudo`, `youtube-postagem-de-videos`, `aplicativo-do-pet`).

> Nunca crie neste repositório uma pasta com o mesmo nome de um repositório separado que já tenha GitHub Pages ativo (como `wintools/`).
