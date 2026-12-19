// ============================================================
// CONTEÚDO DO SITE (convidados) — todos os textos ficam aqui.
// Tudo que está entre [COLCHETES] é placeholder pra preencher depois.
// Para links ainda não definidos, deixe "" ou [COLCHETES]: a caixinha/botão aparece sem link.
// ============================================================
export const CONTENT = {
  // "antes" = site de convite | "depois" = pós-casamento (agradecimento, fotos, achados e perdidos)
  fase: "antes",

  noivos: "Maria & João",
  noivosTopo: "João Vitor & Maria Eduarda", // nomes no topo de todas as páginas
  dataISO: "2027-10-10T15:30:00-03:00", // data e hora da cerimônia (o contador conta até aqui, horário de Brasília)
  dataTexto: "10 de outubro de 2027, às 15h30",
  frase:
    "“Para que todos vejam, e saibam, e considerem, e juntamente entendam que a mão do SENHOR fez isso, e o Santo de Israel o criou.”",
  fraseReferencia: "Isaías 41:20", // aparece em uma linha menor, logo abaixo do versículo ("" = não mostra)
  // Texto do convite (abaixo da contagem). Antes da linha em branco (\n\n) ficam os nomes,
  // um embaixo do outro (cada \n é uma linha). Depois da linha em branco vem o texto corrido.
  textoBoasVindas:
    "João Vitor Sponchiado\n&\nMaria Eduarda Lopes de Oliveira\n\njuntamente com seus pais, têm a honra e a alegria de convidá-los para a celebração de seu casamento, em que serão celebrados o amor e as misericórdias do Senhor.",
  textoAgradecimento: "[TEXTO DE AGRADECIMENTO PÓS-CASAMENTO]",

  // Botão "Adicionar à agenda" (logo abaixo da data, na capa).
  // O Google Agenda usa estes dados. Para iPhone/Outlook o site usa o arquivo
  // assets/casamento.ics: se mudar data, horário ou local, atualize ele também.
  agenda: {
    titulo: "Casamento de Maria & João",
    descricao:
      "Cerimônia e recepção no Recanto dos Anjos. Traje: Esporte Fino. Confirme sua presença no site até 10 de setembro de 2027.",
    icsUrl: "assets/casamento.ics",
  },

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
  // "icone": local, convite, presente, traje, camera, cidade, carta, cha-de-panela, jantar (imagens em assets/icones/).
  caixinhas: [
    { icone: "local", titulo: "Local", texto: "Como chegar", url: "https://maps.app.goo.gl/7MW7V4hc71U9BN9n8", fases: ["antes"] },
    { icone: "convite", titulo: "Confirmar presença", texto: "Responda até 10/09", url: "rsvp.html", fases: ["antes"] },
    { icone: "presente", titulo: "Lista de presentes", texto: "Sugestões de presentes", url: "presentes.html", fases: ["antes"] },
    { icone: "camera", titulo: "Galeria de fotos", texto: "Nossos momentos até aqui", url: "galeria.html", fases: ["antes", "depois"] },
    // Chá de panela e jantar de noivado: ainda sem página (url ""), o card aparece mas não é clicável
    { icone: "cha-de-panela", titulo: "Chá de panela", texto: "Em breve", url: "", fases: ["antes"] },
    { icone: "jantar", titulo: "Jantar de noivado", texto: "20/02, às 19h, no Residencial San Marco", url: "jantar.html", fases: ["antes"] },
    { icone: "historia", titulo: "Nossa história", texto: "Conheça um pouco da gente", url: "historia.html", fases: ["antes", "depois"] },
    { icone: "cidade", titulo: "Guia da cidade", texto: "Onde se hospedar, comer e passear", url: "guia.html", fases: ["antes"] },
    { icone: "carta", titulo: "Mural de recados", texto: "Deixe uma mensagem pra gente", url: "mural.html", fases: ["antes", "depois"] },
    { icone: "fotos", titulo: "Fotos", texto: "Reviva a festa", url: "fotos.html", fases: ["depois"] },
    { icone: "lupa", titulo: "Achados e perdidos", texto: "Esqueceu algo?", url: "achados.html", fases: ["depois"] },
  ],

  // Página do Jantar de noivado (jantar.html). Os presentes do jantar são cadastrados no
  // painel, aba Presentes, escolhendo a lista "Jantar de noivado".
  jantar: {
    titulo: "Jantar de Noivado",
    subtitulo: "É PATODAVIDA <3", // linha embaixo do título
    data: "Sábado, 20 de fevereiro de 2027", // "" = não mostra
    horario: "19h",
    textoHorario:
      "Solicitamos a gentileza de seguir o horário: neste jantar, os convites oficiais para o nosso amado time de casamento serão entregues, então não falte nem se atrase.",
    local: {
      nome: "Residencial San Marco",
      endereco: "R. 3 - Anápolis City, Anápolis - GO, 75094-230",
      foto: "assets/jantar-local.jpg",
      mapsUrl: "https://www.google.com/maps/search/?api=1&query=Residencial%20San%20Marco%2C%20R.%203%20-%20An%C3%A1polis%20City%2C%20An%C3%A1polis%20-%20GO%2C%2075094-230",
      wazeUrl: "https://waze.com/ul?q=R.%203%20-%20An%C3%A1polis%20City%2C%20An%C3%A1polis%20-%20GO%2C%2075094-230&navigate=yes",
    },
    traje: {
      titulo: "Dress code",
      tipo: "All Black",
      texto:
        "Pedimos, encarecidamente, que não se vista de branco em nenhuma peça de roupa, nem a sua criança, e que compareça de preto.",
    },
    presentes: {
      titulo: "Presentes",
      texto:
        "A nossa maior alegria é celebrar esse novo capítulo ao lado de vocês. Como os presentes para a casa ficarão para o chá de panela, neste jantar, para quem desejar nos mimar, a nossa dica são presentes que rendam boas memórias quando vocês forem nos visitar: um jogo, um vinho ou uma planta para o nosso futuro lar.",
      vazio: "Em breve, as sugestões vão aparecer aqui.",
    },
  },

  traje: {
    titulo: "Traje",
    tipo: "Esporte Fino", // aparece em destaque logo abaixo do título
    texto:
      "Sugerimos produções elegantes e alinhadas: vestidos midi/longos ou alfaiataria para elas; camisa social, calça de alfaiataria e blazer para eles.",
    evitar: "Evite jeans ou roupas informais.", // "" = não mostra a caixinha de destaque
    pinterestUrl: "", // [OPCIONAL] link de pasta do Pinterest com inspirações
  },

  // Página "Sobre o casal" (historia.html). Os textos e fotos de cada um e o link da
  // playlist são editados no painel, aba "Sobre o casal".
  historia: {
    titulo: "Sobre o casal",
    tituloHistoria: "Nossa história",
    tituloPlaylist: "Nossa playlist",
    textoPlaylist: "As músicas que contam um pouquinho da nossa história.",
    botaoPlaylist: "Ouvir no Spotify",
    texto: "Nossos caminhos foram desenhados carinhosamente pelas mãos de Deus até aqui",
    // Adicione/remova marcos à vontade. foto: "assets/historia-1.jpg" (opcional). \n = quebra de linha
    linhaDoTempo: [
      { data: "2022", titulo: "Quando nos conhecemos", texto: "Conhecidos, mas distantes...", foto: "" },
      { data: "30/03/2025", titulo: "Primeiro encontro", texto: "Amigos, mas Maria Eduarda já era apaixonada...", foto: "" },
      {
        data: "27/11/2026",
        titulo: "O pedido",
        texto: "Rapidamente os planos ficaram alinhados e o desejo de crescer como casal surgiu.\nEm uma sala de cinema, o pedido ocorreu.",
        foto: "",
      },
    ],
  },

  homenagens: {
    titulo: "Time do casamento",
    intro: "[TEXTO: pessoas especiais que fazem parte da nossa história]",
    // id vira âncora (homenagens.html#padrinhos). Ordem: pais, avós, padrinhos. Adicione/remova pessoas à vontade.
    grupos: [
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
      {
        id: "padrinhos",
        titulo: "Padrinhos e madrinhas",
        pessoas: [
          { nome: "[NOME]", relacao: "[Padrinho do noivo]", foto: "assets/homenagens/padrinho-1.jpg", texto: "[TEXTO CURTO SOBRE A IMPORTÂNCIA DESSA PESSOA]" },
          { nome: "[NOME]", relacao: "[Madrinha da noiva]", foto: "assets/homenagens/madrinha-1.jpg", texto: "[TEXTO CURTO]" },
        ],
      },
    ],
  },

  // Galeria: UMA página só, as seções aparecem uma depois da outra.
  // As fotos e as seções (jantar de noivado, chá de panela...) são cadastradas no
  // painel dos noivos, aba "Galeria". Aqui ficam só os textos fixos da página.
  galeria: {
    titulo: "Galeria de fotos",
    texto:
      "Nesta aba você vai encontrar as fotos dos eventos que aconteceram até o grande dia, prontas para o download. Posteriormente, o link para as fotos do casamento também estará aqui.",
    vazio: "As fotos vão aparecer aqui em breve.",
    // Card de download no fim de cada seção (o link do Drive de cada uma é colado no painel, aba Galeria > Seções)
    drive: { titulo: "Baixar as fotos", texto: "Pasta no Google Drive" },
  },

  guia: {
    titulo: "Guia secreto da cidade",
    intro:
      "Ficamos tão honrados em saber que sairão pessoas que amamos de diversos cantos do país para nos prestigiar neste dia tão esperado! Abaixo, sugestões do casal para aqueles que não conhecem a \"Dubai de Goiás\".",
    categorias: [
      {
        titulo: "Onde se hospedar",
        // foto: link da imagem | instagram: link do perfil ou só o @ | url: link do Google Maps
        // (sem url, o botão "Ver no mapa" busca pelo nome do lugar)
        // whatsapp: número com DDD, ex: "62 99999-9999" (ou o link wa.me) | site: link do site do lugar
        // Campo vazio ("") = o botão não aparece.
        itens: [
          {
            nome: "Nobile Inn London Anápolis",
            descricao: "",
            foto: "https://lh3.googleusercontent.com/gps-proxy/AKm6D5asXKSOf33EMmya0j_NFreaPljTQRIn8Qx5JH_ECoQmi3Khv4cDHytaAuDDBohjSDnA532WMkSAB6bZPtMD5qT3BSBZ9-oqORIs4a1hnrDFPc_q7cB4C01xCcmgDwrer0roAJX4l4DLL2hPIgOBYawlwuoJmQWNR7_yU79SppcLG0jmtmE6-U7p=w253-h168-k-no",
            instagram: "https://www.instagram.com/nobileinnlondon/",
            whatsapp: "",
            site: "",
            url: "",
          },
          {
            nome: "Hotel Intercity Anápolis",
            descricao: "",
            foto: "https://lh3.googleusercontent.com/gps-cs-s/ALf8eb6J5uz9GSUnnUdz6X8qI81jZiEJb7BGfeCVWA8SSSYx9TfkvIHvQZT6nLgsCsbBM9Ji5PwycgOhAYYzgfM5kdCi3u5csZBSAHjq2myyuFhBJv7pq_3-bBIPy2C6pTsJpqh56oGq=w287-h192-n-k-rw-no-v1",
            instagram: "https://www.instagram.com/intercity.anapolis/",
            whatsapp: "",
            site: "",
            url: "",
          },
          {
            nome: "Radisson Hotel Anápolis",
            descricao: "",
            foto: "https://lh3.googleusercontent.com/gps-proxy/AKm6D5YT5bmYoGrKW3roOhK_VHHsOBMGLcpawRZ5pZ9bmqwG4ve1RXHr_p1j29I6mR7A8jvJm00bpT3czsS4tLAbLOgOfhXa8Tq_dXdjE404qEdF8P4_LGm8joDG8ToTVJdN3maGkRqA2lA3mhHjLfjO2SlPp82z3QRcjF6OQL1ZMCyqQJeypsyK2pM=w253-h128-k-no",
            instagram: "https://www.instagram.com/radissonanapolis/",
            whatsapp: "",
            site: "",
            url: "",
          },
          {
            nome: "OLO Hotel",
            busca: "OLO Hotel Anápolis",
            descricao: "",
            foto: "https://lh3.googleusercontent.com/gps-cs-s/ALf8eb4VV0Cxz-zq46c4xRCUGDK4rWSpBUGn1MCNleoxuRMjA48VUQBg4pM9mNaaHQsMwsBwf6qGmFf1MEZ1B5tvMNEo9LJrLTnAacaIPi1KNNhVDol6HtZnjKhmfbZdxKMEfjJY10ChlA=w253-h253-k-no",
            instagram: "https://www.instagram.com/olohotel/",
            whatsapp: "",
            site: "",
            url: "",
          },
        ],
      },
      {
        titulo: "Onde comer",
        itens: [
          {
            nome: "Pizzaria Dom Fiodo",
            busca: "Pizzaria Dom Fiodo Anápolis",
            descricao: "Pizza BBB: boa, bonita e barata.",
            foto: "https://d2kihw5e8drjh5.cloudfront.net/eyJidWNrZXQiOiJ1dGEtaW1hZ2VzIiwia2V5IjoicGxhY2VfaW1nL2xDN3FVMmcxU2c2MFNiZkJ2bk1KZUEiLCJlZGl0cyI6eyJyZXNpemUiOnsid2lkdGgiOjY0MCwiaGVpZ2h0Ijo2NDAsImZpdCI6Imluc2lkZSJ9LCJyb3RhdGUiOm51bGwsInRvRm9ybWF0IjogIndlYnAifX0=",
            instagram: "https://www.instagram.com/pizzariadomfiodoanapolis/",
            whatsapp: "",
            site: "",
            url: "",
          },
          {
            nome: "Kenkyo - Comida oriental",
            busca: "Kenkyo Cozinha Oriental Anápolis",
            descricao: "Esse é o nosso restaurante favorito. Se for, tem que levar a gente!",
            foto: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTpYxK-BnU99Xb98j2vtpIbOvACBXYl_8Y6_Rj2Kq8pzg&s=10",
            instagram: "https://www.instagram.com/kenkyocozinha.oriental/",
            whatsapp: "",
            site: "",
            url: "",
          },
          {
            nome: "Burguer Box",
            busca: "Burguer Box Anápolis",
            descricao: "Uma das nossas sugestões com a vista mais bonita.",
            foto: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRGJMTSQ84H3HjkA7qHWpIzusozpRgNFH57Hk3Pc6yAbbZ2BaagzCQVW-I&s=10",
            instagram: "https://www.instagram.com/burguerboxdelivery/",
            whatsapp: "",
            site: "",
            url: "",
          },
          {
            nome: "Casa Velha",
            busca: "Casa Velha Steak Burguer Anápolis",
            descricao: "",
            foto: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTfzbsd-Hslbh20sOEouVa6sHrbZIG3XDBoADK8yXPpdA&s=10",
            instagram: "https://www.instagram.com/casavelhasteakburguer/",
            whatsapp: "",
            site: "",
            url: "",
          },
          {
            nome: "Gertulino",
            busca: "Gertulino Anápolis",
            descricao: "",
            foto: "https://d2kihw5e8drjh5.cloudfront.net/eyJidWNrZXQiOiJ1dGEtaW1hZ2VzIiwia2V5IjoicGxhY2VfaW1nL0lXM19oZHJqUmo2cEZfTnExaHMyZWciLCJlZGl0cyI6eyJyZXNpemUiOnsid2lkdGgiOjY0MCwiaGVpZ2h0Ijo2NDAsImZpdCI6Imluc2lkZSJ9LCJyb3RhdGUiOm51bGwsInRvRm9ybWF0IjogIndlYnAifX0=",
            instagram: "https://www.instagram.com/gertulinorestaurante/",
            whatsapp: "",
            site: "",
            url: "",
          },
          {
            nome: "Japa Mix",
            busca: "Japa Mix Anápolis",
            descricao: "",
            foto: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTGPp8al5b6aoMjAhbFXAcWOEoanYg4BLIrFSZ0Hfn3Ww&s=10",
            instagram: "https://www.instagram.com/japamiix/",
            whatsapp: "",
            site: "",
            url: "",
          },
          {
            nome: "La Trattoria Di Lana",
            busca: "La Trattoria Di Lana Anápolis",
            descricao: "Literalmente na mesma quadra da casa da noiva. Se não chamar pra jantar é sacanagem...",
            foto: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTC-tO-jGoWaD4ivKJp_h2n4ldwQZZ1Jqwr9WS8ikmxHA&s=10",
            instagram: "https://www.instagram.com/latrattoriadilana/",
            whatsapp: "",
            site: "",
            url: "",
          },
          {
            nome: "Mr Paulo",
            busca: "Mr Paulo Lanches Anápolis",
            descricao: "Nosso podrão favorito!! The besttt",
            foto: "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT5sVTsdqf7Rm5chViTSkqy703lejFtCNnQq9AhOHTD60GtpxLzj1WMRSg&s=10",
            instagram: "https://www.instagram.com/mrpaulo.lanches/",
            whatsapp: "",
            site: "",
            url: "",
          },
        ],
      },
      {
        titulo: "Pra passear",
        itens: [{ nome: "[PONTO TURÍSTICO]", descricao: "[DESCRIÇÃO CURTA]", url: "[LINK_GOOGLE_MAPS]" }],
      },
      {
        titulo: "Beleza",
        itens: [
          {
            nome: "Letícia Miranda",
            busca: "Letícia Miranda Nails Anápolis",
            descricao: "A manicure da noiva.",
            foto: "", // [FALTA A FOTO] link de post do Instagram não serve: precisa do arquivo da imagem
            instagram: "https://www.instagram.com/leticiamirandhanails/",
            whatsapp: "",
            site: "",
            url: "",
          },
          {
            nome: "Fast Escova",
            busca: "Fast Escova Anápolis",
            descricao: "",
            foto: "https://mapadasfranquias.com.br/wp-content/uploads/2021/06/fastescovafachada3-1200x907.jpg",
            instagram: "https://www.instagram.com/fastescova.anapolis/",
            whatsapp: "",
            site: "",
            url: "",
          },
        ],
      },
    ],
  },

  presentes: {
    titulo: "Lista de presentes",
    textoIntro:
      "Desde já agradecemos pela intenção de nos presentear. Nesse momento de mudança, não faltam opções para quem deseja participar da construção da nossa família. A lista abaixo são sugestões baseadas em itens que precisaremos em nossa casa.",
    textoPresencial:
      "Junto às sugestões de presentes, você encontrará alguns links: a compra presencial é muito bem-vinda! O link é apenas um facilitador para quem preferir comprar on-line.",
    vazio: "Em breve, a nossa lista vai aparecer aqui.",
    botaoPresentear: "Presentear",
    semOpcoes: "Em breve a gente coloca aqui as opções de compra.",
    // Pix: aparece dentro do "Presentear" de todos os presentes, pra quem preferir mandar o valor.
    // chave: CPF, celular COM +55 (ex: "+5562999999999"), e-mail ou chave aleatória. Vazio ou [COLCHETES] = não mostra.
    // nome e cidade: do titular da conta (vão dentro do QR Code; sem acento, até 25 e 15 letras).
    pix: {
      chave: "[CHAVE PIX]",
      nome: "[NOME DO TITULAR]",
      cidade: "ANAPOLIS",
      banco: "", // opcional, só pra mostrar (ex: "Nubank")
      texto: "Prefere fazer um Pix no valor do presente? Fique à vontade, a gente transforma em presente do mesmo jeito.",
    },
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
    // Depois da data limite o formulário some e aparece esta mensagem (o banco também recusa envios atrasados)
    msgEncerradoTitulo: "Obrigado pelo carinho",
    msgEncerrado:
      "As confirmações de presença foram encerradas em 10 de setembro, e agora estamos cuidando de cada detalhe com muito amor para receber quem vai celebrar com a gente. Se você ainda não conseguiu responder e deseja muito estar conosco, fale diretamente com a gente: vamos adorar conversar com você.",
    msgEncerradoMural: "Enquanto isso, que tal deixar uma mensagem no nosso mural de recados?",
    caixinhaEncerrado: "Confirmações encerradas", // texto da caixinha na página inicial depois da data limite
  },

  mural: {
    titulo: "Mural de recados",
    texto: "Enquanto os eventos não chegam, fique à vontade para nos escrever por aqui!",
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

  // Página de "não encontrado" (quando alguém digita um link errado)
  pagina404: {
    titulo: "Este caminho se perdeu",
    texto:
      "Parece que esta página não existe, ou o link chegou até você com alguma letrinha diferente. Mas fique tranquilo: o caminho até a nossa celebração continua aberto, e vai ser uma alegria ter você com a gente.",
  },

  // Rodapé de todas as páginas (fonte Amoresa). A referência aparece numa linha menor embaixo.
  rodape:
    "“Então a nossa boca se encheu de riso, e a nossa língua, de cântico; então se dizia entre as nações: Grandes coisas fez o Senhor a estes. Grandes coisas fez o Senhor por nós, pelas quais estamos alegres.”",
  rodapeReferencia: "Salmo 126:2-4",
};
