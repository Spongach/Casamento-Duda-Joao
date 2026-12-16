// ============================================================
// CONTEÚDO DO SITE (convidados) — todos os textos ficam aqui.
// Tudo que está entre [COLCHETES] é placeholder pra preencher depois.
// Para links ainda não definidos, deixe "" ou [COLCHETES]: a caixinha/botão aparece sem link.
// ============================================================
export const CONTENT = {
  // "antes" = site de convite | "depois" = pós-casamento (agradecimento, fotos, achados e perdidos)
  fase: "antes",

  noivos: "Maria & João",
  dataISO: "2027-10-10T15:30:00-03:00", // data e hora da cerimônia (o contador conta até aqui, horário de Brasília)
  dataTexto: "10 de outubro de 2027, às 15h30",
  frase:
    "“Para que todos vejam, e saibam, e considerem, e juntamente entendam que a mão do SENHOR fez isso, e o Santo de Israel o criou.”",
  fraseReferencia: "Isaías 41:20", // aparece em uma linha menor, logo abaixo do versículo ("" = não mostra)
  textoBoasVindas:
    "Maria Eduarda e João Vitor, juntamente com seus pais, têm a honra de te convidar para seu casamento, onde será celebrado o amor e as misericórdias do Senhor.",
  textoAgradecimento: "[TEXTO DE AGRADECIMENTO PÓS-CASAMENTO]",

  local: {
    nome: "Recanto dos Anjos",
    endereco: "Av. A - Chácara de Recreio Mansões do Planalto, Anápolis - GO, 75073-000",
    foto: "assets/local.jpg",
    mapsUrl: "https://maps.app.goo.gl/7MW7V4hc71U9BN9n8",
    wazeUrl: "https://waze.com/ul?q=Recanto%20dos%20Anjos%2C%20Mans%C3%B5es%20do%20Planalto%2C%20An%C3%A1polis%20-%20GO&navigate=yes",
    aviso:
      "Nossa cerimônia será realizada ao ar livre, diretamente sobre o gramado, seguida pela recepção em salão com piso de mármore. Para que você aproveite cada momento com total conforto, sugerimos evitar saltos muito finos. Saltos bloco, anabelas ou sapatos baixos são ótimas escolhas!",
  },

  // Caixinhas clicáveis da página principal. "fases" controla quando aparecem.
  // "icone" é o nome de uma imagem em assets/icones/ (sem o .webp): local, convite, presente, traje, camera, cidade, carta.
  caixinhas: [
    { icone: "local", titulo: "Local", texto: "Como chegar", url: "https://maps.app.goo.gl/7MW7V4hc71U9BN9n8", fases: ["antes"] },
    { icone: "convite", titulo: "Confirmar presença", texto: "Responda até 10/09", url: "rsvp.html", fases: ["antes"] },
    { icone: "presente", titulo: "Lista de presentes", texto: "Sugestões de presentes", url: "presentes.html", fases: ["antes"] },
    { icone: "traje", titulo: "Traje", texto: "Veja o que vestir", url: "#traje", fases: ["antes"] },
    { icone: "camera", titulo: "Galeria de fotos", texto: "Nossos momentos até aqui", url: "galeria.html", fases: ["antes", "depois"] },
    { icone: "cidade", titulo: "Guia da cidade", texto: "Onde ficar, comer e passear", url: "guia.html", fases: ["antes"] },
    { icone: "carta", titulo: "Mural de recados", texto: "Deixe uma mensagem pra gente", url: "mural.html", fases: ["antes", "depois"] },
    { icone: "fotos", titulo: "Fotos", texto: "Reviva a festa", url: "fotos.html", fases: ["depois"] },
    { icone: "lupa", titulo: "Achados e perdidos", texto: "Esqueceu algo?", url: "achados.html", fases: ["depois"] },
  ],

  traje: {
    titulo: "Traje",
    tipo: "Esporte Fino", // aparece em destaque logo abaixo do título
    texto:
      "Sugerimos produções elegantes e alinhadas: vestidos midi/longos ou alfaiataria para elas; camisa social, calça de alfaiataria e blazer para eles.",
    evitar: "Evite jeans ou roupas informais.", // "" = não mostra a caixinha de destaque
    pinterestUrl: "", // [OPCIONAL] link de pasta do Pinterest com inspirações
  },

  historia: {
    titulo: "Nossa história",
    texto: "[TEXTO CURTO E BEM-HUMORADO DE COMO VOCÊS SE CONHECERAM E DO PEDIDO]",
    // Adicione/remova marcos à vontade. foto: "assets/historia-1.jpg" (opcional)
    linhaDoTempo: [
      { data: "[DATA]", titulo: "[Quando nos conhecemos]", texto: "[TEXTO]", foto: "" },
      { data: "[DATA]", titulo: "[Primeiro encontro]", texto: "[TEXTO]", foto: "" },
      { data: "[DATA]", titulo: "[O pedido]", texto: "[TEXTO]", foto: "" },
    ],
  },

  homenagens: {
    titulo: "Time do casamento",
    intro: "[TEXTO: pessoas especiais que fazem parte da nossa história]",
    // id vira âncora (homenagens.html#padrinhos). Adicione/remova pessoas à vontade.
    grupos: [
      {
        id: "padrinhos",
        titulo: "Padrinhos e madrinhas",
        pessoas: [
          { nome: "[NOME]", relacao: "[Padrinho do noivo]", foto: "assets/homenagens/padrinho-1.jpg", texto: "[TEXTO CURTO SOBRE A IMPORTÂNCIA DESSA PESSOA]" },
          { nome: "[NOME]", relacao: "[Madrinha da noiva]", foto: "assets/homenagens/madrinha-1.jpg", texto: "[TEXTO CURTO]" },
        ],
      },
      {
        id: "pais-noivo",
        titulo: "Pais do noivo",
        pessoas: [
          { nome: "[NOME]", relacao: "Pai", foto: "assets/homenagens/pai-noivo.jpg", texto: "[TEXTO]" },
          { nome: "[NOME]", relacao: "Mãe", foto: "assets/homenagens/mae-noivo.jpg", texto: "[TEXTO]" },
        ],
      },
      {
        id: "pais-noiva",
        titulo: "Pais da noiva",
        pessoas: [
          { nome: "[NOME]", relacao: "Pai", foto: "assets/homenagens/pai-noiva.jpg", texto: "[TEXTO]" },
          { nome: "[NOME]", relacao: "Mãe", foto: "assets/homenagens/mae-noiva.jpg", texto: "[TEXTO]" },
        ],
      },
      {
        id: "avos",
        titulo: "Avós",
        pessoas: [
          { nome: "[NOME]", relacao: "[Avó/Avô]", foto: "assets/homenagens/avo-1.jpg", texto: "[TEXTO]" },
        ],
      },
    ],
  },

  // Galeria: UMA página só, as seções aparecem uma depois da outra (de cima pra baixo, na ordem daqui).
  // Como colocar fotos: copie os arquivos para a pasta da seção (assets/galeria/...) e liste o nome abaixo.
  //   fotos: ["01.jpg", "02.jpg", { arquivo: "03.jpg", legenda: "Brinde com os padrinhos" }]
  // Dica: reduza as fotos antes (≈1600 px de largura) pro site abrir rápido no celular.
  // Quer outro evento? Copie um bloco { ... } de seção e mude id, título e pasta.
  galeria: {
    titulo: "Galeria de fotos",
    texto: "[TEXTO: momentos especiais da nossa caminhada até o grande dia]",
    vazio: "As fotos vão aparecer aqui em breve.",
    secoes: [
      {
        id: "jantar-noivado", // vira âncora (galeria.html#jantar-noivado)
        titulo: "Jantar de noivado",
        data: "[DATA DO JANTAR]",
        texto: "[TEXTO CURTO SOBRE O JANTAR DE NOIVADO]",
        pasta: "assets/galeria/jantar-noivado",
        fotos: [],
      },
      {
        id: "cha-de-panela",
        titulo: "Chá de panela",
        data: "[DATA DO CHÁ DE PANELA]",
        texto: "[TEXTO CURTO SOBRE O CHÁ DE PANELA]",
        pasta: "assets/galeria/cha-de-panela",
        fotos: [],
      },
    ],
  },

  guia: {
    titulo: "Guia secreto da cidade",
    intro: "[TEXTO: dicas de quem conhece a cidade pra quem vem de fora]",
    categorias: [
      {
        titulo: "Onde ficar",
        itens: [{ nome: "[HOTEL/POUSADA]", descricao: "[DESCRIÇÃO CURTA]", url: "[LINK_GOOGLE_MAPS]" }],
      },
      {
        titulo: "Onde comer",
        itens: [{ nome: "[PIZZARIA FAVORITA]", descricao: "[DESCRIÇÃO CURTA]", url: "[LINK_GOOGLE_MAPS]" }],
      },
      {
        titulo: "Pra passear",
        itens: [{ nome: "[PONTO TURÍSTICO]", descricao: "[DESCRIÇÃO CURTA]", url: "[LINK_GOOGLE_MAPS]" }],
      },
      {
        titulo: "Beleza (pra se arrumar)",
        itens: [{ nome: "[SALÃO OFICIAL]", descricao: "[DESCRIÇÃO CURTA]", url: "[LINK_GOOGLE_MAPS]" }],
      },
    ],
  },

  presentes: {
    titulo: "Lista de presentes",
    textoIntro: "[TEXTO EXPLICANDO POR QUE ESCOLHEMOS ESSES PRESENTES]",
    textoPresencial:
      "[TEXTO: compra presencial também é muito bem-vinda — o link é só um facilitador pra quem preferir comprar online]",
    vazio: "Em breve, a nossa lista vai aparecer aqui.",
    botaoPresentear: "Presentear",
    semOpcoes: "Em breve a gente coloca aqui as opções de compra.",
    // Aparece dentro do "Presentear" quando o presente tem links online (transparência sobre links de afiliados)
    avisoAfiliados: "Alguns links são de afiliados: se você comprar por eles, a gente ganha uma pequena comissão, sem custo extra pra você.",
    // Duas abas na página: a lista e uma aba bem discreta com o que preferimos evitar
    abas: { lista: "Lista de presentes", evitar: "Pra acertar em cheio" },
    evitar: {
      titulo: "O que já temos ou não combina com a gente",
      texto:
        "Cada gesto de carinho já nos deixa muito felizes! Só pra facilitar a sua escolha, deixamos aqui o que já temos ou o que não combina tanto com o nosso jeito de montar a casa.",
      // Lista geral (aparece em ordem alfabética). Dicas de um presente específico ficam no cadastro dele, no painel.
      itens: ["[ITEM — ex: jogos de copos coloridos]", "[ITEM — ex: objetos de decoração grandes]"],
    },
  },

  rsvp: {
    titulo: "Confirmar presença",
    texto: "[TEXTO: preencha o formulário até a data limite]",
    dataLimiteISO: "2027-09-10T23:59:59-03:00", // depois dessa data o formulário fecha sozinho
    dataLimiteTexto: "10 de setembro de 2027",
    maxAcompanhantes: 5,
    msgSucesso: "Presença registrada! Obrigado por celebrar com a gente.",
    msgEncerrado: "As confirmações foram encerradas. Se precisar, fale diretamente com a gente.",
  },

  mural: {
    titulo: "Mural de recados",
    texto: "[TEXTO: deixe uma mensagem de carinho pra gente]",
    msgEnviado: "Recado enviado! Ele aparece no mural depois que a gente aprovar.",
    vazio: "", // texto quando ainda não há recados aprovados (vazio = não mostra nada)
  },

  fotos: {
    titulo: "Fotos",
    texto: "[TEXTO: compartilhe as fotos que você tirou na festa]",
    albumUrl: "", // [PLACEHOLDER] link do álbum compartilhado (Google Fotos/Drive) — vira botão e QR Code
    fotografoUrl: "", // [OPCIONAL] link das fotos oficiais do fotógrafo
  },

  achados: {
    titulo: "Achados e perdidos",
    texto: "[TEXTO: esqueceu algo na festa? Veja se está aqui]",
    contato: "[COMO FALAR COM A GENTE — ex: WhatsApp (00) 00000-0000]",
    vazio: "Nenhum item no momento.",
  },

  rodape: "[TEXTO DO RODAPÉ]",
};
