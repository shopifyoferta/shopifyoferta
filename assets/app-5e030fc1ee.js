(function () {
        var busca = document.getElementById('busca');
        var limpar = document.getElementById('limpar');
        var contagem = document.getElementById('contagem');
        var vazio = document.getElementById('vazio');
        var lista = document.getElementById('lista');
        var destaque = document.getElementById('destaque');
        var ordenar = document.getElementById('ordenar');
        var atalhos = Array.prototype.slice.call(document.querySelectorAll('.atalho'));
        var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
        var cards = Array.prototype.slice.call(document.querySelectorAll('.card'));
        /* Medicao do funil (revisao Claude 15/12/2026): todo
           clique que sai para a loja parceira pelo nosso link
           dispara saida_loja no Clarity. */
        document.addEventListener('click', function (ev) {
          var a = ev.target && ev.target.closest ? ev.target.closest('a[href]') : null;
          if (!a) return;
          var href = a.getAttribute('href') || '';
          if (/meli\.la\/|s\.shopee\.com\.br\//.test(href) &&
              typeof clarity === 'function') {
            try { clarity('event', 'saida_loja'); } catch (e) {}
          }
        }, true);
        var categoria = 'todos';
        var filtroRapido = '';
        /* Faixa de preço da vitrine da área: {min, max} ou null. */
        var faixaPreco = null;
        var filtros = Array.prototype.slice.call(document.querySelectorAll('.filtro'));

        cards.forEach(function (card, i) { card.setAttribute('data-ordem', i); });

        /* Loja parceira real de cada produto, pelo link de afiliado
           dele (meli.la = Mercado Livre; s.shopee.com.br = Shopee).
           Permissao do dono (15/12/2026): nomear a plataforma no
           microtexto do botao "Ver preco de hoje", nas frases
           equivalentes da pagina do produto e do FAQ onde/como
           comprar e, desde as 18:37 do mesmo dia, no selo com a
           logo oficial no canto superior esquerdo da foto de cada
           card (e junto ao microtexto na pagina do produto), para
           a pessoa saber onde a compra e finalizada. Fora disso
           (titulo, demais textos do card e textos institucionais
           genericos), nada muda. */
        function lojaParceiraDe(link) {
          if (/s\.shopee\.com\.br\//.test(link || '')) {
            return { nome: 'Shopee', no: 'na Shopee', noCap: 'Na Shopee' };
          }
          if (/meli\.la\//.test(link || '')) {
            return { nome: 'Mercado Livre', no: 'no Mercado Livre', noCap: 'No Mercado Livre' };
          }
          return null;
        }
        /* Data da conferencia por produto: na rodada das 06h
           de 16/12/2026 (06:02-06:11) os 36 links de afiliado
           foram abertos e reconfirmados ao vivo, entao todos
           os produtos com link mostram a faixa de horario; as
           reservas sem link mantem a data da propria
           conferencia (Elseve Bond Repair 14/12/2026, Jogo de
           Lencol Vianelli 13/12/2026). */
        function textoConferencia(idProduto) {
          if (idProduto === 'jogo-panelas-turim-tramontina-5-pecas') return 'Preço conferido em 17/12/2026, na rodada das 07h';
          if (idProduto === 'prancha-mondial-p20') return 'Preço conferido em 17/12/2026, na rodada das 07h';
          if (idProduto === 'kit-principia') return 'Preço conferido em 17/12/2026, na rodada das 07h';
          if (idProduto === 'cetaphil-1l') return 'Preço conferido em 17/12/2026, na rodada das 07h';
          if (idProduto === 'kit-neutrogena-fps70') return 'Preço conferido em 17/12/2026, na rodada das 15h (15:00)';
          if (idProduto === 'mixer-elgin-lunar-3-em-1') return 'Preço conferido em 17/12/2026';
          if (idProduto === 'kit-oleos-elseve-100ml') return 'Preço conferido em 17/12/2026';
          if (idProduto === 'serum-medicube-deep-vita-c') return 'Preço conferido em 16/12/2026, na rodada das 15h (15:05)';
          if (idProduto === 'kit-elseve-bond-repair') return 'Preço conferido em 14/12/2026';
          if (idProduto === 'jogo-lencol-vianelli') return 'Preço conferido em 13/12/2026';
          return 'Preço conferido em 16/12/2026, na rodada das 06h (06:02–06:11)';
        }
        function microtextoBotao(link, generico) {
          var avisoComissao = ' \u00b7 Posso receber comiss\u00e3o pela compra, sem custo extra para voc\u00ea. Pagamento, entrega e devolu\u00e7\u00e3o s\u00e3o feitos pela plataforma e pelo vendedor.';
          if (generico) {
            return 'Compra finalizada na loja parceira, com pagamento seguro \u00b7 toque em Ver pre\u00e7o de hoje para abrir a oferta' + avisoComissao;
          }
          var loja = lojaParceiraDe(link);
          if (!loja) return 'Compra finalizada na loja parceira, com pagamento seguro' + avisoComissao;
          if (loja.nome === 'Shopee') {
            return 'Compra finalizada na Shopee, com pagamento seguro' + avisoComissao;
          }
          return 'Compra finalizada no Mercado Livre, com pagamento seguro \u00b7 na tela que abrir, toque em Ir para produto' + avisoComissao;
        }
        /* Loja parceira sem logo/selo visual (revisao Claude
           15/12/2026, ordem do dono as 20:53): a identificacao
           fica so em texto no microtexto do botao
           (microtextoBotao acima), sem imagem sobre a foto. */
        function fraseCompraFinalizada(link, minuscula, generico) {
          var loja = generico ? null : lojaParceiraDe(link);
          var onde = loja ? loja.no : 'na loja parceira';
          return (minuscula ? 'a compra' : 'A compra') + ' \u00e9 finalizada ' + onde +
            ', com pagamento seguro da pr\u00f3pria loja';
        }

        /* ============================================================
           CUPONS POR PRODUTO — ESTRATÉGIA ANTI-DESVIO
           (14/12/2026, ideia do dono).
           Só entra cupom REAL verificado no nosso anúncio/página do
           produto — nunca inventar valor, condição, preço ou
           validade. Sem entrada aqui (ou vencido), o produto não
           mostra selo nem bloco de cupom.
           Chave = data-produto do card (id do produto). Formato:
             'id-do-produto': {
               valor: '5% OFF',           // desconto verificado
               condicao: 'em compras acima de R$ 99,90 na loja',
               detalhe: 'desconto máximo de R$ 10',   // opcional
               precoComCupom: 102.91,     // SÓ se o item sozinho
                                          // atinge a condição
               validade: '2026-12-30',    // AAAA-MM-DD; vencido some
               plataforma: '...',         // opcional; só muda o texto do passo a passo
               codigoCodificado: '...'    // opcional, ver abaixo
             }
           ANTES DO CLIQUE: só valor/condição reais + campo borrado.
           Nenhum código, nenhum nome do vendedor e nenhuma
           instrução de ativação aparecem. Todos os botões do produto
           com cupom (card, Oferta do Dia, bloco e barra fixa) levam
           ao mesmo funil: "Liberar cupom e ver oferta" abre o link
           de afiliado em nova aba e só então revela aqui o passo a
           passo para ativar o cupom na aba que abriu — a pessoa
           aplica o cupom chegando pelo nosso link e finaliza nessa
           mesma aba, para a comissão cair.
           CÓDIGO DIGITÁVEL (se um dia houver): NUNCA gravar em texto
           puro neste arquivo (campo "codigo" é ignorado de propósito
           e o cupom nem ativa). Gravar só codificado, gerado fora da
           página, ex.: python3 -c "import base64;print(
           base64.b64encode('CODIGO'[::-1].encode()).decode())"
           A decodificação acontece só dentro do clique que abre a
           oferta; antes disso o código não existe no DOM nem em
           variável. Depois do clique, aparece com botão de copiar.
           Cupons reais verificados em 16/12/2026 nos nossos
           anúncios. Kit Kiss Me Eudora: sem cupom no nosso anúncio,
           por isso NÃO entra.
           ============================================================ */
        var CUPONS = {
          /* Rodada das 06h de 16/12/2026 (06:02-06:11, abrindo
             os 36 links): so entram no campo os cupons
             aplicaveis ao produto sozinho (Biofios,
             Cobre Leito e Neutrogena, abaixo). Cupons com
             minimo maior que o preco do item ficam FORA do
             campo: Cetaphil (R$ 279,90), marca 15% (R$ 299,90),
             Lumai (R$ 200) e SOS Cachos Kids (R$ 99,90) — sem
             selo, sem bloco e sem funil. P-20: sem cupom.
             Principia: o cupom de 7% nao foi exibido nesta
             leitura — campo removido ate ser reconfirmado. */
          /* Conferência de 15/12/2026, reconfirmado na rodada
             das 06h de 16/12/2026: cupom de 5% OFF
             liberado ao seguir a loja, em compras acima de
             R$ 99, desconto máximo de R$ 5, preço final
             verificado de R$ 124,90, válido até 30/12/2026.
             A condição completa (incl. seguir a loja) aparece
             antes do clique no card, no detalhe e no FAQ; sem
             código digitável, o passo de seguir a loja antes de
             aplicar só é revelado depois do clique que abre o
             nosso link. */
          'kit-cobre-leito-casal': {
            valor: '5% OFF', liberacao: 'liberado ao seguir a loja',
            condicao: 'em compras acima de R$ 99',
            detalhe: 'desconto máximo de R$ 5',
            precoComCupom: 124.90, validade: '2026-12-30',
            instrucao: 'seguir-loja', semValorNaInstrucao: true
          },
          /* Kit Duo PS-01: cupom não reexibido na conferência
             de 15/12/2026 — sem entrada aqui: sem selo, sem
             bloco e sem funil de cupom. Prancha Mondial Golden
             Rose P-20: sem cupom exibido na página da oferta
             na rodada das 06h de 16/12/2026 — sem entrada:
             sem selo, sem bloco e sem funil de cupom. */
          /* Kit Neutrogena Sun Fresh FPS 70: cupom Essencial
             Vida reconfirmado em 17/12/2026 (Preço e peças 15:00)
             — 5% OFF, compra mínima de R$ 80, desconto
             máximo de R$ 4, válido até 30/12/2026. O preço
             sem cupom R$ 101,00; final com cupom R$ 97,00
             (leitura verif de 17/12/2026 14:58–15:00;
             relâmpago encerrado, preço subiu). Sem código digitável:
             ativar/aplicar o cupom na página da oferta,
             instrução revelada só após o clique que abre o
             nosso link. Vencido, some sozinho. */
          'kit-neutrogena-fps70': {
            valor: '5% OFF', nome: 'Essencial Vida',
            condicao: 'compra mínima de R$ 80, desconto máximo de R$ 4',
            precoComCupom: 97.00, validade: '2026-12-30',
            instrucao: 'aplicar-na-pagina'
          },
          /* Kit Cronograma Capilar Biofios Daycare: cupom da
             loja verificado em 15/12/2026 (rodada das 15h) e
             reconfirmado na rodada das 06h de 16/12/2026 —
             5% OFF ao seguir a loja, compra mínima de R$ 59,
             desconto máximo de R$ 15, válido até 23/12/2026,
             preço final com cupom R$ 82,25. Sem código
             digitável: instrução só revelada depois do clique
             que abre o nosso link. Vencido, some sozinho. */
          'kit-cronograma-biofios-daycare': {
            valor: '5% OFF', liberacao: 'liberado ao seguir a loja',
            condicao: 'compra mínima de R$ 59',
            detalhe: 'desconto máximo de R$ 15',
            precoComCupom: 82.25, validade: '2026-12-23',
            instrucao: 'seguir-loja'
          },
          /* Kit Principia Pele Sensível FPS 60: o cupom de 7%
             nao foi exibido na rodada das 06h de 16/12/2026
             — sem entrada aqui ate ser reconfirmado: sem
             selo, sem bloco e sem funil de cupom. */
        };
        var ICONE_TICKET = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6z"/><path d="M13 5v2m0 4v2m0 4v2"/></svg>';
        function validadeCupom(cupom) {
          if (!cupom || !cupom.validade) return null;
          var m = String(cupom.validade).match(/^(\d{4})-(\d{2})-(\d{2})$/);
          if (!m) return 'invalida';
          var fim = new Date(+m[1], +m[2] - 1, +m[3], 23, 59, 59, 999);
          if (isNaN(fim.getTime()) || fim.getDate() !== +m[3]) return 'invalida';
          return fim;
        }
        function cupomAtivo(cupom) {
          if (!cupom) return null;
          /* Código em texto puro nunca ativa: só codificado. */
          var temValor = !!(cupom.valor && String(cupom.valor).trim());
          var temCodigo = !!(cupom.codigoCodificado &&
            /^[A-Za-z0-9+/=]+$/.test(String(cupom.codigoCodificado).trim()));
          if (!temValor && !temCodigo) return null;
          var fim = validadeCupom(cupom);
          if (fim === 'invalida') return null;
          if (fim && new Date() > fim) return null;
          return cupom;
        }
        /* Só é chamada dentro do clique que abre a oferta. */
        function decodificarCodigoCupom(cupom) {
          if (!cupom || !cupom.codigoCodificado) return '';
          try {
            return atob(String(cupom.codigoCodificado).trim())
              .split('').reverse().join('').trim();
          } catch (e) { return ''; }
        }
        function cupomDoProduto(id) {
          return id ? cupomAtivo(CUPONS[id]) : null;
        }
        function cupomDoCard(card) {
          return card ? cupomDoProduto(card.getAttribute('data-produto')) : null;
        }

        function minimoCupomDe(cupom) {
          var m = cupom && cupom.condicao
            ? String(cupom.condicao).match(/R\$\s*([\d.]+(?:,\d{2})?)/) : null;
          return m ? parseFloat(m[1].replace(/\./g, '').replace(',', '.')) : 0;
        }
        /* Cupom cuja compra mínima supera muito o preço do item
           não vira selo de destaque no card/mini-card: fica só na
           página do produto, com a condição escrita. */
        function cupomDestaqueNoCard(cupom, preco) {
          if (!cupom) return false;
          var minimo = minimoCupomDe(cupom);
          return !(minimo > 0 && preco > 0 && minimo > preco * 1.5);
        }
        function textoCondicaoCupom(cupom) {
          var fim = validadeCupom(cupom);
          var validade = '';
          if (fim && fim !== 'invalida') {
            validade = ', válido até ' + ('0' + fim.getDate()).slice(-2) + '/' +
              ('0' + (fim.getMonth() + 1)).slice(-2) + '/' + fim.getFullYear();
          }
          var condicao = cupom.condicao ? String(cupom.condicao) : '';
          /* Condição de liberação (ex.: liberado ao seguir a
             loja) entra na condição completa exibida antes do
             clique, junto do desconto máximo. */
          var liberacao = cupom.liberacao ? ', ' + String(cupom.liberacao) : '';
          var detalhe = cupom.liberacao && cupom.detalhe
            ? ', ' + String(cupom.detalhe) : '';
          return 'Cupom de ' + (cupom.valor || '') + liberacao +
            (condicao ? (/^em\s/.test(condicao) && !liberacao ? ' ' : ', ') + condicao : '') +
            detalhe + validade +
            '. O código libera aqui depois que você abre a oferta pelo botão.';
        }
        function seloCupomHtml() {
          return '<span class="selo-cupom">' + ICONE_TICKET + 'Tem cupom</span>';
        }
        function trocarRotuloBotao(botao, rotulo) {
          if (!botao) return;
          for (var i = 0; i < botao.childNodes.length; i++) {
            var no = botao.childNodes[i];
            if (no.nodeType === 3 && no.textContent.trim()) {
              no.textContent = rotulo + '\n                ';
              return;
            }
          }
          botao.insertBefore(document.createTextNode(rotulo + ' '), botao.firstChild);
        }
        /* Selo "Tem cupom" + funil anti-desvio (destinos claros,
           15/12/2026): foto, título e preço abrem o detalhe; o
           botão "Ver preço de hoje" é a única saída e abre o
           nosso link de afiliado em nova aba também nos produtos
           com cupom. No mesmo clique, o detalhe abre nesta aba
           já com o cupom liberado (passo a passo revelado só
           depois do clique que abre o link), para a pessoa ler
           ao voltar da aba da oferta e finalizar nela. */
        cards.forEach(function (card) {
          var cupomCard = cupomDoCard(card);
          if (!cupomCard) return;
          var foto = card.querySelector('.foto');
          var precoCardCupom = parseFloat(card.getAttribute('data-preco')) || 0;
          if (cupomDestaqueNoCard(cupomCard, precoCardCupom)) {
            if (foto && !foto.querySelector('.selo-cupom')) {
              foto.insertAdjacentHTML('beforeend', seloCupomHtml());
            }
            var corpoCardCupom = card.querySelector('.corpo');
            if (corpoCardCupom && !card.querySelector('.cupom-condicao-card')) {
              var condicaoCard = document.createElement('p');
              condicaoCard.className = 'cupom-condicao-card';
              condicaoCard.textContent = textoCondicaoCupom(cupomCard);
              corpoCardCupom.appendChild(condicaoCard);
            }
          }
          /* Preço final com cupom já no card, antes de qualquer
             clique (só a instrução de ativação fica oculta). */
          if (cupomCard.precoComCupom &&
              !card.querySelector('.cupom-card-preco')) {
            var precoLinhaCupom = card.querySelector('.preco-linha');
            if (precoLinhaCupom) {
              var linhaPrecoCupom = document.createElement('span');
              linhaPrecoCupom.className = 'pix cupom-card-preco';
              linhaPrecoCupom.textContent = (cupomCard.jaAplicado
                ? 'Preço já com cupom: R$ ' : 'Com cupom: R$ ') +
                Number(cupomCard.precoComCupom).toFixed(2).replace('.', ',');
              precoLinhaCupom.insertAdjacentElement('afterend', linhaPrecoCupom);
            }
          }
          var btnCard = card.querySelector('.acao .btn');
          if (btnCard) {
            trocarRotuloBotao(btnCard, 'Ver preço de hoje');
            btnCard.setAttribute('aria-label',
              'Ver preço de hoje e liberar o cupom desta oferta');
            btnCard.addEventListener('click', function () {
              card.setAttribute('data-revelar-cupom', '1');
              abrirDetalhe(card, btnCard);
              /* Sem preventDefault: o href de afiliado abre em
                 nova aba, como em todos os outros cards. */
            });
          }
        });
        var ofertaDiaCupom = document.querySelector('.oferta-dia');
        if (ofertaDiaCupom &&
            cupomDoProduto(ofertaDiaCupom.getAttribute('data-produto'))) {
          var odFotoCupom = ofertaDiaCupom.querySelector('.od-foto');
          if (odFotoCupom && !odFotoCupom.querySelector('.selo-cupom')) {
            odFotoCupom.insertAdjacentHTML('beforeend', seloCupomHtml());
          }
          var odCorpoCupom = ofertaDiaCupom.querySelector('.od-corpo');
          var cupomOd = cupomDoProduto(ofertaDiaCupom.getAttribute('data-produto'));
          if (odCorpoCupom && cupomOd && !ofertaDiaCupom.querySelector('.cupom-condicao-card')) {
            var condicaoOd = document.createElement('p');
            condicaoOd.className = 'cupom-condicao-card od-cupom-cond';
            condicaoOd.textContent = textoCondicaoCupom(cupomOd);
            odCorpoCupom.appendChild(condicaoOd);
          }
          var btnOd = ofertaDiaCupom.querySelector('.od-btn.principal');
          if (btnOd) {
            trocarRotuloBotao(btnOd, 'Ver preço de hoje');
            btnOd.addEventListener('click', function () {
              for (var i = 0; i < cards.length; i++) {
                if (cards[i].getAttribute('data-produto') ===
                    ofertaDiaCupom.getAttribute('data-produto')) {
                  cards[i].setAttribute('data-revelar-cupom', '1');
                  abrirDetalhe(cards[i], btnOd);
                  return;
                }
              }
              /* Sem preventDefault: o link de afiliado abre em
                 nova aba, como nos cards da grade. */
            });
          }
        }

        function normalizar(texto) {
          return (texto || '')
            .toLowerCase()
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '');
        }

        function textoBusca(el) {
          return normalizar(
            (el.getAttribute('data-nome') || '') + ' ' +
            (el.getAttribute('data-nome-completo') || '') + ' ' +
            (el.getAttribute('data-produto') || '') + ' ' +
            (el.getAttribute('data-busca') || '') + ' ' +
            (el.getAttribute('data-cat') || '')
          );
        }
        /* Busca por nome e por numero/modelo (revisao Claude
           15/12/2026): cada palavra do termo precisa aparecer
           (em qualquer ordem) e separadores nao importam —
           "p-20", "p20" e "P 20" acham a P-20; "faqueiro
           laguna 36" acha o Laguna 36. Produto existente
           nunca volta vazio por causa de hifen ou ordem. */
        function bateBusca(el, termo) {
          if (!termo) return true;
          var texto = textoBusca(el);
          if (texto.indexOf(termo) !== -1) return true;
          var textoJunto = texto.replace(/[^a-z0-9]/g, '');
          var termoJunto = termo.replace(/[^a-z0-9]/g, '');
          if (termoJunto.length >= 2 && textoJunto.indexOf(termoJunto) !== -1) return true;
          var palavras = termo.split(/\s+/).filter(function (p) { return p; });
          return palavras.length > 1 && palavras.every(function (p) {
            return texto.indexOf(p) !== -1 ||
              textoJunto.indexOf(p.replace(/[^a-z0-9]/g, '')) !== -1;
          });
        }

        function bateFiltro(el) {
          if (!filtroRapido) return true;
          if (filtroRapido === 'favoritos') return el.getAttribute('data-fav') === '1';
          if (filtroRapido === 'ate100') return numero(el, 'data-preco') <= 100;
          if (filtroRapido === 'off40') return numero(el, 'data-off') >= 40;
          var conds = Array.prototype.map.call(el.querySelectorAll('.pix'), function (c) { return c.textContent; }).join(' ');
          if (filtroRapido === 'pix') return conds.indexOf('no Pix') !== -1;
          if (filtroRapido === 'frete') return conds.indexOf('Frete grátis') !== -1;
          return true;
        }

        function bate(el, termo) {
          var bateCat = categoria === 'todos' || el.getAttribute('data-cat') === categoria;
          var bateBuscaOk = bateBusca(el, termo);
          var bateFaixa = true;
          if (faixaPreco) {
            var menor = numero(el, 'data-menor') || numero(el, 'data-preco');
            bateFaixa = menor >= faixaPreco.min && menor <= faixaPreco.max;
          }
          return bateCat && bateBuscaOk && bateFaixa && bateFiltro(el);
        }

        var DIVISORES = {
          beleza: ['Beleza', 'Skincare que entrega'],
          cabelo: ['Cabelo', 'Salão em casa'],
          cozinha: ['Cozinha', 'Cozinha equipada'],
          casa: ['Casa', 'Casa aconchegante']
        };
        var divisores = [];
        Object.keys(DIVISORES).forEach(function (cat) {
          var div = document.createElement('div');
          div.className = 'divisor';
          div.setAttribute('data-divisor', cat);
          var qtd = cards.filter(function (c) { return c.getAttribute('data-cat') === cat; }).length;
          div.innerHTML = '<h3>' + DIVISORES[cat][0] + '</h3><span class="d-sub">' +
            DIVISORES[cat][1] + ' · ' + qtd + (qtd === 1 ? ' oferta' : ' ofertas') + '</span>';
          divisores.push(div);
        });
        function posicionarDivisores() {
          divisores.forEach(function (div) {
            var cat = div.getAttribute('data-divisor');
            var primeiro = cards.filter(function (c) { return c.getAttribute('data-cat') === cat && !c.hasAttribute('data-topo'); })[0];
            if (primeiro) lista.insertBefore(div, primeiro);
          });
        }
        posicionarDivisores();

        /* Banner grande no topo da área selecionada: foto de
           destaque temática da categoria, com a quantidade de
           ofertas e o maior desconto real calculados dos cards.
           A foto vai embutida como data URI base64 para a
           exportação em arquivo único ficar autossuficiente;
           fotoNome guarda o nome lógico do arquivo — mesma foto,
           mesma chave e mesma ordem, só muda a origem. */
        var AREAS = {
          beleza: { nome: 'Beleza', frase: 'Skincare e perfume: do hidratante ao FPS 80.', foto: 'img/e9cfb58ed32e.webp', fotoNome: 'categoria-beleza-destaque.webp' },
          cabelo: { nome: 'Cabelo', frase: 'Salão em casa: prancha, secador e tratamento.', foto: 'img/89b6919c6d74.webp', fotoNome: 'categoria-cabelo-destaque.webp' },
          cozinha: { nome: 'Cozinha', frase: 'Eletro e utensílios para equipar de verdade.', foto: 'img/bc2e9e587f7e.webp', fotoNome: 'categoria-cozinha-destaque.webp' },
          casa: { nome: 'Casa', frase: 'Quarto e banheiro: o essencial bem escolhido.', foto: 'img/7c1249f0a0b9.webp', fotoNome: 'categoria-casa-destaque.webp' }
        };
        var areaDestaque = document.getElementById('area-destaque');
        var areaTrilha = document.getElementById('area-trilha');
        var areaSlides = Array.prototype.slice.call(document.querySelectorAll('.area-slide'));
        var areaPontos = Array.prototype.slice.call(document.querySelectorAll('.area-ponto'));
        var areaOfertas = document.getElementById('area-ofertas');
        var areaOfertasTitulo = document.getElementById('area-ofertas-titulo');
        var areaOfertasSub = document.getElementById('area-ofertas-sub');
        var areaOfertasOff = document.getElementById('area-ofertas-off');
        var areaFileira = document.getElementById('area-fileira');
        var areaVitrine = document.getElementById('area-vitrine');
        var areaVitrineK = document.getElementById('area-vitrine-k');
        var areaVitrineSub = document.getElementById('area-vitrine-sub');
        var areaFaixas = document.getElementById('area-faixas');
        var areaFaixaLimpar = document.getElementById('area-faixa-limpar');
        var areaAtual = '';
        /* Aba do destaque visível na página inicial: abre em
           Beleza e nunca some; o filtro da grade é outra coisa. */
        var areaAba = 'beleza';
        var abas = Array.prototype.slice.call(document.querySelectorAll('.area-aba'));
        /* Carrossel do destaque: a trilha desliza sozinha a cada
           5 segundos e gira só banner, faixa e vitrine — nunca
           filtra a grade sozinho. posicaoVisual conta os clones:
           0 = clone de Casa, 1..4 = slides reais, 5 = clone de
           Beleza; ao pousar num clone, a trilha volta sem
           transição para o slide real equivalente. */
        var ORDEM_AREAS = ['beleza', 'cabelo', 'cozinha', 'casa'];
        var rotacao = {
          duracao: 5000, decorrido: 0,
          visivel: false, arrastando: false,
          posicaoVisual: 1, direcao: 1, normalizarTimer: null,
          reduzido: window.matchMedia('(prefers-reduced-motion: reduce)').matches
        };
        /* Arrasto, aba ou pontinho: o próximo deslize automático
           só vem 5 segundos depois da interação. */
        function reiniciarTemporizador() {
          rotacao.decorrido = 0;
          atualizarProgresso();
        }
        function atualizarProgresso() {
          var fracao = rotacao.reduzido ? 0 : Math.min(1, rotacao.decorrido / rotacao.duracao);
          abas.forEach(function (aba) {
            var barra = aba.querySelector('.aba-progresso i');
            if (barra) barra.style.transform = 'scaleX(' +
              (aba.getAttribute('data-aba') === areaAba ? fracao : 0) + ')';
          });
        }
        /* Fotos dos 4 banners pré-carregadas: a troca automática
           nunca pisca esperando a imagem baixar. */
        ORDEM_AREAS.forEach(function (cat) {
          var pre = new Image(); pre.src = AREAS[cat].foto;
        });
        /* Cada slide (clones incluídos) mostra foto temática,
           nome, frase, maior desconto real e nº de ofertas
           verificadas da área, recalculados dos cards. */
        function atualizarSlides() {
          ORDEM_AREAS.forEach(function (cat) {
            var area = AREAS[cat];
            var daArea = cards.filter(function (c) { return c.getAttribute('data-cat') === cat; });
            var maiorOff = daArea.filter(function (c) { return c.getAttribute('data-sem-vitrine') !== '1'; })
              .reduce(function (m, c) { return Math.max(m, numero(c, 'data-off')); }, 0);
            areaSlides.forEach(function (slide) {
              if (slide.getAttribute('data-slide') !== cat) return;
              var foto = slide.querySelector('img');
              if (foto && foto.getAttribute('src') !== area.foto) foto.setAttribute('src', area.foto);
              var nome = slide.querySelector('.area-nome');
              if (nome) nome.textContent = area.nome;
              var frase = slide.querySelector('.area-frase');
              if (frase) frase.textContent = area.frase;
              var off = slide.querySelector('.area-off');
              if (off) {
                off.textContent = maiorOff > 0 ? 'até −' + Math.round(maiorOff) + '% OFF' : '';
                off.style.display = maiorOff > 0 ? '' : 'none';
              }
              var qtd = slide.querySelector('.area-qtd');
              if (qtd) qtd.textContent = daArea.length +
                (daArea.length === 1 ? ' oferta verificada' : ' ofertas verificadas');
            });
          });
        }
        /* Pousou num clone: volta sem transição para o slide real
           equivalente — o loop nunca mostra salto nem deslize
           para trás atravessando todos os banners. */
        function normalizarPosicao() {
          if (rotacao.normalizarTimer) {
            clearTimeout(rotacao.normalizarTimer);
            rotacao.normalizarTimer = null;
          }
          if (rotacao.posicaoVisual === 0) definirPosicaoVisual(4, false);
          else if (rotacao.posicaoVisual === 5) definirPosicaoVisual(1, false);
        }
        function definirPosicaoVisual(posicao, animar) {
          if (rotacao.normalizarTimer) {
            clearTimeout(rotacao.normalizarTimer);
            rotacao.normalizarTimer = null;
          }
          rotacao.posicaoVisual = posicao;
          if (areaTrilha) {
            if (animar === false) areaTrilha.classList.add('sem-transicao');
            else areaTrilha.classList.remove('sem-transicao');
            areaTrilha.style.transform = 'translateX(' + (-posicao * 100) + '%)';
            if (animar === false) {
              void areaTrilha.offsetWidth;
              areaTrilha.classList.remove('sem-transicao');
            }
          }
          if (posicao === 0 || posicao === 5) {
            if (animar !== false && !rotacao.reduzido) {
              rotacao.normalizarTimer = setTimeout(normalizarPosicao, 520);
            } else {
              normalizarPosicao();
            }
          }
        }
        /* Destino mais perto na trilha, clones incluídos: de Casa
           para Beleza desliza para a frente (clone), de Beleza
           para Casa desliza para trás (clone). */
        function posicaoMaisProxima(cat) {
          var alvo = ORDEM_AREAS.indexOf(cat) + 1;
          var melhor = alvo;
          [alvo - 4, alvo, alvo + 4].forEach(function (candidato) {
            if (candidato < 0 || candidato > 5) return;
            var distancia = Math.abs(candidato - rotacao.posicaoVisual);
            var melhorDistancia = Math.abs(melhor - rotacao.posicaoVisual);
            if (distancia < melhorDistancia ||
                (distancia === melhorDistancia && candidato > melhor)) {
              melhor = candidato;
            }
          });
          return melhor;
        }
        function irParaArea(cat) {
          if (!AREAS[cat]) return;
          normalizarPosicao();
          var destino = posicaoMaisProxima(cat);
          rotacao.direcao = destino >= rotacao.posicaoVisual ? 1 : -1;
          areaAba = cat;
          definirPosicaoVisual(destino, true);
          atualizarArea();
          atualizarProgresso();
        }
        function avancarArea(passo) {
          normalizarPosicao();
          var destino = rotacao.posicaoVisual + passo;
          rotacao.direcao = passo >= 0 ? 1 : -1;
          areaAba = ORDEM_AREAS[((destino - 1) % 4 + 4) % 4];
          definirPosicaoVisual(destino, true);
          atualizarArea();
          atualizarProgresso();
        }
        /* Faixas da vitrine: só entram as que têm produto real na
           categoria, pelo menor preço do card (Pix quando é menor). */
        var FAIXAS = [
          { min: 0, max: 99.99, rotulo: 'Até R$ 99' },
          { min: 100, max: 149.99, rotulo: 'R$ 100 a R$ 149' },
          { min: 150, max: 199.99, rotulo: 'R$ 150 a R$ 199' },
          { min: 200, max: Infinity, rotulo: 'Acima de R$ 200' }
        ];
        /* Faixa e vitrine das 4 áreas pré-montadas uma única vez:
           os nós (mini-cards e faixas, com as fotos já carregadas)
           ficam guardados e a troca de slide só os recoloca na
           tela, sem reconstruir o conteúdo nem piscar imagem. */
        var areasPreMontadas = {};
        function montarArea(cat, area, daArea, maiorOff) {
          var pronta = areasPreMontadas[cat];
          if (pronta) {
            areaOfertasTitulo.innerHTML = pronta.titulo;
            areaOfertasSub.textContent = pronta.sub;
            areaOfertasOff.innerHTML = pronta.off;
            areaOfertasOff.style.display = pronta.offDisplay;
            areaOfertas.setAttribute('aria-label', 'Ofertas de ' + area.nome);
            areaFileira.replaceChildren.apply(areaFileira, pronta.miniCards);
            areaFileira.scrollLeft = 0;
            areaVitrineK.textContent = 'Vitrine de ' + area.nome;
            areaVitrineSub.textContent = 'Ofertas de ' + area.nome.toLowerCase() +
              ' por faixa de preço — toque num card para ver só aquela faixa.';
            areaVitrine.setAttribute('aria-label', 'Descubra ofertas de ' + area.nome + ' por faixa de preço');
            areaFaixas.replaceChildren.apply(areaFaixas, pronta.faixaCards);
            areaFaixas.setAttribute('data-qtd', pronta.qtdFaixas);
            return;
          }
          var dados = daArea.map(function (card) {
            var d = dadosDoCard(card);
            card.setAttribute('data-menor', d.menor.toFixed(2));
            d.indice = cards.indexOf(card);
            d.offNum = numero(card, 'data-off');
            return d;
          });
          /* Faixa "Ofertas de [área]": maiores descontos primeiro. */
          areaOfertasTitulo.innerHTML = 'Ofertas de <em>' + escapar(area.nome) + '</em>';
          areaOfertasSub.textContent = daArea.length +
            (daArea.length === 1 ? ' oferta verificada' : ' ofertas verificadas') +
            ' · preços conferidos pelo nosso link (data em cada oferta)';
          areaOfertasOff.innerHTML = maiorOff > 0
            ? '<small>Até</small>−' + Math.round(maiorOff) + '% OFF' : '';
          areaOfertasOff.style.display = maiorOff > 0 ? '' : 'none';
          areaOfertas.setAttribute('aria-label', 'Ofertas de ' + area.nome);
          var ordenados = dados.filter(function (d) { return !d.semVitrine; }).sort(function (a, b) {
            return (b.offNum - a.offNum) || (b.economia - a.economia);
          });
          areaFileira.innerHTML = ordenados.map(function (d) {
            /* Preço final com cupom também no mini-card, igual ao
               card principal: só quando o cupom já mostra o preço
               final antes do clique (soPrecoAntes + precoComCupom);
               o preço sem cupom continua sendo o "por" acima. */
            var cupomPreco = d.cupom &&
              d.cupom.precoComCupom
              ? (d.cupom.jaAplicado ? 'já com cupom ' : 'com cupom ') +
                reais(Number(d.cupom.precoComCupom)) : '';
            var cupomHtml = cupomPreco
              ? (d.cupom.jaAplicado ? 'já com cupom ' : 'com cupom ') +
                '<br class="mini-cupom-quebra" />' +
                reais(Number(d.cupom.precoComCupom)) : '';
            return '<button type="button" class="mini-card" data-mini="' + d.indice + '"' +
              ' aria-label="Ver detalhes da oferta: ' + escapar(d.nome) +
              (d.cupom && cupomDestaqueNoCard(d.cupom, d.menor) ? ' — tem cupom' + (cupomPreco ? ', ' + cupomPreco : '') : '') + '">' +
              '<span class="mini-foto"><img src="' + escapar(d.imgCard) + '" alt="" loading="lazy" decoding="async" width="800" height="800" />' +
              (d.offNum > 0 ? '<span class="mini-off">−' + Math.round(d.offNum) + '%</span>' : '') +
              (d.cupom && cupomDestaqueNoCard(d.cupom, d.menor) ? seloCupomHtml() : '') +
              '</span><span class="mini-corpo">' +
              '<span class="mini-de">' + (d.de > d.menor ? 'de <s>' + escapar(d.deTexto) + '</s>' : '') + '</span>' +
              '<span class="mini-por">' + reais(d.menor) + '</span>' +
              '<span class="mini-pix' + (cupomPreco ? ' mini-cupom' : '') + '">' +
              (cupomHtml || (d.menorNoPix ? 'no Pix' : '')) + '</span>' +
              '</span></button>';
          }).join('');
          areaFileira.scrollLeft = 0;
          /* Vitrine por faixa de preço, com a foto real do maior
             desconto de cada faixa. */
          areaVitrineK.textContent = 'Vitrine de ' + area.nome;
          areaVitrineSub.textContent = 'Ofertas de ' + area.nome.toLowerCase() +
            ' por faixa de preço — toque num card para ver só aquela faixa.';
          areaVitrine.setAttribute('aria-label', 'Descubra ofertas de ' + area.nome + ' por faixa de preço');
          var faixasHtml = '';
          var qtdFaixas = 0;
          FAIXAS.forEach(function (faixa) {
            var daFaixa = dados.filter(function (d) {
              return !d.semVitrine && d.menor >= faixa.min && d.menor <= faixa.max;
            });
            if (!daFaixa.length) return;
            qtdFaixas++;
            var daFaixaVitrine = daFaixa.filter(function (d) { return !d.semVitrine; });
            var destaque = (daFaixaVitrine.length ? daFaixaVitrine : daFaixa).slice().sort(function (a, b) {
              return (b.offNum - a.offNum) || (b.economia - a.economia);
            })[0];
            var aPartir = Math.min.apply(null, daFaixa.map(function (d) { return d.menor; }));
            faixasHtml += '<button type="button" class="faixa-card" data-faixa-min="' + faixa.min +
              '" data-faixa-max="' + (faixa.max === Infinity ? '999999' : faixa.max) +
              '" aria-pressed="false" aria-label="Ver ofertas de ' + escapar(area.nome) + ' — ' +
              escapar(faixa.rotulo) + '">' +
              '<span class="faixa-foto">' + (destaque.imgCard
                ? '<img src="' + escapar(destaque.imgCard) + '" alt="" loading="lazy" decoding="async" width="800" height="800" />'
                : '<span class="foto-placeholder-txt">Foto em preparação</span>') + '</span>' +
              '<span class="faixa-selo">Filtrando</span>' +
              '<span class="faixa-legenda"><span class="faixa-rotulo">' + escapar(faixa.rotulo) + '</span>' +
              '<span class="faixa-info">' + daFaixa.length +
              (daFaixa.length === 1 ? ' oferta' : ' ofertas') +
              ' · a partir de ' + reais(aPartir) + '</span></span></button>';
          });
          areaFaixas.innerHTML = faixasHtml;
          areaFaixas.setAttribute('data-qtd', qtdFaixas);
          areasPreMontadas[cat] = {
            titulo: areaOfertasTitulo.innerHTML,
            sub: areaOfertasSub.textContent,
            off: areaOfertasOff.innerHTML,
            offDisplay: areaOfertasOff.style.display,
            qtdFaixas: qtdFaixas,
            miniCards: Array.prototype.slice.call(areaFileira.children),
            faixaCards: Array.prototype.slice.call(areaFaixas.children)
          };
        }
        /* Pré-monta as 4 áreas já na abertura (tudo síncrono,
           antes da primeira exibição do destaque): depois disso,
           cada troca de slide só alterna os nós prontos. A
           exibição inicial continua sendo Beleza, via
           atualizarArea na primeira aplicar(). */
        ORDEM_AREAS.forEach(function (cat) {
          var daArea = cards.filter(function (c) { return c.getAttribute('data-cat') === cat; });
          var maiorOff = daArea.filter(function (c) { return c.getAttribute('data-sem-vitrine') !== '1'; })
            .reduce(function (m, c) { return Math.max(m, numero(c, 'data-off')); }, 0);
          montarArea(cat, AREAS[cat], daArea, maiorOff);
        });
        function atualizarArea() {
          if (!areaDestaque) return;
          /* O destaque fica sempre visível e segue a aba: a
             rotação automática gira só o destaque, sem filtrar a
             grade. Quem sincroniza os dois é o toque da pessoa
             (aba, categoria ou faixa), via selecionarCategoria. */
          var catArea = areaAba;
          var area = AREAS[catArea];
          if (!area) return;
          areaAba = catArea;
          abas.forEach(function (a) {
            a.setAttribute('aria-pressed', a.getAttribute('data-aba') === catArea ? 'true' : 'false');
          });
          areaPontos.forEach(function (ponto) {
            ponto.setAttribute('aria-current',
              ponto.getAttribute('data-ponto') === catArea ? 'true' : 'false');
          });
          areaSlides.forEach(function (slide) {
            var ativo = !slide.hasAttribute('data-clone') &&
              slide.getAttribute('data-slide') === catArea;
            if (ativo) slide.removeAttribute('aria-hidden');
            else slide.setAttribute('aria-hidden', 'true');
          });
          var daArea = cards.filter(function (c) { return c.getAttribute('data-cat') === catArea; });
          var maiorOff = daArea.reduce(function (m, c) { return Math.max(m, numero(c, 'data-off')); }, 0);
          areaDestaque.setAttribute('data-cat', catArea);
          atualizarSlides();
          areaDestaque.hidden = false;
          if (areaOfertas) areaOfertas.hidden = false;
          if (areaVitrine) areaVitrine.hidden = false;
          if (areaAtual !== catArea) {
            areaAtual = catArea;
            montarArea(catArea, area, daArea, maiorOff);
            /* Faixa e vitrine entram pelo mesmo lado do deslize. */
            var classeTroca = rotacao.direcao < 0 ? 'troca-voltando' : 'troca';
            [areaOfertas, areaVitrine].forEach(function (el) {
              if (!el) return;
              el.classList.remove('troca', 'troca-voltando');
              void el.offsetWidth;
              el.classList.add(classeTroca);
            });
          }
          /* Estado da faixa selecionada na vitrine. */
          if (areaFaixas) {
            Array.prototype.forEach.call(areaFaixas.querySelectorAll('.faixa-card'), function (botao) {
              var ativa = !!faixaPreco && categoria === catArea &&
                parseFloat(botao.getAttribute('data-faixa-min')) === faixaPreco.min;
              botao.setAttribute('aria-pressed', ativa ? 'true' : 'false');
            });
          }
          if (areaFaixaLimpar) areaFaixaLimpar.hidden = !faixaPreco;
        }
        /* Mini-card abre o detalhe; faixa filtra a grade da área. */
        if (areaFileira) {
          areaFileira.addEventListener('click', function (ev) {
            var botao = ev.target.closest ? ev.target.closest('[data-mini]') : null;
            if (!botao) return;
            var card = cards[parseInt(botao.getAttribute('data-mini'), 10)];
            if (card) abrirDetalhe(card, botao);
          });
          var setaAnterior = document.getElementById('area-seta-anterior');
          var setaProxima = document.getElementById('area-seta-proxima');
          function rolarFileira(direcao) {
            var primeiro = areaFileira.querySelector('.mini-card');
            var passo = primeiro ? primeiro.offsetWidth + 14 : 190;
            var suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            areaFileira.scrollBy({ left: direcao * passo, behavior: suave ? 'smooth' : 'auto' });
          }
          if (setaAnterior) setaAnterior.addEventListener('click', function () { rolarFileira(-1); });
          if (setaProxima) setaProxima.addEventListener('click', function () { rolarFileira(1); });
        }
        if (areaFaixas) {
          areaFaixas.addEventListener('click', function (ev) {
            var botao = ev.target.closest ? ev.target.closest('[data-faixa-min]') : null;
            if (!botao) return;
            var min = parseFloat(botao.getAttribute('data-faixa-min'));
            var max = parseFloat(botao.getAttribute('data-faixa-max'));
            faixaPreco = (faixaPreco && faixaPreco.min === min && categoria === areaAba)
              ? null : { min: min, max: max };
            if (faixaPreco && categoria !== areaAba) {
              categoria = areaAba;
              atalhos.forEach(function (a) { a.setAttribute('aria-pressed', a.getAttribute('data-cat') === categoria ? 'true' : 'false'); });
              chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-cat') === categoria ? 'true' : 'false'); });
            }
            aplicar();
            if (faixaPreco) {
              var alvo = document.getElementById('selecao');
              var suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
              alvo.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
            }
          });
        }
        if (areaFaixaLimpar) {
          areaFaixaLimpar.addEventListener('click', function () {
            faixaPreco = null;
            aplicar();
          });
        }
        function irAoTopoDaArea() {
          /* Categoria escolhida: rola até o banner do destaque já
             montado na área (painel e descoberta logo abaixo),
             como abrir a página da categoria. */
          var alvo = categoria !== 'todos'
            ? (areaDestaque || document.getElementById('destaque-secao'))
            : document.getElementById('selecao');
          var suave = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          alvo.scrollIntoView({ behavior: suave ? 'smooth' : 'auto', block: 'start' });
        }

        function aplicar() {
          var termo = normalizar(busca.value.trim());
          var mostraDivisores = categoria === 'todos' && !termo && !filtroRapido && ordenar.value === 'padrao';
          divisores.forEach(function (div) { div.style.display = mostraDivisores ? '' : 'none'; });
          atualizarArea();
          lista.classList.toggle('com-divisores', mostraDivisores || categoria === 'casa');
          var visiveis = 0;
          var cardsVisiveis = [];
          cards.forEach(function (card) {
            var mostra = bate(card, termo);
            card.style.display = mostra ? '' : 'none';
            if (mostra) { visiveis++; cardsVisiveis.push(card); }
          });
          /* Depois de filtrar/buscar/ordenar, os cards visíveis na
             tela revelam de novo em cascata. */
          if (window.__reanimarCards) window.__reanimarCards(cardsVisiveis);
          if (destaque) destaque.style.display = bate(destaque, termo) ? '' : 'none';
          vazio.classList.toggle('mostra', visiveis === 0);
          var vazioTitulo = document.getElementById('vazio-titulo');
          var vazioTexto = document.getElementById('vazio-texto');
          if (vazioTitulo && vazioTexto) {
            if (filtroRapido === 'favoritos' && visiveis === 0) {
              vazioTitulo.textContent = 'Nenhum favorito ainda';
              vazioTexto.textContent = 'Toque no coração de uma oferta para guardá-la aqui e comparar depois.';
            } else {
              vazioTitulo.textContent = 'Nenhuma oferta encontrada';
              vazioTexto.textContent = 'Tente outro nome, marca ou categoria — ou explore uma das categorias abaixo.';
            }
          }
          limpar.classList.toggle('mostra', busca.value.length > 0);
          contagem.textContent = visiveis === 1
            ? '1 oferta encontrada'
            : visiveis + ' ofertas encontradas';
        }

        function numero(el, attr) {
          var v = parseFloat(el.getAttribute(attr));
          return isNaN(v) ? 0 : v;
        }

        function ordenarCards() {
          var modo = ordenar.value;
          var ordenados = cards.slice();
          ordenados.sort(function (a, b) {
            var r = 0;
            if (modo === 'desconto') r = numero(b, 'data-off') - numero(a, 'data-off');
            else if (modo === 'economia') r = numero(b, 'data-economia') - numero(a, 'data-economia');
            else if (modo === 'preco') r = numero(a, 'data-preco') - numero(b, 'data-preco');
            if (r === 0) r = numero(a, 'data-ordem') - numero(b, 'data-ordem');
            return r;
          });
          ordenados.forEach(function (card) { lista.appendChild(card); });
          lista.appendChild(vazio);
          posicionarDivisores();
          aplicar();
        }

        function selecionarCategoria(cat) {
          categoria = cat;
          faixaPreco = null;
          atalhos.forEach(function (a) { a.setAttribute('aria-pressed', a.getAttribute('data-cat') === cat ? 'true' : 'false'); });
          chips.forEach(function (c) { c.setAttribute('aria-pressed', c.getAttribute('data-cat') === cat ? 'true' : 'false'); });
          /* Categoria escolhida pela pessoa: a trilha desliza até
             o slide dela e o temporizador recomeça do zero. */
          if (AREAS[cat]) {
            reiniciarTemporizador();
            irParaArea(cat);
          }
        }

        /* Aba ou pontinho: vai direto ao slide da área, faixa e
           vitrine acompanham, e o próximo deslize automático só
           vem 5 segundos depois do toque. A grade só muda se já
           estava filtrada em outra categoria. */
        function escolherAreaDestaque(cat) {
          reiniciarTemporizador();
          if (categoria !== 'todos' && categoria !== cat) {
            selecionarCategoria(cat);
          } else {
            faixaPreco = null;
            irParaArea(cat);
          }
          aplicar();
        }
        abas.forEach(function (aba) {
          aba.addEventListener('click', function () {
            escolherAreaDestaque(aba.getAttribute('data-aba'));
          });
        });
        areaPontos.forEach(function (ponto) {
          ponto.addEventListener('click', function () {
            escolherAreaDestaque(ponto.getAttribute('data-ponto'));
          });
        });

        /* ---------- Carrossel do destaque ----------
           Beleza → Cabelo → Cozinha → Casa → Beleza, deslizando
           sozinho a cada 5 segundos, com a barrinha da aba ativa
           mostrando o tempo. O mouse parado sobre o banner
           (hover) NÃO congela a rotação, nem pressionar a seção
           sem arrastar. Pausa só com detalhe aberto, seção fora
           da tela, aba oculta ou prefers-reduced-motion — e a
           troca automática espera o arrasto horizontal em
           andamento terminar. Arrasto, aba e pontinho reiniciam
           o temporizador do zero. A fileira de mini-cards volta
           ao início alinhada a cada troca de área e o deslize
           manual encaixa card a card (scroll-snap). */
        function podeGirar() {
          return !rotacao.reduzido && rotacao.visivel && !document.hidden &&
            !document.body.classList.contains('travado') &&
            !rotacao.arrastando;
        }
        var ultimoQuadro = 0;
        var estavaTravado = false;
        function quadroRotacao(agora) {
          requestAnimationFrame(quadroRotacao);
          /* Tempo real de relógio, sem teto por quadro: com
             poucos quadros por segundo, um teto esticaria os
             5 segundos para perto de 10. Nas pausas permitidas
             o quadro continua rodando e atualizando
             ultimoQuadro, então nada acumula; aba oculta para
             o rAF e o retorno zera ultimoQuadro abaixo. */
          var dt = ultimoQuadro ? agora - ultimoQuadro : 0;
          ultimoQuadro = agora;
          var travado = document.body.classList.contains('travado');
          /* Fechou o detalhe: o tempo decorrido zera e a próxima
             troca automática vem ~5 segundos depois de fechar,
             sem pausa extra na retomada. */
          if (estavaTravado && !travado) reiniciarTemporizador();
          estavaTravado = travado;
          if (!podeGirar()) { atualizarProgresso(); return; }
          rotacao.decorrido += dt;
          if (rotacao.decorrido >= rotacao.duracao) {
            rotacao.decorrido = 0;
            avancarArea(1);
          }
          atualizarProgresso();
        }
        requestAnimationFrame(quadroRotacao);
        document.addEventListener('visibilitychange', function () { ultimoQuadro = 0; });
        window.addEventListener('focus', function () { ultimoQuadro = 0; });
        /* Só gira com o banner na tela: saiu da seção, congela. */
        if (window.IntersectionObserver && areaDestaque) {
          new IntersectionObserver(function (entradas) {
            rotacao.visivel = entradas[0].isIntersecting;
          }, { threshold: 0.2 }).observe(areaDestaque);
        } else { rotacao.visivel = true; }
        var mqReduzido = window.matchMedia('(prefers-reduced-motion: reduce)');
        if (mqReduzido.addEventListener) mqReduzido.addEventListener('change', function (ev) {
          rotacao.reduzido = ev.matches;
          rotacao.decorrido = 0;
          if (rotacao.reduzido) normalizarPosicao();
          atualizarProgresso();
        });
        /* Arrastar o banner para o lado troca de slide na mão, com
           a trilha seguindo o dedo e encaixe suave ao soltar.
           Só gesto com dominância horizontal conta: rolagem
           vertical começando no banner nunca troca de slide, e
           cancelamento do gesto também não troca. */
        if (areaDestaque && areaTrilha) {
          var arrasto = null;
          function transformAtualPx() {
            var estilo = window.getComputedStyle(areaTrilha).transform;
            if (!estilo || estilo === 'none') {
              return -rotacao.posicaoVisual * areaDestaque.clientWidth;
            }
            try {
              return new window.DOMMatrixReadOnly(estilo).m41;
            } catch (e) {
              var partes = estilo.match(/matrix\(([^)]+)\)/);
              return partes ? parseFloat(partes[1].split(',')[4]) || 0 : 0;
            }
          }
          areaDestaque.addEventListener('pointerdown', function (ev) {
            if (arrasto || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
            arrasto = {
              id: ev.pointerId, inicioX: ev.clientX, inicioY: ev.clientY,
              tempo: performance.now(), eixo: null, basePx: 0,
              largura: areaDestaque.clientWidth || 1
            };
            try { areaDestaque.setPointerCapture(ev.pointerId); } catch (e) {}
          });
          areaDestaque.addEventListener('pointermove', function (ev) {
            if (!arrasto || ev.pointerId !== arrasto.id) return;
            var dx = ev.clientX - arrasto.inicioX;
            var dy = ev.clientY - arrasto.inicioY;
            if (!arrasto.eixo) {
              if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
              if (Math.abs(dx) < Math.abs(dy) * 1.25) {
                arrasto.eixo = 'vertical';
                return;
              }
              arrasto.eixo = 'horizontal';
              rotacao.arrastando = true;
              arrasto.basePx = transformAtualPx() - dx;
              if (rotacao.normalizarTimer) {
                clearTimeout(rotacao.normalizarTimer);
                rotacao.normalizarTimer = null;
              }
              areaDestaque.classList.add('arrastando');
            }
            if (arrasto.eixo !== 'horizontal') return;
            var limitado = Math.max(-arrasto.largura, Math.min(arrasto.largura, dx));
            var destinoPx = Math.max(-5 * arrasto.largura,
              Math.min(0, arrasto.basePx + limitado));
            areaTrilha.style.transform = 'translateX(' + destinoPx + 'px)';
          });
          function fimArrasto(ev) {
            if (!arrasto || ev.pointerId !== arrasto.id) return;
            var gesto = arrasto;
            arrasto = null;
            rotacao.arrastando = false;
            var dx = ev.clientX - gesto.inicioX;
            var dy = ev.clientY - gesto.inicioY;
            /* Deslize rápido sem pointermove intermediário: decide
               o eixo pela posição final, com a mesma dominância
               horizontal exigida durante o arrasto. */
            if (!gesto.eixo && Math.abs(dx) >= 42) {
              gesto.eixo = Math.abs(dx) >= Math.abs(dy) * 1.25
                ? 'horizontal' : 'vertical';
            }
            /* Rolagem vertical: a página rola e o slide fica. */
            if (gesto.eixo === 'vertical') return;
            areaDestaque.classList.remove('arrastando');
            reiniciarTemporizador();
            if (gesto.eixo !== 'horizontal') return;
            var velocidade = dx / Math.max(1, performance.now() - gesto.tempo);
            var limiar = Math.max(42, Math.min(72, gesto.largura * 0.08));
            var destino = rotacao.posicaoVisual;
            if (dx <= -limiar || (dx <= -24 && velocidade <= -0.45)) destino++;
            else if (dx >= limiar || (dx >= 24 && velocidade >= 0.45)) destino--;
            destino = Math.max(0, Math.min(5, destino));
            if (destino === rotacao.posicaoVisual) {
              definirPosicaoVisual(destino, true);
              return;
            }
            rotacao.direcao = destino > rotacao.posicaoVisual ? 1 : -1;
            areaAba = ORDEM_AREAS[((destino - 1) % 4 + 4) % 4];
            definirPosicaoVisual(destino, true);
            atualizarArea();
            atualizarProgresso();
          }
          function cancelarArrasto(ev) {
            if (!arrasto || ev.pointerId !== arrasto.id) return;
            var eraHorizontal = arrasto.eixo === 'horizontal';
            arrasto = null;
            rotacao.arrastando = false;
            areaDestaque.classList.remove('arrastando');
            if (!eraHorizontal) return;
            /* Cancelamento nunca troca: volta ao slide atual. */
            definirPosicaoVisual(rotacao.posicaoVisual, true);
            reiniciarTemporizador();
          }
          areaDestaque.addEventListener('pointerup', fimArrasto);
          areaDestaque.addEventListener('pointercancel', cancelarArrasto);
          areaTrilha.addEventListener('transitionend', function (ev) {
            if (ev.propertyName === 'transform' && !arrasto) normalizarPosicao();
          });
        }
        atualizarProgresso();

        atalhos.forEach(function (atalho) {
          atalho.addEventListener('click', function () {
            selecionarCategoria(atalho.getAttribute('data-cat'));
            aplicar();
            irAoTopoDaArea();
          });
        });
        chips.forEach(function (chip) {
          chip.addEventListener('click', function () {
            selecionarCategoria(chip.getAttribute('data-cat'));
            aplicar();
            irAoTopoDaArea();
          });
        });

        filtros.forEach(function (f) {
          f.addEventListener('click', function () {
            var valor = f.getAttribute('data-filtro');
            filtroRapido = filtroRapido === valor ? '' : valor;
            filtros.forEach(function (o) { o.setAttribute('aria-pressed', o.getAttribute('data-filtro') === filtroRapido ? 'true' : 'false'); });
            aplicar();
          });
        });
        ordenar.addEventListener('change', ordenarCards);
        busca.addEventListener('input', function () { faixaPreco = null; aplicar(); });
        limpar.addEventListener('click', function () {
          busca.value = '';
          aplicar();
          busca.focus();
        });
        var buscaBtn = document.getElementById('busca-btn');
        function reduzMovimentoBusca() {
          return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        }
        /* Correcao de funil (Clarity 15/12/2026: clique morto no
           botao Buscar): clicar em Buscar ou apertar Enter EXECUTA
           a busca na hora — reaplica o filtro com o termo atual,
           fecha as sugestoes e rola ate o catalogo ja filtrado,
           com a contagem de resultados em destaque. Sem termo,
           mostra a selecao inteira: nunca e um clique sem efeito. */
        function executarBusca() {
          faixaPreco = null;
          aplicar();
          if (typeof fecharSugestoes === 'function') fecharSugestoes();
          var alvo = document.getElementById('selecao');
          if (alvo) alvo.scrollIntoView({ behavior: reduzMovimentoBusca() ? 'auto' : 'smooth', block: 'start' });
          if (contagem) {
            contagem.classList.remove('busca-flash');
            void contagem.offsetWidth;
            contagem.classList.add('busca-flash');
            setTimeout(function () { contagem.classList.remove('busca-flash'); }, 1600);
          }
        }
        function irParaSelecao() { executarBusca(); }
        if (buscaBtn) buscaBtn.addEventListener('click', executarBusca);
        function ajustarPlaceholder() {
          busca.setAttribute('placeholder',
            window.innerWidth < 700 ? 'Buscar produto...' : 'Buscar produto ou marca...');
        }
        ajustarPlaceholder();
        window.addEventListener('resize', ajustarPlaceholder);
        busca.addEventListener('keydown', function (ev) {
          if (ev.key !== 'Enter') return;
          /* Com uma sugestao destacada pelas setas, o Enter abre o
             produto (tratado no bloco de sugestoes); sem destaque,
             o Enter executa a busca e mostra o catalogo filtrado. */
          if (document.querySelector('.sugestao.ativa')) return;
          ev.preventDefault();
          executarBusca();
        });
        document.getElementById('resetar').addEventListener('click', function () {
          busca.value = '';
          filtroRapido = '';
          filtros.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
          selecionarCategoria('todos');
          aplicar();
        });

        if (destaque) {
          destaque.addEventListener('click', function (ev) {
            ev.preventDefault();
            busca.value = '';
            selecionarCategoria('todos');
            aplicar();
            var alvo = document.getElementById('card-prancha-p20');
            if (alvo) {
              alvo.scrollIntoView({ behavior: 'smooth', block: 'center' });
              alvo.classList.remove('flash');
              void alvo.offsetWidth;
              alvo.classList.add('flash');
              setTimeout(function () { alvo.classList.remove('flash'); }, 2000);
            }
          });
        }

        /* ---------- Barra fixa ao rolar ---------- */
        var barra = document.getElementById('barra-fixa');
        var hero = document.querySelector('.hero');
        function aoRolar() {
          /* Com o detalhe aberto, a barra fixa nunca reaparece. */
          var mostrar = !document.body.classList.contains('travado') &&
            window.scrollY > hero.offsetHeight + 140;
          barra.classList.toggle('mostra', mostrar);
          barra.setAttribute('aria-hidden', mostrar ? 'false' : 'true');
          Array.prototype.forEach.call(barra.querySelectorAll('button'), function (b) {
            b.tabIndex = mostrar ? 0 : -1;
          });
        }
        window.addEventListener('scroll', aoRolar, { passive: true });
        aoRolar();
        document.getElementById('barra-busca').addEventListener('click', function () {
          window.scrollTo({ top: 0, behavior: 'smooth' });
          setTimeout(function () { busca.focus(); }, 450);
        });

        /* ---------- Dados reais lidos de cada card ---------- */
        function precoDe(texto) {
          var m = (texto || '').replace(/\./g, '').match(/(\d+),(\d{2})/);
          return m ? parseFloat(m[1] + '.' + m[2]) : 0;
        }
        function reais(v) {
          return 'R$ ' + v.toFixed(2).replace('.', ',').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
        }
        function texto(el, seletor) {
          var n = el.querySelector(seletor);
          return n ? n.textContent.trim() : '';
        }
        function dadosDoCard(card) {
          var img = card.querySelector('.foto img');
          var video = card.querySelector('.foto video');
          var btn = card.querySelector('.acao .btn');
          var condicoes = Array.prototype.map.call(card.querySelectorAll('.pix'), function (p) {
            return p.textContent.trim();
          });
          var avaliacao = texto(card, '.avaliacao');
          var nota = avaliacao ? parseFloat(avaliacao.replace(',', '.')) : 0;
          var de = precoDe(texto(card, '.de'));
          var porTexto = texto(card, '.por');
          var por = precoDe(porTexto);
          /* Economia sempre pelo MENOR preço do card: se houver
             condição "R$ X no Pix" abaixo do preço em outros meios,
             é o Pix que vale; sem Pix diferenciado, vale o "por". */
          var pix = 0;
          condicoes.forEach(function (c) {
            if (c.indexOf('no Pix') !== -1) pix = precoDe(c);
          });
          /* Desconto só no Pix (outros meios = preço "de"): o card
             já mostra o Pix como preço principal (.por) e o preço
             em outros meios como referência menor. */
          var pixPrincipal = card.getAttribute('data-preco-pix-principal') === '1';
          if (pixPrincipal) pix = por;
          var menorNoPix = pix > 0 && (pix < por || pixPrincipal);
          var menor = pixPrincipal ? por : (menorNoPix ? pix : por);
          return {
            card: card,
            nome: card.getAttribute('data-nome-completo') || texto(card, 'h3'),
            nomeCurto: card.getAttribute('data-nome-curto') || texto(card, 'h3'),
            cat: texto(card, '.cat-label'),
            categoria: card.getAttribute('data-cat'),
            img: img ? (img.getAttribute('data-original') || img.getAttribute('src')) : '',
            imgCard: img ? img.getAttribute('src') : '',
            imgAlt: img ? img.getAttribute('alt') : '',
            video: video ? (video.getAttribute('src') ||
              (video.querySelector('source') ? video.querySelector('source').getAttribute('src') : '')) :
              (card.getAttribute('data-video') || ''),
            semVitrine: card.getAttribute('data-sem-vitrine') === '1',
            semLink: card.getAttribute('data-sem-link') === '1',
            off: texto(card, '.off'),
            deTexto: texto(card, '.de'),
            de: de,
            porTexto: porTexto,
            por: por,
            pix: pix,
            menor: menor,
            menorNoPix: menorNoPix,
            pixPrincipal: pixPrincipal,
            economia: de > menor ? de - menor : 0,
            condicoes: condicoes,
            avaliacao: avaliacao,
            nota: nota,
            verificado: texto(card, '.verificado'),
            microGenerico: card.getAttribute('data-micro-generico') === '1',
            cupom: cupomDoCard(card),
            link: btn ? btn.getAttribute('href') : '#'
          };
        }

        /* ---------- Conteúdo de detalhe por produto ----------
           Benefícios e alertas escritos a partir do que o produto é
           (nome, conteúdo e foto oficial). Nada de nota, venda ou
           especificação que não esteja no card. */
        var DETALHES = [
          { chave: 'kit aromatizador difusor umidificador', id: 'kit-aromatizador-nattuaromas', semLojaOficial: true, legendaPrincipal: 'Difusor umidificador com LED de 7 cores + 12 essências de 10ml para perfumar o quarto', resumo: 'Aromatizador difusor umidificador elétrico Nattuaromas: umidifica o ar com névoa, perfuma o ambiente com as 12 essências de 10ml do kit e ainda tem LED de 7 cores — ideal para o quarto e a mesa de cabeceira. De R$ 98,90 por R$ 79,90 (19% OFF), com entrega estimada até 18/12/2026 — confira o prazo para o seu CEP. Nota 4,8 em 2,7 mil avaliações e 6 mil+ vendidos. Preço conferido em 16/12/2026.', custo: '',
            beneficios: [
              '<b>Umidifica e perfuma ao mesmo tempo:</b> a névoa do difusor deixa o ar do quarto mais agradável e espalha a fragrância da essência escolhida.',
              '<b>12 essências de 10ml no kit:</b> dá para variar o aroma conforme o dia — relaxar à noite, refrescar de manhã — sem comprar frasco por frasco.',
              '<b>LED de 7 cores:</b> luz ambiente para a mesa de cabeceira, no clima de abajur suave na hora de dormir.',
              '<b>Quem comprou aprovou:</b> nota <b>4,8</b> em 2,7 mil avaliações e 6 mil+ vendidos, com garantia de 3 meses do fabricante.'
            ],
            vale: [
              '<b>Entrega estimada até 18/12/2026:</b> confira o prazo para o seu CEP na página da oferta antes de finalizar.',
              'As essências são frascos de <b>10ml</b> cada — o kit traz variedade para experimentar; o aroma que você mais usar vai acabar primeiro.',
              'Sai por <b>R$ 79,90</b> — 19% OFF sobre R$ 98,90, economia de R$ 19,00. Preço conferido em <b>16/12/2026</b>; preço e estoque podem mudar na página do produto.'
            ],
            ficha: [['Kit', 'Difusor umidificador elétrico + 12 essências de 10ml'], ['Marca', 'Nattuaromas'], ['Funções', 'Aromatizador, difusor e umidificador com névoa'], ['Iluminação', 'LED de 7 cores'], ['Indicação', 'Quarto e mesa de cabeceira'], ['Garantia', '3 meses do fabricante'], ['Avaliação', '4,8 (2,7 mil avaliações) · 6 mil+ vendidos'], ['Entrega', 'Estimada até 18/12/2026 · confira o prazo para o seu CEP'], ['Preço', 'De R$ 98,90 por R$ 79,90 (19% OFF) — economia de R$ 19,00'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['O que vem no kit?', 'O difusor umidificador elétrico Nattuaromas com LED de 7 cores e 12 essências de 10ml para variar o aroma do ambiente.'],
              ['Para onde ele é indicado?', 'Para o quarto e a mesa de cabeceira: umidifica o ar com névoa, perfuma o ambiente e funciona como luz ambiente com o LED de 7 cores.'],
              ['Quando chega?', 'A entrega é estimada até 18/12/2026 nesta oferta — confira o prazo para o seu CEP na página do produto ao finalizar.'],
              ['Qual é o preço?', 'De R$ 98,90 por R$ 79,90 (19% OFF) — economia de R$ 19,00, com garantia de 3 meses do fabricante. Preço conferido em 16/12/2026.']
            ] },
          { chave: 'jogo de panelas turim tramontina 5 pecas', id: 'jogo-panelas-turim-tramontina-5-pecas', legendaPrincipal: '5 peças vermelhas antiaderentes Starflon Max — caçarola, panela, frigideira, fervedor e colher', resumo: 'Jogo de panelas Turim Tramontina de 5 peças antiaderentes Starflon Max, na cor vermelha: caçarola, panela, frigideira, fervedor e colher, nos tamanhos Ø16, Ø18 e Ø20 cm, na loja oficial Super Depo. De R$ 349,90 por R$ 179,99 no Pix (48% OFF) — economia de R$ 169,91 —, ou R$ 189,99 em outros meios, parcelamento com juros: até 18x com cartão Mercado Pago ou até 12x nos demais cartões — valor da parcela e total na página da oferta. Entrega grátis nesta oferta · confira o prazo para o seu CEP. Nota 4,8 em 456 avaliações e +1.000 vendidos. Preço conferido em 17/12/2026.', custo: 'cerca de R$ 36,00 por peça (5 peças, no Pix)',
            beneficios: [
              '<b>5 peças para o dia a dia:</b> caçarola, panela, frigideira, fervedor e colher — o conjunto que resolve a cozinha sem comprar peça por peça.',
              '<b>Antiaderente Starflon Max:</b> nas avaliações recentes, quem comprou destaca que \u201cnão gruda nada\u201d e que a limpeza é fácil.',
              '<b>Tamanhos Ø16, Ø18 e Ø20 cm:</b> ideal para quem mora sozinho, para casal ou família pequena — sem ocupar a bancada inteira.',
              '<b>Entrega grátis nesta oferta:</b> na loja oficial Super Depo — confira o prazo para o seu CEP na página da oferta.'
            ],
            vale: [
              '<b>Confira os tamanhos:</b> são peças compactas (Ø16, Ø18 e Ø20 cm), pensadas para quem mora sozinho, casal ou família pequena — para panelão de família grande, este não é o conjunto.',
              'O menor preço é <b>no Pix (R$ 179,99)</b> — 48% OFF sobre R$ 349,90, economia de R$ 169,91 —; em outros meios, sai por R$ 189,99, parcelamento com juros: até 18x com cartão Mercado Pago ou até 12x nos demais cartões — valor da parcela e total na página da oferta.',
              'Preço conferido em <b>17/12/2026</b>; preço e estoque podem mudar na página do produto.'
            ],
            ficha: [['Peças', '5 (caçarola, panela, frigideira, fervedor e colher)'], ['Antiaderente', 'Starflon Max'], ['Tamanhos', 'Ø16, Ø18 e Ø20 cm'], ['Cor', 'Vermelho'], ['Avaliação', '4,8 (456 avaliações) · +1.000 vendidos'], ['Loja', 'Oficial Super Depo'], ['Entrega', 'Grátis nesta oferta · confira o prazo para o seu CEP'], ['Preço', 'De R$ 349,90 por R$ 179,99 no Pix (48% OFF) — economia de R$ 169,91; R$ 189,99 em outros meios, parcelamento com juros: até 18x com cartão Mercado Pago ou até 12x nos demais cartões — valor da parcela e total na página da oferta'], ['Preço conferido', '17/12/2026']],
            faq: [
              ['O que vem no jogo?', 'São 5 peças da linha Turim Tramontina, vermelhas e antiaderentes Starflon Max: caçarola, panela, frigideira, fervedor e colher.'],
              ['Para quem os tamanhos servem?', 'Os tamanhos são Ø16, Ø18 e Ø20 cm — ideal para quem mora sozinho, para casal ou família pequena.'],
              ['Quando chega?', 'Nesta oferta, a entrega exibida é grátis nesta oferta — confira o prazo para o seu CEP na página da oferta ao finalizar.'],
              ['Qual é o preço?', 'De R$ 349,90 por R$ 179,99 no Pix (48% OFF) — economia de R$ 169,91 —, ou R$ 189,99 em outros meios, parcelamento com juros: até 18x com cartão Mercado Pago ou até 12x nos demais cartões — valor da parcela e total na página da oferta, na loja oficial Super Depo. Preço conferido em 17/12/2026.']
            ] },
          { chave: 'serum facial medicube deep vita c capsule', id: 'serum-medicube-deep-vita-c', legendaPrincipal: 'Frasco conta-gotas de 30 ml — vitamina C em cápsulas com niacinamida 5%', resumo: 'Sérum facial de vitamina C em cápsulas, com Vitamin Water 77% e niacinamida 5% no rótulo, em frasco conta-gotas de 30 ml. De R$ 159,90 por R$ 100,33 no Pix (37% OFF), ou R$ 110,33 em outros meios, com chegada antes do Natal — confira o prazo para o seu CEP. Nota 4,9 em 162 avaliações e +1.000 vendidos. Preço conferido em 16/12/2026.', custo: 'cerca de R$ 3,34 por ml (frasco de 30 ml, no Pix)',
            beneficios: [
              '<b>Vitamina C em cápsulas:</b> as cápsulas amarelas do frasco são a assinatura da linha Deep Vita C — o ativo vai na rotina em poucas gotas do conta-gotas.',
              '<b>Vitamin Water 77% e niacinamida 5%:</b> a fórmula declarada no rótulo, para quem quer luminosidade e cuidado com manchas na mesma etapa.',
              '<b>Chega antes do Natal:</b> confira o prazo para o seu CEP — dá tempo de entrar na rotina das festas ou de virar presente.',
              '<b>Quem comprou aprovou:</b> nota <b>4,9</b> em 162 avaliações e +1.000 vendidos.'
            ],
            vale: [
              '<b>Resultado é constância:</b> sérum de vitamina C pede uso contínuo na rotina — não é efeito de 1 aplicação.',
              'O frasco é de <b>30 ml</b>, tamanho facial; poucas gotas por uso fazem ele render, mas confira o conteúdo antes de fechar.',
              'Sai por <b>R$ 100,33 no Pix</b> — 37% OFF sobre R$ 159,90, economia de R$ 59,57 —, ou R$ 110,33 em outros meios, chegando antes do Natal — confira o prazo para o seu CEP. Preço conferido em <b>16/12/2026</b>; preço e estoque podem mudar na página do produto.'
            ],
            ficha: [['Conteúdo', '30 ml'], ['Tipo', 'Sérum facial em cápsulas, conta-gotas'], ['Ativos no rótulo', 'Vitamin Water 77% · Niacinamida 5%'], ['Avaliação', '4,9 (162 avaliações) · +1.000 vendidos'], ['Entrega', 'Chega antes do Natal · confira o prazo para o seu CEP'], ['Preço', 'De R$ 159,90 por R$ 100,33 no Pix (37% OFF) — economia de R$ 59,57; R$ 110,33 em outros meios'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['O que é este sérum?', 'É o Sérum Facial Medicube Deep Vita C Capsule de 30 ml: vitamina C em cápsulas, com Vitamin Water 77% e niacinamida 5% declarados no rótulo, em frasco conta-gotas.'],
              ['Chega antes do Natal?', 'Sim: nesta oferta, a entrega é antes do Natal — confira o prazo para o seu CEP na página do produto ao finalizar.'],
              ['Qual é o preço?', 'De R$ 159,90 por R$ 100,33 no Pix (37% OFF) — economia de R$ 59,57 —, ou R$ 110,33 em outros meios. Preço conferido em 16/12/2026.']
            ] },
          { chave: 'kit cronograma capilar completo daycare', id: 'kit-cronograma-biofios-daycare', legendaPrincipal: '3 máscaras de 250g: hidratação, nutrição e reconstrução para cabelo pós-química', resumo: 'Cronograma capilar completo para cabelo pós-química e frágil: 3 máscaras de 250g — hidratação, nutrição e reconstrução — da Biofios Profissional, na loja oficial. De R$ 119,90 por R$ 87,11 no Pix (27% OFF), ou R$ 97,11 em outros meios, com chegada antes do Natal — confira o prazo para o seu CEP. Nota 4,9 em 411 opiniões e +1.000 vendidos. Preço conferido em 16/12/2026.', custo: 'cerca de R$ 0,12 por g (750g no total, no Pix)',
            beneficios: [
              '<b>As 3 etapas do cronograma:</b> hidratação, nutrição e reconstrução em 3 máscaras de 250g — sem montar a rotina pote por pote.',
              '<b>Feito para cabelo pós-química e frágil:</b> tratamento profissional da linha Daycare para recuperar o fio semana a semana.',
              '<b>Loja oficial Biofios:</b> compra direta na loja da marca, com chegada antes do Natal — confira o prazo para o seu CEP.',
              '<b>Quem comprou aprovou:</b> nota <b>4,9</b> em 411 opiniões e +1.000 vendidos.'
            ],
            vale: [
              '<b>Cronograma é constância:</b> o resultado vem alternando as 3 máscaras semana a semana — não é milagre em 1 uso.',
              'O kit traz <b>só as 3 máscaras</b> (250g cada); shampoo e condicionador entram por sua conta na rotina.',
              'Sai por <b>R$ 87,11 no Pix</b> — 27% OFF sobre R$ 119,90, economia de R$ 32,79 —, ou R$ 97,11 em outros meios, chegando antes do Natal — confira o prazo para o seu CEP. Preço conferido em <b>16/12/2026</b>; preço e estoque podem mudar na página do produto.'
            ],
            ficha: [['Conteúdo', '3 máscaras de 250g (750g no total)'], ['Etapas', 'Hidratação, nutrição e reconstrução'], ['Indicação', 'Cabelo pós-química e frágil'], ['Loja', 'Loja oficial Biofios'], ['Avaliação', '4,9 (411 opiniões) · +1.000 vendidos'], ['Entrega', 'Chega antes do Natal · confira o prazo para o seu CEP'], ['Preço', 'De R$ 119,90 por R$ 87,11 no Pix (27% OFF) — economia de R$ 32,79; R$ 97,11 em outros meios'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['O que vem no kit?', 'São 3 máscaras de 250g da linha Daycare Biofios Profissional: hidratação, nutrição e reconstrução — as 3 etapas do cronograma capilar.'],
              ['Para qual cabelo é indicado?', 'Para cabelo pós-química e frágil, alternando as máscaras semana a semana na rotina do cronograma.'],
              ['Qual é o preço?', 'De R$ 119,90 por R$ 87,11 no Pix (27% OFF) — economia de R$ 32,79 —, ou R$ 97,11 em outros meios, na loja oficial Biofios, com chegada antes do Natal — confira o prazo para o seu CEP. Preço conferido em 16/12/2026.'],
              ['Tem cupom?', 'Sim: cupom de 5% OFF, liberado ao seguir a loja, compra mínima de R$ 59, desconto máximo de R$ 15, válido até 23/12/2026. Com o cupom, o kit sai por R$ 82,25.']
            ] },
          { chave: 'mixer 3 em 1 600w power inox elgin lunar', id: 'mixer-elgin-lunar-3-em-1', semLojaOficial: true, legendaPrincipal: 'Mixer, batedor e processador num aparelho só — 600W Power Inox', resumo: 'Mixer Elgin Lunar 3 em 1 de 600W Power Inox: mixer, batedor e processador no mesmo aparelho, de R$ 189,00 por R$ 114,00 no Pix (39% OFF), ou R$ 119,99 em outros meios, em 12x de R$ 11,64 com juros (total R$ 139,68). Escolha a variante: 127V ou 220V (não é bivolt) — estoque: 127V 381 unidades, 220V 511 unidades. Nota 4,9 em 6,1 mil avaliações e 10 mil+ vendidos. Preço conferido em 17/12/2026.', custo: '',
            beneficios: [
              '<b>3 funções em 1:</b> mixer para sopas e vitaminas, batedor para claras e chantilly e processador para picar e triturar — três aparelhos ocupando o espaço de um.',
              '<b>600W Power Inox:</b> potência de sobra para o dia a dia, com haste em inox que vai direto na panela.',
              '<b>Bem avaliado:</b> nota <b>4,9</b> em 6,1 mil avaliações e 10 mil+ vendidos, com garantia do fabricante de 12 meses.'
            ],
            vale: [
              '<b>Escolha a voltagem (127 V ou 220 V)</b> na página da oferta antes de finalizar — confira a da sua casa.',
              'O menor preço é <b>no Pix (R$ 114,00)</b> — economia de R$ 75,00 sobre o preço original de R$ 189,00 —; em outros meios, sai por R$ 119,99.',
              'A página do produto exibe <b>frete grátis com cupom</b>; confira as condições na página ao finalizar, sem promessa além do que estiver lá.',
              'Preço conferido em <b>17/12/2026</b>; preço e estoque podem mudar na página do produto.'
            ],
            ficha: [['Funções', '3 em 1: mixer, batedor e processador'], ['Potência', '600W Power Inox'], ['Voltagem', '127 V ou 220 V (escolha na página da oferta)'], ['Garantia', '12 meses do fabricante'], ['Avaliação', '4,9 (6,1 mil avaliações) · 10 mil+ vendidos'], ['Preço', 'De R$ 189,00 por R$ 114,00 no Pix (39% OFF) — economia de R$ 75,00; R$ 119,99 em outros meios'], ['Preço conferido', '17/12/2026']],
            faq: [
              ['O que ele faz?', 'São 3 funções num aparelho só: mixer, batedor e processador, com 600W Power Inox.'],
              ['Qual é a voltagem?', 'Tem versão 127 V e 220 V — escolha a da sua casa na página da oferta antes de finalizar.'],
              ['Qual é o preço?', 'De R$ 189,00 por R$ 114,00 no Pix (39% OFF) — economia de R$ 75,00. Em outros meios de pagamento, sai por R$ 119,99. Frete grátis com cupom Shopee: compras acima de R$ 10, em fretes de até R$ 20 (acima de R$ 80, até R$ 30), válido até 31/12/2026. Sem o cupom, o frete é cobrado. Confira o valor para o seu CEP na página do produto. Preço conferido em 17/12/2026.']
            ] },
          { chave: 'protetor solar facial fps 60 sem cor anthelios', id: 'anthelios-fps60-sem-cor', legendaPrincipal: 'Frasco de 45 ml sem cor — textura sérum ultraleve que some na pele, sem deixar branco', resumo: 'Protetor solar facial FPS 60 sem cor, em textura sérum ultraleve que espalha e some na pele sem deixar branco — de R$ 123,90 por R$ 87,80, ou R$ 85,17 no Pix (31% OFF), com frete grátis e nota 4,9 em 2.887 avaliações. Preço conferido em 16/12/2026.', custo: 'cerca de R$ 1,89 por ml (frasco de 45 ml, no Pix)',
            beneficios: [
              '<b>Sem cor, não deixa branco:</b> textura sérum ultraleve que espalha fácil e some na pele — sem resíduo branco, inclusive sob a maquiagem.',
              '<b>FPS 60 UVA/UVB com controle de brilho por até 16h:</b> proteção alta para o dia a dia, sem o acabamento pesado dos protetores comuns.',
              '<b>Ácido hialurônico, niacinamida e vitamina E:</b> cuidado com a pele junto da proteção, para todos os tipos de pele — inclusive oleosas e sensíveis.',
              '<b>Quem comprou aprovou:</b> nota 4,9 em 2.887 avaliações, com frete grátis nesta oferta.'
            ],
            vale: [
              '<b>Veredito honesto:</b> a textura leve espalha e some na pele; quem tem pele muito oleosa pode sentir um glow ao longo do dia — reaplique e, se quiser, sele com um pó leve.',
              'O frasco é de <b>45 ml</b>, tamanho facial — para o corpo, o ideal é um protetor corporal. E protetor solar pede <b>reaplicação</b> ao longo do dia para manter a proteção.',
              'Sai por <b>R$ 85,17 no Pix</b> — 31% OFF sobre R$ 123,90, economia de R$ 38,73 —, ou R$ 87,80 em outros métodos, com frete grátis. Preço conferido em <b>16/12/2026</b>; preço e estoque podem mudar na página do produto.'
            ],
            ficha: [['Conteúdo', '45 ml'], ['Cor', 'Sem cor'], ['Textura', 'Sérum ultraleve'], ['Proteção', 'FPS 60 · UVA e UVB'], ['Controle de brilho', 'Até 16h'], ['Ativos', 'Ácido hialurônico, niacinamida e vitamina E'], ['Indicação', 'Todos os tipos de pele, inclusive oleosas e sensíveis; pode usar sob maquiagem'], ['Avaliação', '4,9 (2.887 avaliações)'], ['Entrega', 'Frete grátis'], ['Preço', 'De R$ 123,90 por R$ 87,80; R$ 85,17 no Pix (31% OFF) — economia de R$ 38,73'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['Deixa a pele branca?', 'Não: é sem cor, em textura sérum ultraleve que espalha e some na pele, sem resíduo branco.'],
              ['Serve para pele oleosa ou sensível?', 'Sim: é indicado para todos os tipos de pele, inclusive oleosas e sensíveis, com controle de brilho por até 16h. Pele muito oleosa pode sentir um glow ao longo do dia.'],
              ['Posso usar sob a maquiagem?', 'Pode: a textura leve foi feita para o dia a dia e pode ser usada sob a maquiagem.'],
              ['Qual é o preço?', 'De R$ 123,90 por R$ 87,80, ou R$ 85,17 no Pix (31% OFF) — economia de R$ 38,73 —, com frete grátis. Preço conferido em 16/12/2026.']
            ] },
          { chave: 'mascara wella invigo nutri enrich 500ml', id: 'mascara-wella-invigo-nutri-enrich', semLojaOficial: true, legendaPrincipal: 'Pote de 500 ml — nutrição profunda com goji berry, sem pesar', resumo: 'Nutrição profunda sem pesar para cabelo seco e com química: pote profissional de 500 ml com goji berry, ácido oleico e pantenol — de R$ 251,00 por R$ 178,48 (28% OFF), em 5x de R$ 35,70 sem juros (total R$ 178,50), com frete grátis e entrega exibida entre 26 e 27 de dez. Preço conferido em 16/12/2026.', custo: 'cerca de R$ 0,36 por ml (pote de 500 ml)',
            beneficios: [
              '<b>Nutrição profunda sem pesar:</b> textura leve que trata o fio seco sem deixar o cabelo pesado — inclusive fio fino.',
              '<b>Goji berry, ácido oleico e pantenol:</b> o trio da linha Nutri-Enrich para devolver maciez, brilho e maleabilidade ao cabelo seco e com química.',
              '<b>Pote de 500 ml:</b> tamanho profissional, que rende meses de tratamento em casa.',
              '<b>Quem comprou aprovou:</b> nota 4,9 em 1.851 avaliações.'
            ],
            vale: [
              '<b>Resultado de nutrição, não milagre em 1 uso:</b> o efeito aparece com o uso contínuo, semana a semana — principalmente em cabelo com química.',
              '<b>Use pouco por vez:</b> uma colherada no comprimento e nas pontas basta; exagerar na dose é o que pesa o fio.',
              'Sai por <b>R$ 178,48</b> — 28% OFF sobre R$ 251,00, economia de R$ 72,52 —, em 5x de R$ 35,70 sem juros (total R$ 178,50), com frete grátis. A entrega exibida é entre <b>26 e 27 de dez</b>, depois do Natal: confira o prazo para o seu CEP na página do produto. Preço conferido em <b>16/12/2026</b>; preço e estoque podem mudar na página do produto.'
            ],
            ficha: [['Conteúdo', '500 ml'], ['Linha', 'Invigo Nutri-Enrich'], ['Ativos', 'Goji berry, ácido oleico e pantenol'], ['Indicação', 'Cabelos secos e com química'], ['Avaliação', '4,9 (1.851 avaliações)'], ['Entrega', 'Frete grátis · entrega exibida entre 26 e 27 de dez'], ['Preço', 'De R$ 251,00 por R$ 178,48 (28% OFF) — economia de R$ 72,52'], ['Parcelamento', '5x de R$ 35,70 sem juros (total R$ 178,50)'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['Para quem é esta máscara?', 'Para cabelo seco e com química que precisa de nutrição profunda — a textura leve não pesa nem em fio fino.'],
              ['O resultado aparece no primeiro uso?', 'É resultado de nutrição, não milagre em 1 uso: maciez e brilho melhoram com o uso contínuo, semana a semana.'],
              ['Como uso?', 'Uma colherada no comprimento e nas pontas, sem exagerar na dose — é o excesso que pesa o fio. Confira o modo de uso completo na página do produto.'],
              ['Qual é o preço?', 'De R$ 251,00 por R$ 178,48 (28% OFF), em 5x de R$ 35,70 sem juros (total R$ 178,50), com frete grátis. Preço conferido em 16/12/2026.'],
              ['Chega antes do Natal?', 'Não nesta oferta: a entrega exibida é entre 26 e 27 de dez, depois do Natal. Confira o prazo exato para o seu CEP na página do produto antes de finalizar.']
            ] },
          { chave: 'serum rejuvenescedor reviline retinol', id: 'serum-reviline-retinol-mantecorp', legendaPrincipal: 'Frasco de 30 ml com retinol nanoencapsulado, peptídeos e triplo ácido hialurônico', resumo: 'Depois dos 40, linhas e rugas deixam de ser detalhe — e é para essa pele que o Reviline Retinol foi feito: sérum rejuvenescedor de 30 ml da Mantecorp, de R$ 259,90 por R$ 175,42 (32% OFF), em 12x de R$ 17,34 com juros (total R$ 208,08), na loja oficial. Preço conferido em 16/12/2026.', custo: 'R$ 5,85 por ml (frasco de 30 ml)',
            beneficios: [
              '<b>Retinol e retinoato nanoencapsulados:</b> os ativos clássicos contra linhas e rugas, em cápsulas que liberam aos poucos na pele.',
              '<b>Peptídeos e triplo ácido hialurônico:</b> firmeza, elasticidade e hidratação que preenche — o trio que sustenta o efeito rejuvenescedor.',
              '<b>Quem comprou aprovou:</b> nota 4,9 em 2.309 avaliações, na loja oficial da marca.'
            ],
            vale: [
              '<b>Comece devagar:</b> retinol pede adaptação — use 2 a 3 vezes por semana, à noite, e aumente a frequência conforme a pele tolerar.',
              '<b>Protetor solar de dia, sempre:</b> durante o tratamento a pele fica mais sensível ao sol; o resultado é gradual, semana a semana, não de um dia para o outro.',
              'Sai por <b>R$ 175,42</b> — 32% OFF sobre R$ 259,90, economia de R$ 84,48 —, em 12x de R$ 17,34 com juros (total R$ 208,08). Preço conferido em <b>16/12/2026</b>; preço e estoque podem mudar na loja oficial.'
            ],
            ficha: [['Conteúdo', '30 ml'], ['Tipo', 'Sérum rejuvenescedor facial'], ['Ativos', 'Retinol e retinoato nanoencapsulados, peptídeos e triplo ácido hialurônico'], ['Indicação', 'Linhas, rugas, firmeza e elasticidade'], ['Uso', 'À noite, começando 2–3x por semana'], ['Avaliação', '4,9 (2.309 avaliações)'], ['Loja', 'Oficial'], ['Preço', 'De R$ 259,90 por R$ 175,42 (32% OFF) — economia de R$ 84,48'], ['Parcelamento', '12x de R$ 17,34 com juros (total R$ 208,08)'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['Para quem é o Reviline Retinol?', 'Para quem quer tratar linhas e rugas e melhorar firmeza e elasticidade — especialmente a pele madura, depois dos 40.'],
              ['Como começo a usar?', 'À noite, 2 a 3 vezes por semana no início, aumentando a frequência conforme a pele tolerar. De dia, protetor solar sempre.'],
              ['O resultado é rápido?', 'É gradual: retinol trabalha semana a semana na renovação da pele. Constância vale mais que pressa — e pele sensibilizada pede pausa.'],
              ['Qual é o preço?', 'De R$ 259,90 por R$ 175,42 (32% OFF), em 12x de R$ 17,34 com juros (total R$ 208,08), na loja oficial. Preço conferido em 16/12/2026.']
            ] },
          { chave: 'kit 2 oleos elseve', id: 'kit-oleos-elseve-100ml', semLojaOficial: true, legendaPrincipal: 'Os 2 frascos de 100 ml do kit — um seu, um de presente', resumo: 'Nutrição profunda e anti-frizz sem pesar, com 2 gotinhas no comprimento e nas pontas. Kit com 2 unidades de 100 ml, de R$ 115,12 por R$ 69,90 (39% OFF), em 12x de R$ 6,78 com juros (total R$ 81,36). Preço conferido em 17/12/2026.', custo: 'R$ 34,95 por unidade (kit com 2 unidades de 100 ml)',
            beneficios: [
              '<b>Nutrição profunda e anti-frizz sem pesar:</b> o acabamento que controla o frizz e devolve o brilho sem deixar o cabelo pesado.',
              '<b>Só 2 gotinhas:</b> no comprimento e nas pontas, é o suficiente para finalizar — o frasco rende muito.',
              '<b>Kit com 2 unidades:</b> um frasco seu e outro de presente, ou um em casa e outro na bolsa.',
              '<b>Fragrância nova, mais leve:</b> o mesmo efeito anti-frizz, com perfume mais suave no cabelo.',
              '<b>Quem comprou aprovou:</b> nota 5,0 em 26,9 mil avaliações.'
            ],
            vale: [
              '<b>Use pouco:</b> 2 gotinhas no comprimento e nas pontas bastam — exagerar na dose é o que pesa o fio.',
              'A página do produto exibe <b>frete grátis com cupom</b>; confira as condições na página ao finalizar, sem promessa além do que estiver lá.',
              'Sai por <b>R$ 69,90</b> — 39% OFF sobre R$ 115,12, economia de R$ 45,22 —, em 12x de R$ 6,78 com juros (total R$ 81,36). Preço conferido em <b>17/12/2026</b>; preço e estoque podem mudar na página do produto.'
            ],
            ficha: [['Conteúdo', '2 unidades de 100 ml'], ['Uso', '2 gotinhas no comprimento e nas pontas'], ['Efeito', 'Nutrição profunda e anti-frizz, sem pesar'], ['Fragrância', 'Nova, mais leve'], ['Avaliação', '5,0 (26,9 mil avaliações)'], ['Entrega', 'Frete grátis com cupom (condições na página do produto)'], ['Preço', 'De R$ 115,12 por R$ 69,90 (39% OFF) — economia de R$ 45,22'], ['Parcelamento', '12x de R$ 6,78 com juros (total R$ 81,36)'], ['Preço conferido', '17/12/2026']],
            faq: [
              ['Quantas unidades vêm no kit?', 'São 2 frascos de 100 ml cada — um seu e outro de presente, ou um em casa e outro na bolsa.'],
              ['Como usa?', '2 gotinhas no comprimento e nas pontas, para nutrir, controlar o frizz e dar brilho sem pesar.'],
              ['A fragrância mudou?', 'Sim: a fragrância nova é mais leve, mantendo o mesmo efeito anti-frizz.'],
              ['Qual é o preço?', 'De R$ 115,12 por R$ 69,90 (39% OFF), em 12x de R$ 6,78 com juros (total R$ 81,36), preço conferido em 17/12/2026. A página do produto exibe frete grátis com cupom — confira as condições ao finalizar.']
            ] },
          { chave: 'kit utensilios de cozinha de silicone lumai miami', id: 'kit-utensilios-lumai-miami', legendaPrincipal: 'As 10 peças pretas do kit ao lado da caixa: espátulas, colheres, concha, pegadores, pincel e batedor de ovos', resumo: '10 peças de silicone maciço livre de BPA que resistem até 260°C e não riscam a panela antiaderente — de R$ 149,90 por R$ 98,00 no Pix (34% OFF), ou R$ 108,00 em outros métodos, na loja oficial da marca. Preço conferido em 16/12/2026.', custo: 'R$ 10,80 por peça (kit com 10 peças)',
            beneficios: [
              '<b>10 peças de silicone maciço livre de BPA:</b> o conjunto completo para cozinhar sem improvisar utensílio, na cor preta.',
              '<b>Resiste até 260°C e não risca:</b> pode ir direto na panela quente e protege o antiaderente das suas panelas.',
              '<b>Batedor de ovos de inox:</b> a peça que mais sofre no uso vem em inox, para durar mais.',
              '<b>Bem avaliado, com garantia longa:</b> nota 4,9 em 5.788 avaliações, garantia de 5 anos e loja oficial da marca.'
            ],
            vale: [
              '<b>A colher é mole demais?</b> A flexibilidade é proposital: é ela que protege a panela antiaderente de riscos. Para mexer e servir, funciona; para raspar fundo grudado, use a espátula do kit.',
              'Sai por <b>R$ 98,00 no Pix</b> — 34% OFF sobre R$ 149,90, economia de R$ 51,90 —, ou R$ 108,00 em outros métodos. Preço conferido em <b>16/12/2026</b>; preço, estoque e prazo podem mudar na loja oficial.'
            ],
            ficha: [['Peças', '10'], ['Material', 'Silicone maciço livre de BPA (batedor de ovos em inox)'], ['Cor', 'Preto'], ['Temperatura', 'Resiste até 260°C'], ['Antiaderente', 'Não risca'], ['Loja', 'Oficial da marca'], ['Garantia', '5 anos'], ['Avaliação', '4,9 (5.788 avaliações)'], ['Preço', 'De R$ 149,90 por R$ 98,00 no Pix (34% OFF) — economia de R$ 51,90; R$ 108,00 em outros métodos'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['A colher é mole demais?', 'A flexibilidade é proposital para não riscar a panela antiaderente. Para mexer e servir ela dá conta; para raspar o fundo, use a espátula do kit.'],
              ['Resiste ao calor da panela?', 'Sim: o silicone resiste até 260°C, então pode mexer direto na panela quente sem derreter.'],
              ['Tem garantia?', 'Sim: garantia de 5 anos, vendido na loja oficial da marca. Confira as condições completas na página oficial.'],
              ['Qual é o preço?', 'De R$ 149,90 por R$ 98,00 no Pix (34% OFF) — economia de R$ 51,90 —, ou R$ 108,00 em outros métodos. Preço conferido em 16/12/2026.']
            ] },
          { chave: 'kit presente kiss me rosa marcante eudora', id: 'kit-kiss-me-rosa-marcante-eudora', semLojaOficial: true, legendaPrincipal: 'Kit completo com a caixa de presente dourada — desodorante colônia 50 ml e loção perfumada corporal 100 ml combinando', resumo: 'Kit presente Eudora Kiss Me Rosa Marcante com desodorante colônia 50 ml e loção perfumada corporal 100 ml na caixa de Natal — por R$ 104,99, em 12x de R$ 10,38 com juros (total R$ 124,56). Preço conferido em 16/12/2026.', custo: 'cerca de R$ 0,70 por ml (150 ml no total: colônia 50 ml + loção 100 ml)',
            beneficios: [
              '<b>Kit pronto para presentear:</b> desodorante colônia 50 ml + loção perfumada corporal 100 ml na caixa de Natal dourada — você só entrega, sem montar presente peça por peça.',
              '<b>Cheirinho doce de rosas:</b> a fragrância Rosa Marcante acompanha as fotos e os encontros de fim de ano sem pesar.',
              '<b>Pele cheirosa e hidratada:</b> a loção perfumada corporal 100 ml completa o ritual e ajuda o perfume a render mais na pele.',
              '<b>Bem avaliado:</b> nota 4,9 em 442 avaliações — por R$ 104,99, em 12x de R$ 10,38 com juros (total R$ 124,56), com a caixa de presente dourada pronta para entregar.'
            ],
            vale: [
              '<b>Dica honesta:</b> é colônia splash, de fixação leve — reaplique depois do banho e ao longo do dia para manter o cheirinho de rosas.',
              'Sai por <b>R$ 104,99</b>, em 12x de R$ 10,38 com juros (total R$ 124,56). Preço conferido em <b>16/12/2026</b>; preço, estoque e prazo podem mudar na página do produto.'
            ],
            ficha: [['Itens', '2 (desodorante colônia 50 ml + loção perfumada corporal 100 ml)'], ['Desodorante colônia', '50 ml'], ['Loção perfumada corporal', '100 ml'], ['Fragrância', 'Kiss Me Rosa Marcante'], ['Caixa', 'De presente, edição de Natal'], ['Avaliação', '4,9 (442 avaliações)'], ['Preço', 'R$ 104,99, em 12x de R$ 10,38 com juros (total R$ 124,56)'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['O que vem no kit?', 'Desodorante colônia 50 ml + loção perfumada corporal 100 ml Kiss Me Rosa Marcante, na caixa de presente de Natal.'],
              ['A fixação é forte?', 'É colônia splash, de fixação leve: reaplique depois do banho e ao longo do dia para manter a fragrância.'],
              ['Qual é o prazo de entrega?', 'Confira o prazo exato para o seu CEP na página do produto antes de finalizar.'],
              ['Qual é o preço?', 'Por R$ 104,99, em 12x de R$ 10,38 com juros (total R$ 124,56). Preço conferido em 16/12/2026.']
            ] },
          { chave: 'kit cobre leito casal', id: 'kit-cobre-leito-casal', legendaPrincipal: 'Kit completo na cama: cobre-leito matelado dupla face + 2 porta-travesseiros com aba', resumo: 'Cobre-leito casal matelado dupla face de 2,20 x 2,40 m + 2 porta-travesseiros, em micropercal 400 fios — de R$ 176,77 por R$ 129,90 no Pix (26% OFF), ou R$ 139,90 em outros métodos, em 12x de R$ 15,19 com juros (total R$ 182,28), com entrega antes do Natal — confira o prazo para o seu CEP. Preço conferido em 16/12/2026.', custo: 'R$ 46,63 por peça (kit com 3 peças)',
            beneficios: [
              '<b>Kit com 3 peças:</b> 1 cobre-leito matelado dupla face de 2,20 m x 2,40 m + 2 porta-travesseiros com aba de 50 x 70 cm — a cama de casal montada e combinando, sem comprar peça por peça.',
              '<b>Dupla face:</b> os dois lados podem ser usados — são 2 visuais numa peça só, para variar o quarto sem trocar o enxoval.',
              '<b>Micropercal 400 fios:</b> toque macio, não precisa passar, não encolhe, não desbota e não solta tinta — com costuras reforçadas, fácil de lavar e seca rápido.',
              '<b>Bem avaliado e em 7 cores:</b> nota 4,9 em 295 avaliações, nas cores Avela, Branco, Cinza, Marinho, Palha, Rosa e Verde — com entrega antes do Natal — confira o prazo para o seu CEP, devolução grátis em 30 dias e Compra Garantida.'
            ],
            vale: [
              '<b>Dica honesta:</b> é micropercal 100% poliéster (não é algodão) — e confira a medida da sua cama: a colcha tem 2,20 m x 2,40 m.',
              '<b>Cuidados:</b> lavar em temperatura máxima de 40 °C, não alvejar, não secar em máquina, secar em varal e passar em temperatura máxima de 110 °C.',
              'Sai por <b>R$ 129,90 no Pix</b> — 26% OFF sobre R$ 176,77, economia de R$ 46,87 —, ou R$ 139,90 em outros métodos, em 12x de R$ 15,19 com juros (total R$ 182,28). Preço conferido em 16/12/2026. Preço, estoque e prazo podem mudar na loja oficial.'
            ],
            ficha: [['Peças', '3 (1 cobre-leito + 2 porta-travesseiros)'], ['Cobre-leito', 'Matelado dupla face, 2,20 m x 2,40 m'], ['Porta-travesseiros', '2 peças com aba, 50 x 70 cm'], ['Tecido', 'Micropercal 400 fios'], ['Composição', '100% poliéster'], ['Cores', 'Avela, Branco, Cinza, Marinho, Palha, Rosa e Verde'], ['Cuidados', 'Lavar até 40 °C; não alvejar; secar em varal; passar até 110 °C'], ['Entrega', 'Antes do Natal'], ['Devolução', 'Grátis em 30 dias'], ['Avaliação', '4,9 (295 avaliações)'], ['Preço', 'De R$ 176,77 por R$ 129,90 no Pix (26% OFF) — economia de R$ 46,87; R$ 139,90 em outros métodos'], ['Parcelamento', '12x de R$ 15,19 com juros (total R$ 182,28)'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['O que vem no kit?', '3 peças: 1 cobre-leito matelado dupla face de 2,20 m x 2,40 m e 2 porta-travesseiros com aba de 50 x 70 cm.'],
              ['É algodão?', 'Não: é micropercal 400 fios com composição 100% poliéster — toque macio, não precisa passar, não encolhe, não desbota e não solta tinta.'],
              ['Quais são as cores?', 'São 7 cores: Avela, Branco, Cinza, Marinho, Palha, Rosa e Verde. Escolha a sua na página oficial.'],
              ['Como cuidar do kit?', 'Lavar em temperatura máxima de 40 °C, não alvejar, não secar em máquina, secar em varal e passar em temperatura máxima de 110 °C.'],
              ['Qual é o preço e chega antes do Natal?', 'De R$ 176,77 por R$ 129,90 no Pix (26% OFF) — economia de R$ 46,87 —, ou R$ 139,90 em outros métodos, em 12x de R$ 15,19 com juros (total R$ 182,28). Preço conferido em 16/12/2026. Nesta oferta, a entrega é antes do Natal — confira o prazo para o seu CEP, com devolução grátis em 30 dias e Compra Garantida.'],
              ['Tem cupom neste produto?', 'Tem: cupom de 5% OFF liberado ao seguir a loja, em compras acima de R$ 99, com desconto máximo de R$ 5, válido até 30/12/2026 — com o cupom, sai por R$ 124,90. Toque em Ver preço de hoje para liberar o passo a passo aqui; na página da oferta, siga a loja antes de aplicar o cupom no carrinho.']
            ] },
          { chave: 'kit prato raso tramontina churrasco', id: 'kit-prato-raso-tramontina-churrasco', legendaPrincipal: 'Os 6 pratos do kit, nas 3 estampas de churrasco: STEAK, BBQ e CHURRASCO', resumo: '6 pratos rasos de porcelana de 28 cm com 3 estampas de churrasco (STEAK, BBQ e CHURRASCO) — serviço para 6 pessoas, de R$ 164,43 por R$ 151,58 (7% OFF), em 12x de R$ 14,87 com juros (total R$ 178,44).', custo: 'R$ 25,26 por prato (kit com 6 pratos)',
            beneficios: [
              '<b>Serviço para 6 pessoas:</b> 6 pratos rasos de porcelana de 28 cm, com 3 estampas de churrasco — STEAK, BBQ e CHURRASCO — para a mesa do churrasco ficar completa e com cara de restaurante.',
              '<b>Porcelana higiênica:</b> porosidade próxima de zero, que não absorve resíduos — e vai ao micro-ondas e à lava-louças no dia a dia.',
              '<b>Bem avaliado:</b> nota 4,9 em 226 opiniões, com garantia de fábrica de 90 dias — de R$ 164,43 por R$ 151,58 (7% OFF).'
            ],
            vale: [
              '<b>Cuidados:</b> não levar ao forno nem à chama direta; lavar com esponja macia e sabão neutro para preservar a estampa.',
              '<b>Cor:</b> ao vivo, a cor dos pratos pode parecer um pouco mais clara do que na foto.',
              'Preço conferido em <b>16/12/2026</b>; preço, estoque e prazo podem mudar na loja oficial.'
            ],
            ficha: [['Peças', '6 pratos rasos'], ['Tamanho', '28 cm'], ['Material', 'Porcelana (porosidade próxima de zero)'], ['Estampas', 'STEAK, BBQ e CHURRASCO'], ['Micro-ondas e lava-louças', 'Pode ir'], ['Forno e chama direta', 'Não levar'], ['Garantia', '90 dias de fábrica'], ['Avaliação', '4,9 (226 opiniões)'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['O que vem no kit?', '6 pratos rasos de porcelana de 28 cm, com 3 estampas de churrasco: STEAK, BBQ e CHURRASCO — serviço para 6 pessoas.'],
              ['Pode ir ao micro-ondas e à lava-louças?', 'Sim, pode ir aos dois. Só não leve ao forno nem à chama direta, e lave com esponja macia e sabão neutro.'],
              ['Tem garantia?', 'Sim: garantia de fábrica de 90 dias. Confira as condições completas na página oficial.'],
              ['Qual é o preço?', 'De R$ 164,43 por R$ 151,58 (7% OFF), em 12x de R$ 14,87 com juros (total R$ 178,44) — sai por R$ 25,26 por prato. Preço conferido em 16/12/2026.']
            ] },
          { chave: 'colonia floratta flores secretas', id: 'colonia-floratta-flores-secretas', legendaPrincipal: 'Floral frutal de 75 ml — frasco e caixa presenteáveis, prontos para o Natal', resumo: 'Colônia floral frutal de 75 ml do O Boticário, com nota 4,9 em 372 opiniões — de R$ 159,97 por R$ 109,97 no Pix (31% OFF), ou R$ 119,97 em outros meios, com chegada antes do Natal — confira o prazo para o seu CEP. Preço conferido em 16/12/2026.', custo: 'cerca de R$ 1,47 por ml (frasco de 75 ml, no Pix)',
            beneficios: [
              '<b>Floral frutal:</b> fragrância feminina indicada para o dia a dia, o lazer e encontros — leve e romântica, sem pesar.',
              '<b>Bem avaliada:</b> nota 4,9 em 372 opiniões nesta oferta.',
              '<b>Presente pronto:</b> frasco de 75 ml com caixa bonita — e chega antes do Natal — confira o prazo para o seu CEP.'
            ],
            vale: [
              '<b>Dica honesta:</b> borrife nos pontos de pulso (pescoço e pulsos) e não esfregue — esfregar quebra as notas e faz o cheiro durar menos.',
              'Sai por <b>R$ 109,97 no Pix</b> — 31% OFF sobre R$ 159,97, economia de R$ 50,00 —, ou R$ 119,97 em outros meios. Preço conferido em <b>16/12/2026</b>; preço, estoque e prazo podem mudar na página do produto.'
            ],
            ficha: [['Conteúdo', '75 ml'], ['Tipo', 'Desodorante Colônia Feminino'], ['Família olfativa', 'Floral Frutal'], ['Indicação', 'Dia a dia, lazer e encontros'], ['Avaliação', '4,9 (372 opiniões)'], ['Entrega', 'Chega antes do Natal · confira o prazo para o seu CEP'], ['Preço', 'De R$ 159,97 por R$ 109,97 no Pix (31% OFF) — economia de R$ 50,00; R$ 119,97 em outros meios'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['Qual é o preço de hoje?', 'De R$ 159,97 por R$ 109,97 no Pix (31% OFF) — economia de R$ 50,00 —, ou R$ 119,97 em outros meios. Preço conferido em 16/12/2026; preço, estoque e prazo podem mudar na página do produto.'],
              ['Como fazer o cheiro durar mais?', 'Borrife nos pontos de pulso — pescoço e pulsos — e não esfregue um pulso no outro: esfregar quebra as notas da fragrância e encurta a duração.'],
              ['Chega antes do Natal?', 'Nesta oferta, sim. Confira o prazo exato para o seu CEP na página do produto antes de finalizar.'],
              ['É bem avaliado?', 'Sim: nota 4,9 em 372 opiniões.']
            ] },
          { chave: 'kit brae stages hydration', id: 'kit-brae-stages-hydration', semLojaOficial: true, legendaPrincipal: 'Rotina completa para cabelo seco e ressecado: shampoo 250ml que limpa e hidrata profundamente, condicionador 250ml que hidrata e repara e máscara 200g de hidratação intensa', resumo: 'Rotina completa de hidratação em 3 itens: shampoo 250ml, condicionador 250ml e máscara 200g — de R$ 99,90 por R$ 89,90 no Pix (10% OFF), ou R$ 99,90 em outros meios, em 3x de R$ 33,30 sem juros (total R$ 99,90). Entrega grátis nesta oferta · confira o prazo para o seu CEP. Preço conferido em 16/12/2026.', custo: 'cerca de R$ 29,97 por item do kit (3 itens, no Pix)',
            beneficios: [
              '<b>Kit completo:</b> shampoo 250ml, condicionador 250ml e máscara 200g da linha Braé Stages Hydration — a rotina de hidratação inteira numa compra só.',
              '<b>Para cabelo seco e ressecado:</b> o shampoo limpa e hidrata profundamente, o condicionador hidrata e repara, e a máscara entrega hidratação intensa.',
              '<b>Bem avaliado:</b> nota 4,9 em 2.155 opiniões nesta oferta.'
            ],
            vale: [
              'Sai por <b>R$ 89,90 no Pix</b> — 10% OFF sobre R$ 99,90, economia de R$ 10,00 —, ou R$ 99,90 em outros meios, em 3x de R$ 33,30 sem juros (total R$ 99,90), o kit completo com os 3 itens. Entrega grátis nesta oferta · confira o prazo para o seu CEP.',
              'Preço conferido em <b>16/12/2026</b>; preço, estoque e prazo podem mudar na página do produto.'
            ],
            ficha: [['Itens', '3 (shampoo 250ml, condicionador 250ml e máscara 200g)'], ['Linha', 'Braé Stages Hydration'], ['Indicação', 'Cabelo seco e ressecado'], ['Avaliação', '4,9 (2.155 opiniões)'], ['Entrega', 'Grátis nesta oferta · confira o prazo para o seu CEP'], ['Preço', 'De R$ 99,90 por R$ 89,90 no Pix (10% OFF) — economia de R$ 10,00; R$ 99,90 em outros meios, em 3x de R$ 33,30 sem juros (total R$ 99,90)'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['O que vem no kit?', 'Shampoo de 250ml, condicionador de 250ml e máscara de 200g da linha Braé Stages Hydration.'],
              ['Para que tipo de cabelo?', 'Para cabelo seco e ressecado: a linha é de hidratação profunda, do shampoo à máscara.'],
              ['Meu cabelo está bem ressecado: só o shampoo resolve ou preciso do kit completo?', 'Para cabelo seco e ressecado, a proposta da linha é a rotina completa: o shampoo de 250ml limpa e hidrata profundamente, o condicionador de 250ml hidrata e repara profundamente e a máscara de 200g entrega a hidratação intensa. No kit, os três itens vêm juntos por R$ 89,90 no Pix (10% OFF), sem comprar item por item — nota 4,9 em 2.155 opiniões nesta oferta.'],
              ['Qual é o preço?', 'De R$ 99,90 por R$ 89,90 no Pix (10% OFF) — economia de R$ 10,00 —, ou R$ 99,90 em outros meios, em 3x de R$ 33,30 sem juros (total R$ 99,90), o kit com os 3 itens. Entrega grátis nesta oferta · confira o prazo para o seu CEP. Preço conferido em 16/12/2026.']
            ] },
          { chave: 'kit duo protetor solar facial ps-01', id: 'kit-duo-protetor-solar-ps01-fps60', resumo: 'Duas unidades do protetor solar facial PS-01 FPS 60, fluido e de toque seco, com 5% de niacinamida — uma em casa e outra na bolsa, por R$ 82,08 no Pix, ou R$ 86,39 em outros métodos, em 12x de R$ 8,38 com juros (total R$ 100,56). Preço conferido em 16/12/2026.', custo: 'R$ 41,04 por unidade de 40 ml no Pix (kit com 2 unidades)',
            beneficios: [
              '<b>Proteção FPS 60</b> contra raios UVA e UVB, em textura fluida e de toque seco.',
              '<b>Antioleosidade com 5% de niacinamida:</b> feito para quem foge de protetor pesado e brilhoso.',
              '<b>Kit duo:</b> 2 unidades de 40 ml — uma em casa e outra na bolsa, sem ficar sem reaplicar. Nota 4,9 em 27,4 mil avaliações.'
            ],
            vale: [
              'O menor preço é <b>no Pix (R$ 82,08)</b>; em outros métodos, o kit sai por R$ 86,39, em 12x de R$ 8,38 com juros (total R$ 100,56).',
              'Preço conferido em <b>16/12/2026</b>; preço e estoque podem mudar na loja oficial.'
            ],
            ficha: [['Conteúdo', '2 unidades de 40 ml'], ['Proteção', 'FPS 60 · UVA e UVB'], ['Textura', 'Fluida, toque seco, antioleosidade'], ['Ativo', '5% niacinamida'], ['Avaliação', '4,9 (27,4 mil avaliações)'], ['Preço', 'R$ 82,08 no Pix; R$ 86,39 em outros métodos, em 12x de R$ 8,38 com juros (total R$ 100,56)'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['O que vem no kit?', 'Duas unidades de 40 ml do protetor solar facial PS-01 FPS 60 — uma para deixar em casa e outra para levar na bolsa.'],
              ['Serve para pele oleosa?', 'A fórmula é fluida, de toque seco e antioleosidade, com 5% de niacinamida.'],
              ['Qual é o preço no Pix?', 'R$ 82,08 no Pix. Em outros métodos de pagamento, o kit sai por R$ 86,39, em 12x de R$ 8,38 com juros (total R$ 100,56). Preço conferido em 16/12/2026.']
            ] },
          { chave: 'faqueiro laguna aco inox 36 pecas', id: 'faqueiro-laguna-36-pecas', resumo: '36 peças em aço inox brilhante para mesa completa de 6 lugares — do churrasco ao café — de R$ 228,90 por R$ 167,00 no Pix (27% OFF), ou R$ 177,00 em outros meios, em 5x de R$ 35,40 sem juros (total R$ 177,00).', custo: 'R$ 4,64 por peça (36 peças)',
            beneficios: [
              '<b>Mesa completa para 6:</b> 6 facas para churrasco, 6 garfos de mesa, 6 garfos para torta, 6 colheres de mesa, 6 colheres de chá e 6 colheres de café.',
              '<b>Aço inox brilhante</b> que pode ir à lava-louças, com garantia de fábrica de 90 dias.',
              '<b>Bem avaliado:</b> nota 4,9 em 6.500 opiniões — de R$ 228,90 por R$ 167,00 no Pix (27% OFF), ou R$ 177,00 em outros meios, em 5x de R$ 35,40 sem juros (total R$ 177,00).'
            ],
            vale: [
              'Confira a <b>composição das 36 peças</b> na página oficial antes de fechar a compra.',
              'Preço conferido em <b>16/12/2026</b>; preço, estoque e prazo podem mudar na loja oficial.'
            ],
            ficha: [['Peças', '36'], ['Composição', '6 facas para churrasco, 6 garfos de mesa, 6 garfos para torta, 6 colheres de mesa, 6 colheres de chá e 6 colheres de café'], ['Material', 'Aço inox brilhante'], ['Lava-louças', 'Pode ir'], ['Garantia', '90 dias de fábrica'], ['Avaliação', '4,9 (6.500 opiniões)'], ['Preço', 'De R$ 228,90 por R$ 167,00 no Pix (27% OFF) — economia de R$ 61,90; R$ 177,00 em outros meios, em 5x de R$ 35,40 sem juros (total R$ 177,00)'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['Quais peças vêm no faqueiro?', 'São 36 peças: 6 facas para churrasco, 6 garfos de mesa, 6 garfos para torta, 6 colheres de mesa, 6 colheres de chá e 6 colheres de café.'],
              ['Pode ir à lava-louças?', 'Sim, o aço inox deste faqueiro pode ir à lava-louças.'],
              ['Tem garantia?', 'Sim: garantia de fábrica de 90 dias. Confira as condições completas na página oficial.'],
              ['Qual é o preço?', 'De R$ 228,90 por R$ 167,00 no Pix (27% OFF), ou R$ 177,00 em outros meios, em 5x de R$ 35,40 sem juros (total R$ 177,00). Preço conferido em 16/12/2026.']
            ] },
          { chave: 'cuide-se bem deleite', id: 'kit-boticario-deleite', semLojaOficial: true, resumo: 'Kit presente de Natal pronto para entregar: 4 itens da linha Deleite na caixa presenteável — de R$ 239,99 por R$ 125,78 no Pix (47% OFF), ou R$ 135,78 em outros meios. Entrega grátis nesta oferta, antes do Natal · confira o prazo para o seu CEP na página da oferta. Preço conferido em 16/12/2026.', custo: 'R$ 31,45 por item do kit (4 itens, no Pix)',
            beneficios: [
              '<b>Presente pronto:</b> Body Splash Deleite 200 ml, Sabonete Líquido Deleite 50 ml, Loção Hidratante Corporal Deleite 100 ml e Creme para Mãos Deleite 45 g, na caixa presenteável de Natal.',
              '<b>Bem avaliado:</b> nota 4,9 em 564 opiniões nesta oferta.',
              '<b>Chega antes do Natal:</b> entrega grátis nesta oferta, antes do Natal — confira o prazo para o seu CEP na página da oferta antes de finalizar.',
              '<b>Preço de hoje:</b> R$ 125,78 no Pix (47% OFF) — economia de R$ 114,21 sobre os R$ 239,99, ou R$ 135,78 em outros meios.'
            ],
            vale: [
              '<b>Confira a caixa ao receber:</b> por ser kit presenteável, verifique se a caixa chegou intacta e com os 4 itens antes de presentear.',
              'Preço conferido em <b>16/12/2026</b>; preço, estoque e prazo de entrega podem mudar na página do produto.'
            ],
            ficha: [['Itens', '4 (body splash 200 ml, sabonete líquido 50 ml, loção corporal 100 ml, creme para mãos 45 g) + caixa presenteável de Natal'], ['Avaliação', '4,9 (564 opiniões)'], ['Entrega', 'Sexta-feira (18/12), antes do Natal · confira o prazo para o seu CEP'], ['Preço', 'De R$ 239,99 por R$ 125,78 no Pix (47% OFF) — economia de R$ 114,21; R$ 135,78 em outros meios'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['O que vem no kit?', 'Body Splash Deleite 200 ml, Sabonete Líquido Deleite 50 ml, Loção Hidratante Corporal Deleite 100 ml e Creme para Mãos Deleite 45 g, na caixa presenteável de Natal.'],
              ['Qual é o prazo de entrega?', 'Nesta oferta, a entrega exibida é grátis nesta oferta, antes do Natal — confira o prazo para o seu CEP na página da oferta antes de finalizar.'],
              ['É produto original?', 'Confira o nome do vendedor e as condições na página da oferta antes de finalizar — nota 4,9 em 564 opiniões nesta oferta.'],
              ['Qual é o preço?', 'De R$ 239,99 por R$ 125,78 no Pix (47% OFF) — economia de R$ 114,21 —, ou R$ 135,78 em outros meios. Preço conferido em 16/12/2026.']
            ] },
          { chave: 'perfume nautica voyage', id: 'perfume-nautica-voyage', resumo: 'Fragrância fresca para o dia a dia, em frasco de 100 ml que dura meses — presente masculino seguro para o Natal, original da loja oficial Nautica.', custo: 'cerca de R$ 0,98 por ml (frasco de 100 ml, no Pix)',
            beneficios: [
              '<b>Fresco para o dia a dia:</b> fragrância leve e versátil, fácil de usar no trabalho e na rotina.',
              '<b>Frasco de 100 ml:</b> tamanho que dura meses, sem precisar repor toda hora.',
              '<b>Loja oficial Nautica:</b> produto original, com nota 4,8 em 261 opiniões.'
            ],
            vale: [
              'Algumas avaliações de 3 estrelas citam <b>fixação mais leve</b> — é um perfume fresco de dia a dia, não um perfume intenso de noite.',
              'Sai por <b>R$ 98,45 no Pix</b> — 55% OFF sobre R$ 219,99, economia de R$ 121,54 —, ou R$ 111,87 em outros métodos. Preço conferido em 16/12/2026.'
            ],
            ficha: [['Conteúdo', '100 ml'], ['Tipo', 'Eau de Toilette masculino'], ['Loja', 'Oficial Nautica'], ['Preço', 'De R$ 219,99 por R$ 111,87; R$ 98,45 no Pix (55% OFF) — economia de R$ 121,54'], ['Preço conferido', '16/12/2026']] },
          { chave: 'cicaplast', id: 'cicaplast-b5', resumo: 'Creme multirreparador compacto para áreas ressecadas e sensibilizadas, com nota 4,9 em 195.341 opiniões — de R$ 109,90 por R$ 71,09 no Pix (35% OFF), na loja oficial e com chegada antes do Natal — confira o prazo para o seu CEP. Preço conferido em 16/12/2026.', custo: '',
            beneficios: [
              '<b>O coringa da necessaire:</b> creme multirreparador para áreas ressecadas e sensibilizadas da pele.',
              '<b>Tubo de 40 ml:</b> tamanho prático para levar na bolsa e usar onde precisar — pensado para uso localizado, não para o corpo inteiro.',
              '<b>Bem avaliado:</b> nota 4,9 em 195.341 opiniões, na loja oficial — e chega antes do Natal — confira o prazo para o seu CEP.'
            ],
            vale: [
              '<b>Dica honesta:</b> a textura é mais densa — em pele muito oleosa, usar camada fina; conferir o lacre ao receber.',
              'O menor preço é <b>no Pix (R$ 71,09)</b>; em outros métodos, sai por R$ 78,99. Preço conferido em <b>16/12/2026</b>; preço, estoque e prazo podem mudar na loja oficial.'
            ],
            ficha: [['Conteúdo', '40 ml'], ['Formato', 'Tubo'], ['Linha', 'Cicaplast Baume B5+'], ['Avaliação', '4,9 (195.341 opiniões)'], ['Loja', 'Oficial'], ['Entrega', 'Chega antes do Natal · confira o prazo para o seu CEP'], ['Preço', 'De R$ 109,90 por R$ 71,09 no Pix (35% OFF); R$ 78,99 em outros meios'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['Qual é o preço de hoje?', 'De R$ 109,90 por R$ 71,09 no Pix (35% OFF). Em outros métodos de pagamento, sai por R$ 78,99. Preço conferido em 16/12/2026.'],
              ['Chega antes do Natal?', 'Nesta oferta, sim. Confira o prazo exato para o seu CEP na página oficial antes de finalizar.'],
              ['É bem avaliado?', 'Sim: nota 4,9 em 195.341 opiniões, na loja oficial.'],
              ['Alguma dica de uso?', 'A textura é mais densa — em pele muito oleosa, use camada fina. E confira o lacre ao receber.']
            ] },
          { chave: 'serum facial vitamina c', id: 'serum-vitamina-c12', resumo: 'Vitamina C em conta-gotas de 15 ml, com foco em pele oleosa — de R$ 235,90 por R$ 188,00, ou R$ 159,80 no Pix (32% OFF), em 6x de R$ 31,33 sem juros (total R$ 187,98). Preço conferido em 16/12/2026.', custo: 'cerca de R$ 10,65 por ml (frasco de 15 ml, no Pix)',
            beneficios: [
              '<b>Vitamina C com foco em oleosidade:</b> sérum facial da linha Pure Vitamin C12, versão Oil Control.',
              '<b>Conta-gotas:</b> dosagem precisa, poucas gotas por aplicação.',
              '<b>Condição forte:</b> de R$ 235,90 por R$ 188,00, ou R$ 159,80 no Pix (32% OFF), em 6x de R$ 31,33 sem juros (total R$ 187,98).'
            ],
            vale: [
              'O frasco é de <b>15 ml</b> — confira o tamanho antes de fechar: é sérum concentrado, com poucas gotas por aplicação.',
              'Confira na página oficial como encaixar na sua rotina (manhã/noite e combinação com protetor solar).'
            ],
            ficha: [['Conteúdo', '15 ml'], ['Formato', 'Frasco conta-gotas'], ['Foco', 'Pele oleosa / antioleosidade'], ['Avaliação', '4,9 (3.856 opiniões)'], ['Preço', 'De R$ 235,90 por R$ 188,00; R$ 159,80 no Pix (32% OFF) — economia de R$ 76,10'], ['Parcelamento', '6x de R$ 31,33 sem juros (total R$ 187,98)'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['Qual é o tamanho do frasco?', '15 ml, em frasco conta-gotas. Confira o tamanho na página do produto antes de finalizar.'],
              ['Qual é o preço?', 'De R$ 235,90 por R$ 188,00, ou R$ 159,80 no Pix (32% OFF), em 6x de R$ 31,33 sem juros (total R$ 187,98). Preço conferido em 16/12/2026.']
            ] },
          { chave: 'cetaphil', id: 'cetaphil-1l', resumo: '1 litro para corpo e rosto — de R$ 205,90 por R$ 109,90 (46% OFF), em 4x de R$ 27,48 sem juros (total R$ 109,92), com frete grátis e nota 4,9 em 12.887 opiniões. Preço conferido em 17/12/2026.', custo: 'R$ 10,99 a cada 100 ml (frasco de 1 litro)',
            beneficios: [
              '<b>1 litro de hidratante:</b> o maior frasco da página, para a família inteira ou para meses de uso, com pump dosador.',
              '<b>Corporal e facial:</b> um produto só resolve corpo e rosto, com <b>hidratação 48h</b> indicada no próprio produto.',
              '<b>Preço de hoje:</b> de R$ 205,90 por <b>R$ 109,90</b> (46% OFF), em <b>4x de R$ 27,48 sem juros (total R$ 109,92)</b> e com <b>frete grátis</b> — nota 4,9 em 12.887 opiniões, com entrega rápida (chegará sábado, 19/12, grátis, comprando dentro do prazo da página).'
            ],
            vale: [
              'O frasco de <b>1 L</b> é grande para levar em viagem — é produto de ficar no banheiro.',
              'Confira o tipo de pele indicado na página oficial. Preço conferido em <b>17/12/2026</b>; preço e estoque podem mudar na loja.'
            ],
            ficha: [['Conteúdo', '1 L (1.000 ml)'], ['Formato', 'Frasco com pump'], ['Uso', 'Corpo e rosto'], ['Avaliação', '4,9 (12.887 opiniões)'], ['Preço', 'De R$ 205,90 por R$ 109,90 (46% OFF) — economia de R$ 96,00'], ['Parcelamento', '4x de R$ 27,48 sem juros (total R$ 109,92)'], ['Entrega', 'Frete grátis, entrega rápida'], ['Estoque', '+50 disponíveis'], ['Preço conferido', '17/12/2026']],
            faq: [
              ['Qual é o preço de hoje?', 'De R$ 205,90 por R$ 109,90 (46% OFF), em 4x de R$ 27,48 sem juros (total R$ 109,92), com frete grátis. Preço conferido em 17/12/2026.'],
              ['Serve para corpo e rosto?', 'Sim: é uma loção hidratante corporal e facial de 1 litro, com hidratação 48h indicada no produto.'],
              ['É bem avaliado?', 'Sim: nota 4,9 em 12.887 opiniões nesta oferta.']
            ] },
          { chave: 'kit principia', id: 'kit-principia', resumo: 'Limpeza, FPS 60 e hidratante: rotina pronta para pele sensível.', custo: 'R$ 22,30 a cada 100 ml (kit completo)',
            beneficios: [
              '<b>Rotina completa em 3 peças:</b> gel de limpeza, protetor solar FPS 60 e creme hidratante no mesmo kit.',
              '<b>Feito para pele sensível:</b> a linha já vem montada para esse tipo de pele, sem você montar peça por peça.',
              '<b>Frete grátis</b> nesta oferta, além dos 28% OFF — nota <b>4,9</b> em <b>32.125 opiniões</b>. Chegará entre sábado (19/12) e segunda (21/12) grátis · confira o prazo para o seu CEP.'
            ],
            vale: [
              'É um <b>kit fechado</b>: confira os 3 itens na foto e na página oficial para ver se combinam com a sua rotina.',
              'Total de <b>440 ml</b> somando as peças.'
            ],
            ficha: [['Peças', '3 (limpeza, FPS 60 e hidratante)'], ['Total', '440 ml'], ['Tipo de pele', 'Sensível'], ['Avaliação', '4,9 (32.125 opiniões)'], ['Entrega', 'Entre sábado (19/12) e segunda (21/12) grátis · confira o prazo para o seu CEP'], ['Preço', 'De R$ 137,00 por R$ 98,14 (28% OFF) — economia de R$ 38,86, em 12x de R$ 9,67 com juros (total R$ 116,04)'], ['Preço conferido', '17/12/2026']],
            faq: [
              ['Qual é o preço?', 'De R$ 137,00 por R$ 98,14 (28% OFF), em 12x de R$ 9,67 com juros (total R$ 116,04), com frete grátis. Preço conferido em 17/12/2026.'],
              ['Quando chega?', 'Nesta oferta, a entrega exibida é entre sábado (19/12) e segunda (21/12), grátis — confira o prazo para o seu CEP na página da oferta ao finalizar.']
            ] },
          { chave: 'anthelios', id: 'anthelios-fps80', resumo: 'Proteção facial FPS 80 para pele oleosa.', custo: '',
            beneficios: [
              '<b>FPS 80:</b> proteção solar facial bem acima do FPS 30/50 mais comum.',
              '<b>Antioleosidade:</b> linha Anthelios Airlicium, pensada para pele oleosa.',
              '<b>Preço de entrada:</b> protetor de marca premium abaixo de R$ 85 nesta oferta.'
            ],
            vale: [
              'O tubo é de <b>40 g</b>, tamanho facial — para o corpo, o ideal é um protetor corporal.',
              'Protetor solar precisa de <b>reaplicação</b> ao longo do dia para manter a proteção.'
            ],
            ficha: [['Conteúdo', '40 g'], ['Proteção', 'FPS 80'], ['Uso', 'Facial, pele oleosa'], ['Avaliação', '4,9 (46.087 opiniões)'], ['Preço conferido', '16/12/2026']] },
          { chave: 'neutrogena', id: 'kit-neutrogena-fps70', resumo: 'FPS 70 para corpo e rosto no mesmo kit — de R$ 110,09 por R$ 101,00 (8% OFF), ou R$ 97,00 com o cupom de 5% OFF aplicado (11% OFF com cupom), em 12x de R$ 9,55 com juros (total R$ 114,60). Preço conferido em 17/12/2026.', custo: 'R$ 40,42 a cada 100 ml (kit completo, com o cupom aplicado)',
            beneficios: [
              '<b>Corpo e rosto resolvidos:</b> protetor corporal de 200 ml + facial de 40 g no mesmo kit.',
              '<b>FPS 70 nos dois:</b> proteção alta para praia, piscina e dia a dia.',
              '<b>Bem avaliado:</b> nota e quantidade de avaliações estão no topo desta página, direto da loja.'
            ],
            vale: [
              'O facial é o tubo menor (<b>40 g</b>) e o corporal, o maior (<b>200 ml</b>) — confira na foto.',
              'Reaplique após nadar, suar ou se secar com toalha.',
              'O preço sem o cupom é <b>R$ 101,00</b>; com o cupom de 5% OFF aplicado (compra mínima de R$ 80, desconto máximo de R$ 4, válido até 30/12/2026), o final é <b>R$ 97,00</b>.'
            ],
            ficha: [['Peças', '2 (corporal + facial)'], ['Conteúdo', '200 ml + 40 g'], ['Proteção', 'FPS 70'], ['Preço', 'De R$ 110,09 por R$ 101,00 (8% OFF) — economia de R$ 9,09; com o cupom aplicado, R$ 97,00 (11% OFF com cupom)'], ['Cupom', '5% OFF · compra mínima de R$ 80 · desconto máximo de R$ 4 · válido até 30/12/2026 · preço final R$ 97,00 com o cupom aplicado'], ['Parcelamento', '12x de R$ 9,55 com juros (total R$ 114,60)'], ['Preço conferido', '17/12/2026']],
            faq: [
              ['Qual é o preço?', 'De R$ 110,09 por R$ 101,00 (8% OFF), em 12x de R$ 9,55 com juros (total R$ 114,60). Com o cupom de 5% OFF aplicado, o final é R$ 97,00 (11% OFF com cupom). Preço conferido em 17/12/2026.'],
              ['Tem cupom?', 'Sim: cupom de 5% OFF, compra mínima de R$ 80, desconto máximo de R$ 4, válido até 30/12/2026. Sem o cupom, o preço é R$ 101,00; com o cupom aplicado, o final é R$ 97,00. O passo a passo para ativar/aplicar o cupom na página da oferta aparece aqui depois que você abre a oferta pelo botão Ver preço de hoje.']
            ] },
          { chave: 'mascara borabella', id: 'mascara-borabella-pra-tudo', resumo: 'Cronograma capilar completo num pote só de 1 kg: hidratação, reparação e nutrição, de R$ 121,90 por R$ 111,90 no Pix (8% OFF), ou R$ 121,90 em outros meios, em 4x de R$ 30,48 sem juros (total R$ 121,92). Preço conferido em 16/12/2026.', custo: 'R$ 11,19 a cada 100 g (pote de 1 kg)',
            beneficios: [
              '<b>Três etapas num pote só:</b> hidratação com brilho gloss intenso, reparação com força anti quebra e nutrição com selamento cuticular, como está no rótulo.',
              '<b>Pote de 1 kg:</b> tratamento para muitos meses de rotina, sem repor toda hora.',
              '<b>Bem avaliada:</b> nota <b>4,8</b> em <b>3.087 opiniões</b> nesta oferta — R$ 111,90 no Pix (8% OFF), ou R$ 121,90 em 4x de R$ 30,48 sem juros (total R$ 121,92).'
            ],
            vale: [
              'É um <b>pote grande de 1 kg</b>: confira na página oficial a frequência de uso indicada para o seu tipo de cabelo.',
              'Sai por <b>R$ 111,90 no Pix</b> — 8% OFF sobre R$ 121,90, economia de R$ 10,00 —, ou R$ 121,90 em 4x de R$ 30,48 sem juros (total R$ 121,92). Preço conferido em <b>16/12/2026</b> — preço e estoque podem mudar na loja oficial.'
            ],
            ficha: [['Conteúdo', '1 kg'], ['Etapas', 'Hidratação, reparação e nutrição'], ['Avaliação', '4,8 (3.087 opiniões)'], ['Preço', 'De R$ 121,90 por R$ 111,90 no Pix (8% OFF) — economia de R$ 10,00; R$ 121,90 em outros meios, em 4x de R$ 30,48 sem juros (total R$ 121,92)'], ['Preço conferido', '16/12/2026']] },
          { chave: 'vichy dercos', id: 'vichy-dercos-refil', resumo: 'Anticaspa em refil de 200 g: tratamento sem pagar pelo frasco novo.', custo: 'R$ 34,69 a cada 100 g',
            beneficios: [
              '<b>Tratamento anticaspa</b> da linha Dercos, da Vichy, em sachê refil de 200 g.',
              '<b>Refil sai mais barato</b> que o frasco novo e gera menos plástico.',
              '<b>Parcelamento sem juros</b> nesta oferta.'
            ],
            vale: [
              'É <b>refil</b>: você precisa de um frasco para despejar o produto.',
              'Shampoo de tratamento pede <b>uso contínuo</b> — confira a frequência indicada na página oficial.'
            ],
            ficha: [['Conteúdo', '200 g (refil)'], ['Formato', 'Sachê refil'], ['Foco', 'Anticaspa'], ['Avaliação', '4,9 (7.627 opiniões)'], ['Preço conferido', '16/12/2026']] },
          { chave: 'secador de cabelo taiff', id: 'secador-taiff-style', resumo: 'Secador profissional de 2.000 W (220 V) com bico concentrador — R$ 274,46, ou R$ 260,74 no Pix, em 12x de R$ 26,63 com juros (total R$ 319,56). Preço conferido em 16/12/2026.', custo: '',
            beneficios: [
              '<b>2.000 W de potência:</b> secador profissional da Taiff, marca clássica de salão.',
              '<b>Bico concentrador</b> para direcionar o ar na escova e no acabamento.',
              '<b>Bem avaliado:</b> nota e quantidade de avaliações no topo desta página, e preço menor no Pix.'
            ],
            vale: [
              '<b>Atenção à voltagem: este é 220 V.</b> Se a sua casa é 127 V, não compre esta versão.',
              'Cor prata, modelo Style Profissional Original — confira na foto.'
            ],
            ficha: [['Potência', '2.000 W'], ['Voltagem', '220 V'], ['Cor', 'Prata'], ['Preço', 'R$ 274,46, ou R$ 260,74 no Pix'], ['Parcelamento', '12x de R$ 26,63 com juros (total R$ 319,56)'], ['Preço conferido', '16/12/2026']] },
          { chave: 'prancha gama italy eleganza plus', id: 'prancha-gama-eleganza-plus', legendaPrincipal: 'Prancha preta Eleganza Plus 210° — alisamento rápido para o dia a dia', resumo: 'Prancha GA.MA Italy Eleganza Plus com 44% OFF: de R$ 144,13 por R$ 89,36, ou R$ 79,36 no Pix, com entrega grátis nesta oferta · confira o prazo para o seu CEP na página da oferta — antes do Natal. Nota 4,9 em 63 opiniões. Preço conferido em 16/12/2026.', custo: '',
            beneficios: [
              '<b>Entrega grátis nesta oferta:</b> confira o prazo para o seu CEP na página da oferta — antes do Natal.',
              '<b>44% OFF no Pix:</b> de R$ 144,13 por R$ 79,36 no Pix (ou R$ 89,36 em outros métodos) — economia de R$ 64,77.',
              '<b>GA.MA Italy, marca clássica de prancha:</b> Eleganza Plus 210° para o alisamento do dia a dia, com nota <b>4,9</b> em 63 opiniões nesta oferta.'
            ],
            vale: [
              'Use <b>protetor térmico</b> antes de pranchar para proteger o cabelo do calor.',
              'Confira a <b>voltagem</b> na página da oferta antes de finalizar.',
              'Preço conferido em <b>16/12/2026</b>; preço, estoque e prazo podem mudar na página do produto.'
            ],
            ficha: [['Modelo', 'GA.MA Italy Eleganza Plus'], ['Temperatura', '210°C'], ['Avaliação', '4,9 (63 opiniões)'], ['Entrega', 'Entrega grátis nesta oferta · confira o prazo para o seu CEP na página da oferta'], ['Preço', 'De R$ 144,13 por R$ 89,36; R$ 79,36 no Pix (44% OFF) — economia de R$ 64,77'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['Qual é o preço?', 'De R$ 144,13 por R$ 89,36, ou R$ 79,36 no Pix (44% OFF), com frete grátis. Preço conferido em 16/12/2026.'],
              ['Quando chega?', 'Entrega grátis nesta oferta nesta oferta — antes do Natal — confira o prazo para o seu CEP. Confira o prazo para o seu CEP na página da oferta.'],
              ['É bem avaliada?', 'Sim: nota 4,9 em 63 opiniões nesta oferta.']
            ] },
          { chave: 'prancha alisadora mondial', id: 'prancha-mondial-p20', resumo: 'Bivolt, com −55% no Pix: de R$ 199,00 por R$ 88,94, com entrega grátis para sábado (19/12). Ou R$ 98,94 em outros meios, parcelamento com juros: até 18x com cartão Mercado Pago ou até 12x nos demais cartões — valor da parcela e total na página da oferta. Escolha a voltagem 127/220V (bivolt) antes de finalizar. Preço conferido em 17/12/2026.', custo: '',
            beneficios: [
              '<b>Tourmaline Íon:</b> íons negativos para um alisamento com mais brilho e menos frizz, com chapas flutuantes que deslizam sem marcar a mecha.',
              '<b>Temperatura sob controle:</b> seletor de 100°C a 220°C para ajustar o calor ao seu fio, e trava de segurança para guardar a prancha fechada.',
              '<b>Bivolt e leve:</b> 127 V e 220 V, cabo giratório 360°, só 290 g e 29 cm, com 55% OFF no Pix — chegará sábado (19/12) grátis · confira o prazo para o seu CEP.'
            ],
            vale: [
              '<b>Na página da oferta, escolha a voltagem (127/220V) antes de finalizar</b> — a prancha é bivolt, mas a oferta pede essa escolha.',
              '<b>Bivolt de verdade:</b> funciona em 127 V e 220 V, em casa e em viagem, sem trocar de aparelho.',
              'Use <b>protetor térmico</b> antes de pranchar para proteger o cabelo do calor.',
              'Preço conferido em <b>17/12/2026</b>; preço e estoque podem mudar na página da oferta.'
            ],
            ficha: [['Modelo', 'Mondial Golden Rose P-20'], ['Temperatura', '100°C a 220°C'], ['Voltagem', 'Bivolt (127 V e 220 V)'], ['Peso e tamanho', '290 g · 29 cm'], ['Cor', 'Rosé gold'], ['Avaliação', '4,8 (32.851 opiniões)'], ['Entrega', 'Sábado (19/12) grátis · confira o prazo para o seu CEP'], ['Preço', 'De R$ 199,00 por R$ 88,94 no Pix (55% OFF) — economia de R$ 110,06; em outros meios, R$ 98,94, parcelamento com juros: até 18x com cartão Mercado Pago ou até 12x nos demais cartões — valor da parcela e total na página da oferta'], ['Preço conferido', '17/12/2026']] },
          { chave: 'kit sos cachos kids', id: 'kit-sos-cachos-kids', resumo: '5 itens para hidratar os cachos das crianças — de R$ 111,30 por R$ 77,60 (30% OFF). Preço conferido em 16/12/2026.', custo: '',
            beneficios: [
              '<b>Kit infantil completo:</b> shampoo, condicionador, creme para pentear, ativador de cachos e máscara de hidratação intensa.',
              '<b>Feito para cabelo cacheado de criança:</b> linha SOS Cachos Kids, da Salon Line.',
              '<b>Muito bem avaliado:</b> nota e dezenas de milhares de avaliações no topo desta página.'
            ],
            vale: [
              'É linha <b>kids</b>: confira a idade indicada na página oficial.',
              'São <b>5 itens</b> em embalagem rosa — veja todos na foto.'
            ],
            ficha: [['Peças', '5 itens'], ['Linha', 'SOS Cachos Kids'], ['Foco', 'Hidratação de cachos infantis'], ['Preço', 'De R$ 111,30 por R$ 77,60 (30% OFF) — economia de R$ 33,70'], ['Preço conferido', '16/12/2026']] },
          { chave: 'kit cronograma capilar amend', id: 'kit-amend-essenciais', resumo: 'Hidratação, nutrição e reconstrução: cronograma completo em 750 ml — de R$ 230,73 por R$ 116,30 (49% OFF), em 12x de R$ 11,49 com juros (total R$ 137,88). Preço conferido em 16/12/2026.', custo: 'R$ 15,51 a cada 100 ml (kit completo)',
            beneficios: [
              '<b>Cronograma capilar completo:</b> hidratação, nutrição e reconstrução em 3 máscaras de 250 ml.',
              '<b>750 ml no total:</b> tratamento para muitos meses de rotina.',
              '<b>49% OFF</b> nesta oferta: de R$ 230,73 por R$ 116,30, em 12x de R$ 11,49 com juros (total R$ 137,88) — economia de R$ 114,43. Preço conferido em 16/12/2026.'
            ],
            vale: [
              'São <b>só as máscaras</b>: shampoo e condicionador não vêm no kit.',
              'Siga a ordem do cronograma (hidratação → nutrição → reconstrução) indicada na página oficial.'
            ],
            ficha: [['Peças', '3 máscaras de 250 ml'], ['Total', '750 ml'], ['Etapas', 'Hidratação, nutrição e reconstrução'], ['Preço', 'De R$ 230,73 por R$ 116,30 (49% OFF) — economia de R$ 114,43, em 12x de R$ 11,49 com juros (total R$ 137,88)'], ['Preço conferido', '16/12/2026']] },
          { chave: 'liquidificador mondial', id: 'liquidificador-mondial-l99', resumo: 'Para sucos e vitaminas do dia a dia: de R$ 172,90 por R$ 100,64 (41% OFF) — mesmo preço em 127 V e 220 V. Preço conferido em 16/12/2026.', custo: '',
            beneficios: [
              '<b>Linha Turbo Power:</b> liquidificador Mondial para sucos, vitaminas e receitas do dia a dia.',
              '<b>Copo com frutas e gelo na foto oficial:</b> feito para triturar no uso diário da cozinha.',
              '<b>41% OFF</b> nesta oferta: de R$ 172,90 por R$ 100,64 — economia de R$ 72,26.'
            ],
            vale: [
              '<b>Confira a capacidade do copo e escolha a voltagem</b> (127 V ou 220 V, pelo mesmo preço) na página oficial antes de fechar.',
              'Veja na foto o tamanho do aparelho para a sua bancada.'
            ],
            ficha: [['Modelo', 'Mondial Turbo Power L-99 FB'], ['Cor', 'Preto'], ['Voltagem', '127 V ou 220 V (mesmo preço)'], ['Avaliação', '4,8 (22.977 opiniões)'], ['Preço', 'De R$ 172,90 por R$ 100,64 (41% OFF) — economia de R$ 72,26'], ['Preço conferido', '16/12/2026']] },
          { chave: 'jogo de talheres jumbo churrasco', id: 'jogo-talheres-jumbo-tramontina', resumo: '12 peças Tramontina para churrasco de R$ 181,34 por R$ 135,15 no Pix (25% OFF), ou R$ 145,15 em outros meios, com garantia de 5 anos. Entrega grátis nesta oferta · confira o prazo para o seu CEP. Preço conferido em 16/12/2026.', custo: 'R$ 11,26 por peça (12 peças, no Pix)',
            beneficios: [
              '<b>Feito para churrasco:</b> jogo Jumbo com 12 peças, lâminas em aço inox e cabos de madeira Polywood na cor vermelha.',
              '<b>Loja oficial e garantia longa:</b> nota 4,9 em 9.962 opiniões e garantia de 5 anos.',
              '<b>Preço e prazo:</b> de R$ 181,34 por R$ 135,15 no Pix (25% OFF) — economia de R$ 46,19 —, ou R$ 145,15 em outros meios, com entrega grátis nesta oferta nesta oferta — confira o prazo para o seu CEP.'
            ],
            vale: [
              'Confira a <b>composição exata das 12 peças</b> e o prazo para o seu CEP na página oficial. Preço conferido em <b>16/12/2026</b>.'
            ],
            ficha: [['Peças', '12'], ['Lâminas', 'Aço inox'], ['Cabos', 'Madeira Polywood vermelha'], ['Loja', 'Oficial'], ['Garantia', '5 anos'], ['Entrega', 'Grátis nesta oferta · confira o prazo para o seu CEP'], ['Avaliação', '4,9 (9.962 opiniões)'], ['Preço', 'De R$ 181,34 por R$ 135,15 no Pix (25% OFF) — economia de R$ 46,19; R$ 145,15 em outros meios'], ['Preço conferido', '16/12/2026']],
            faq: [
              ['Qual é o preço?', 'De R$ 181,34 por R$ 135,15 no Pix (25% OFF) — economia de R$ 46,19 —, ou R$ 145,15 em outros meios. Preço conferido em 16/12/2026.'],
              ['É vendido pela loja oficial?', 'Sim, nesta oferta é loja oficial, com nota 4,9 em 9.962 opiniões.'],
              ['Tem garantia?', 'Sim: garantia de 5 anos nesta oferta. Confira as condições completas na página oficial.'],
              ['Chega antes do Natal?', 'Nesta oferta, a entrega exibida é grátis nesta oferta. Confira o prazo exato para o seu CEP na página oficial antes de finalizar.']
            ] },
          { chave: 'faqueiro laguna', id: 'faqueiro-laguna-tramontina', resumo: '24 peças em aço inox para o dia a dia e para receber: de R$ 147,14 por R$ 137,14 no Pix (6% OFF), ou R$ 147,14 em outros meios, na loja oficial da marca, com entrega grátis nesta oferta — confira o prazo para o seu CEP na página da oferta. Preço conferido em 16/12/2026.', custo: '',
            beneficios: [
              '<b>24 peças em aço inox</b> da linha Laguna, da Tramontina.',
              '<b>Para o dia a dia e para receber:</b> jogo completo de talheres numa caixa só.',
              '<b>Bem avaliado:</b> nota 4,9 em 1.014 opiniões — no Pix, sai por R$ 137,14, economia de R$ 10,00 sobre os R$ 147,14.'
            ],
            vale: [
              'Confira a <b>composição exata das 24 peças</b> na página oficial.',
              'Aço inox dura anos, mas seque bem após lavar para manter o brilho.'
            ],
            ficha: [['Peças', '24'], ['Material', 'Aço inox'], ['Linha', 'Laguna — Tramontina'], ['Entrega', 'Grátis nesta oferta · confira o prazo para o seu CEP na página da oferta'], ['Preço', 'De R$ 147,14 por R$ 137,14 no Pix (6% OFF) — economia de R$ 10,00; R$ 147,14 em outros meios'], ['Preço conferido', '16/12/2026']] },
          { chave: 'jogo de toalha premier', id: 'toalha-premier-habitat', resumo: '2 de banho + 2 de rosto, conjunto combinando — de R$ 124,90 por R$ 74,90 (40% OFF), em 12x de R$ 7,27 com juros (total R$ 87,24). Preço conferido em 16/12/2026.', custo: '',
            beneficios: [
              '<b>Jogo com 4 peças:</b> 2 toalhas de banho + 2 de rosto, da linha Premier Habitat.',
              '<b>Banheiro combinando:</b> conjunto na mesma cor e padrão, como na foto oficial.',
              '<b>40% OFF:</b> de R$ 124,90 por R$ 74,90, em 12x de R$ 7,27 com juros (total R$ 87,24).'
            ],
            vale: [
              'Sai por <b>R$ 74,90</b> — 40% OFF sobre R$ 124,90, economia de R$ 50,00 —, em 12x de R$ 7,27 com juros (total R$ 87,24).',
              'Confira as <b>medidas das toalhas</b> antes de fechar.'
            ],
            ficha: [['Peças', '4 (2 banho + 2 rosto)'], ['Linha', 'Premier Habitat'], ['Uso', 'Banheiro'], ['Avaliação', '4,8 (40,7 mil avaliações) · 80 mil+ vendidos'], ['Preço', 'De R$ 124,90 por R$ 74,90 (40% OFF) — economia de R$ 50,00, em 12x de R$ 7,27 com juros (total R$ 87,24)'], ['Preço conferido', '16/12/2026']] },
          { chave: 'kit elseve bond repair', id: 'kit-elseve-bond-repair', legendaPrincipal: 'Shampoo de 250ml + condicionador de 200ml da linha Bond Repair', resumo: 'Kit Elseve Bond Repair da L\'Oréal Paris, com shampoo de 250ml e condicionador de 200ml, na loja oficial da marca. Sai por R$ 85,41 no Pix, ou R$ 89,90 em outros meios. Nota 4,9 em 632 avaliações e +1.000 vendidos, sem avaliações de 1 a 3 estrelas na conferência. O link da oferta e a foto real ainda estão em preparação. Preço conferido em 14/12/2026.', custo: '',
            beneficios: [
              '<b>Shampoo + condicionador da mesma linha:</b> 250ml + 200ml de Bond Repair para a rotina completa de lavagem e condicionamento.',
              '<b>Loja oficial L\'Oréal Paris:</b> produto da marca vendido pela loja oficial, com nota 4,9 em 632 avaliações e +1.000 vendidos.',
              '<b>Sem avaliação ruim na conferência:</b> zero avaliações de 1 a 3 estrelas quando o kit foi validado.'
            ],
            vale: [
              '<b>Link e foto em preparação:</b> este produto está em curadoria — o link da oferta e a foto real entram assim que forem liberados, e o preço é reconfirmado antes.',
              'O menor preço conferido é <b>no Pix (R$ 85,41)</b>; em outros meios, sai por R$ 89,90.',
              'Preço conferido em <b>14/12/2026</b>; preço e estoque podem mudar na página do produto.'
            ],
            ficha: [['Kit', 'Shampoo 250ml + condicionador 200ml'], ['Linha', 'Elseve Bond Repair — L\'Oréal Paris'], ['Loja', 'Oficial L\'Oréal Paris'], ['Avaliação', '4,9 (632 avaliações) · +1.000 vendidos'], ['Preço', 'R$ 85,41 no Pix; R$ 89,90 em outros meios'], ['Preço conferido', '14/12/2026']],
            faq: [
              ['O que vem no kit?', 'Shampoo Elseve Bond Repair de 250ml e condicionador da mesma linha, de 200ml.'],
              ['Qual é o preço?', 'R$ 85,41 no Pix, ou R$ 89,90 em outros meios, na loja oficial L\'Oréal Paris. Preço conferido em 14/12/2026.'],
              ['Como compro?', 'O link desta oferta ainda está em preparação. Assim que ele entrar nesta página, a compra é finalizada na loja parceira, com pagamento seguro da própria loja.']
            ] },
          { chave: 'jogo de lencol casal percal 400 fios 4 pecas vianelli', id: 'jogo-lencol-vianelli', legendaPrincipal: 'Jogo de lençol casal de 4 peças em percal de poliéster 400 fios', resumo: 'Jogo de lençol casal Vianelli com 4 peças, em percal de poliéster 400 fios. De R$ 157,90 por R$ 97,99 (37% OFF) — economia de R$ 59,91 —, em 12x de R$ 9,65 com juros (total R$ 115,80). Nota 4,8 em 901 opiniões e +1.000 vendidos. O link da oferta e a foto real ainda estão em preparação. Preço conferido em 13/12/2026.', custo: '',
            beneficios: [
              '<b>4 peças para a cama de casal:</b> o jogo completo para vestir a cama sem comprar peça por peça.',
              '<b>Percal 400 fios:</b> trama fechada e toque macio, na composição declarada de percal de poliéster.',
              '<b>Quem comprou aprovou:</b> nota 4,8 em 901 opiniões e +1.000 vendidos.'
            ],
            vale: [
              '<b>Composição honesta:</b> é percal de <b>poliéster</b> 400 fios — não é algodão. Confira a composição na página da oferta antes de fechar.',
              '<b>Link e foto em preparação:</b> este produto está em curadoria — o link da oferta e a foto real entram assim que forem liberados, e o preço é reconfirmado antes.',
              'Sai por <b>R$ 97,99</b> — 37% OFF sobre R$ 157,90, economia de R$ 59,91 —, em 12x de R$ 9,65 com juros (total R$ 115,80). Preço conferido em <b>13/12/2026</b>; preço e estoque podem mudar na página do produto.'
            ],
            ficha: [['Peças', '4 peças — casal'], ['Tecido', 'Percal de poliéster 400 fios'], ['Avaliação', '4,8 (901 opiniões) · +1.000 vendidos'], ['Preço', 'De R$ 157,90 por R$ 97,99 (37% OFF) — economia de R$ 59,91, em 12x de R$ 9,65 com juros (total R$ 115,80)'], ['Preço conferido', '13/12/2026']],
            faq: [
              ['O tecido é algodão?', 'Não. A composição declarada é percal de poliéster 400 fios, com toque macio. Confira a composição na página da oferta antes de fechar.'],
              ['Qual é o preço?', 'De R$ 157,90 por R$ 97,99 (37% OFF) — economia de R$ 59,91 —, em 12x de R$ 9,65 com juros (total R$ 115,80). Preço conferido em 13/12/2026.'],
              ['Como compro?', 'O link desta oferta ainda está em preparação. Assim que ele entrar nesta página, a compra é finalizada na loja parceira, com pagamento seguro da própria loja.']
            ] }
        ];

        function detalheDe(card) {
          var nome = card.getAttribute('data-nome') || '';
          for (var i = 0; i < DETALHES.length; i++) {
            if (nome.indexOf(DETALHES[i].chave) !== -1) return DETALHES[i];
          }
          return null;
        }

        function estrelas(nota) {
          if (!nota) return '';
          var estrela = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4L12 17.4l-5.8 3-1.1-6.4L.4 9.4l6.5-.9z"/></svg>';
          var fila = estrela + estrela + estrela + estrela + estrela;
          var pct = Math.min(100, nota / 5 * 100);
          return '<span class="estrelas" aria-hidden="true"><span class="fila">' + fila +
            '</span><span class="fila cheia" style="width:' + pct + '%">' + fila + '</span></span>';
        }

        /* ---------- Toast, favoritos e compartilhar ---------- */
        var toast = document.getElementById('toast');
        var toastTimer = null;
        function mostrarToast(mensagem) {
          if (!toast) return;
          toast.textContent = mensagem;
          toast.classList.add('mostra');
          clearTimeout(toastTimer);
          toastTimer = setTimeout(function () { toast.classList.remove('mostra'); }, 2600);
        }
        function atualizarContagemFav() {
          var qtd = cards.filter(function (c) { return c.getAttribute('data-fav') === '1'; }).length;
          var selo = document.getElementById('fav-qtd');
          if (selo) { selo.textContent = qtd; selo.hidden = qtd === 0; }
          return qtd;
        }
        function sincronizarFav(card) {
          var fav = card.getAttribute('data-fav') === '1';
          Array.prototype.forEach.call(card.querySelectorAll('.icone-fav'), function (b) {
            b.classList.toggle('favoritado', fav);
            b.setAttribute('aria-pressed', fav ? 'true' : 'false');
            b.setAttribute('aria-label', fav ? 'Remover dos favoritos' : 'Favoritar esta oferta');
          });
          var detFav = document.getElementById('det-fav');
          if (detFav && cardAtual === card) {
            detFav.classList.toggle('favoritado', fav);
            detFav.setAttribute('aria-pressed', fav ? 'true' : 'false');
          }
        }
        function alternarFav(card, botao) {
          var fav = card.getAttribute('data-fav') !== '1';
          card.setAttribute('data-fav', fav ? '1' : '0');
          sincronizarFav(card);
          atualizarContagemFav();
          if (botao) {
            botao.classList.remove('pulso');
            void botao.offsetWidth;
            botao.classList.add('pulso');
          }
          mostrarToast(fav ? 'Oferta salva nos favoritos' : 'Oferta removida dos favoritos');
          if (filtroRapido === 'favoritos') aplicar();
        }
        function compartilharOferta(card) {
          var d = dadosDoCard(card);
          if (d.semLink) { mostrarToast('Link da oferta em preparação'); return; }
          var texto = d.nome + ' por ' + d.porTexto + (d.off ? ' (−' + d.off.replace('% OFF', '%') + ')' : '') + ' — oferta verificada na ShopifyOferta:';
          if (navigator.share) {
            navigator.share({ title: d.nome, text: texto, url: d.link }).catch(function () {});
            return;
          }
          var completo = texto + ' ' + d.link;
          function copiado() { mostrarToast('Oferta copiada — é só colar onde quiser'); }
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(completo).then(copiado).catch(function () { mostrarToast('Não foi possível copiar agora'); });
          } else {
            var area = document.createElement('textarea');
            area.value = completo;
            area.style.position = 'fixed';
            area.style.opacity = '0';
            document.body.appendChild(area);
            area.select();
            try { document.execCommand('copy'); copiado(); } catch (e) { mostrarToast('Não foi possível copiar agora'); }
            document.body.removeChild(area);
          }
        }
        var cardAtual = null;


        /* ---------- Foto preenchendo 100% do quadro ----------
           As fotos dos cards já nascem quadradas e preenchendo
           o card (assets/card-*-v3.webp, ver CSS): produto inteiro,
           esticado até o tamanho do quadrado, sem moldura
           branca e sem corte. Nada de medir/esticar no JS —
           era essa medição que deixava alguns cards com faixa
           vazia, moldura ou produto encostando na borda.
           classificarFoto(s) fica como ponto único sem efeito
           para os chamadores (detalhe, ranking, categorias):
           o encaixe é 100% x 100% no CSS e a foto original
           do detalhe aparece inteira (object-fit: contain). */
        function classificarFoto() {}
        function classificarFotos() {}

        /* ---------- Enriquecer os cards ---------- */
        var maiorDesconto = 0;
        cards.forEach(function (card) {
          var d = dadosDoCard(card);
          card.setAttribute('data-economia', d.economia.toFixed(2));
          if (!d.semVitrine) maiorDesconto = Math.max(maiorDesconto, numero(card, 'data-off'));

          var corpo = card.querySelector('.corpo');
          var acao = card.querySelector('.acao');
          var fotoCard = card.querySelector('.foto');
          /* Selo de desconto junto ao preço, sem cobrir a foto
             (correção de conversão 15/12/2026): o selo que vinha
             sobre a foto desce para a linha do preço; se faltar,
             o JS cria ali mesmo, no formato −49%. O selo de
             cupom acompanha, no mesmo bloco de preço. */
          var precoLinhaSelo = card.querySelector('.preco-linha');
          var seloExistente = fotoCard ? fotoCard.querySelector('.selo-off') : null;
          if (precoLinhaSelo && seloExistente) {
            precoLinhaSelo.appendChild(seloExistente);
          } else if (precoLinhaSelo && d.off && !precoLinhaSelo.querySelector('.selo-off')) {
            var selo = document.createElement('span');
            selo.className = 'selo-off';
            selo.textContent = '−' + d.off.replace('% OFF', '%');
            precoLinhaSelo.appendChild(selo);
          }
          var seloCupomFoto = fotoCard ? fotoCard.querySelector('.selo-cupom') : null;
          if (precoLinhaSelo && seloCupomFoto) {
            precoLinhaSelo.appendChild(seloCupomFoto);
          }
          /* Percentual do selo e o do menor preco: quando o
             desconto cheio e so no Pix, o selo diz isso junto
             ao preco em outros meios (nada de -20% colado num
             preco que e -15%). */
          var seloOffCard = precoLinhaSelo ? precoLinhaSelo.querySelector('.selo-off') : null;
          if (seloOffCard && d.menorNoPix && !d.pixPrincipal &&
              seloOffCard.textContent.indexOf('no Pix') === -1) {
            seloOffCard.textContent = seloOffCard.textContent.trim() + ' no Pix';
          }
          var nomesCat = { beleza: 'Beleza', cabelo: 'Cabelo', cozinha: 'Cozinha', casa: 'Casa' };
          var tituloEl = card.querySelector('h3');
          if (tituloEl && nomesCat[d.categoria] && !card.querySelector('.cat-label')) {
            var rotulo = document.createElement('p');
            rotulo.className = 'cat-label';
            rotulo.textContent = nomesCat[d.categoria];
            tituloEl.parentNode.insertBefore(rotulo, tituloEl);
          }
          var precoLinha = card.querySelector('.preco-linha');
          if (precoLinha && !card.querySelector('.de-linha')) {
            var deLinha = document.createElement('div');
            deLinha.className = 'de-linha';
            if (d.deTexto) deLinha.innerHTML = 'de <s>' + d.deTexto + '</s> por';
            else deLinha.setAttribute('aria-hidden', 'true');
            precoLinha.parentNode.insertBefore(deLinha, precoLinha);
          }
          Array.prototype.forEach.call(card.querySelectorAll('.pix'), function (cond) {
            var t = cond.textContent;
            /* Ordem do card (15/12/2026): foto, nome, de/por,
               Pix e botão colado. Só a linha do Pix (e o preço
               com cupom) fica no bloco de preço; as demais
               condições descem para depois do botão. */
            if (t.indexOf('no Pix') !== -1 || cond.classList.contains('cupom-card-preco') ||
                cond.classList.contains('pix-preco')) {
              cond.classList.add('pix-preco');
            } else {
              cond.classList.add('cond-extra');
            }
            if (t.indexOf('no Pix') !== -1 || t.indexOf('Frete grátis') !== -1) {
              cond.classList.add('pix-box');
              if (t.indexOf('Frete grátis') !== -1) cond.classList.add('frete-box');
              cond.insertAdjacentHTML('afterbegin',
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4.5 13.5H11L9.5 22 19 9.5h-6.5z"/></svg>');
            }
          });
          if (!card.querySelector('.preco-conferido')) {
            var conferidoEl = document.createElement('p');
            conferidoEl.className = 'preco-conferido';
            conferidoEl.textContent = textoConferencia(card.getAttribute('data-produto'));
            var precoLinhaConf = card.querySelector('.preco-linha');
            if (precoLinhaConf) precoLinhaConf.insertAdjacentElement('afterend', conferidoEl);
          }
          var aval = card.querySelector('.avaliacao');
          if (aval && d.nota) {
            aval.insertAdjacentHTML('afterbegin', estrelas(d.nota));
            var svgAntigo = aval.querySelector(':scope > svg');
            if (svgAntigo) svgAntigo.remove();
          }
          if (acao) {
            var btnOferta = acao.querySelector('.btn');
            /* Fato real já escrito no card (entrega antes do Natal ou
               frete grátis) desce para logo abaixo do botão de compra,
               como microcopy de reassurance. Nada é inventado: o nó é
               movido, mantendo a classe .pix para o detalhe ler igual. */
            var fatoCta = null;
            Array.prototype.forEach.call(card.querySelectorAll('.corpo > .pix'), function (cond) {
              if (!fatoCta && /antes do Natal|Frete grátis/i.test(cond.textContent)) fatoCta = cond;
            });
            if (fatoCta && btnOferta) {
              fatoCta.classList.add('cta-microcopy');
              btnOferta.insertAdjacentElement('afterend', fatoCta);
            }
            /* Microtexto do botao (15/12/2026): nomeia a loja
               parceira real deste produto pelo link dele; no
               Mercado Livre, mantem a instrucao da tela
               intermediaria ("Ir para produto") antes do clique. */
            if (btnOferta && card.getAttribute('data-sem-link') !== '1') {
              var irProduto = document.createElement('p');
              irProduto.className = 'ir-produto btn-micro';
              irProduto.textContent = microtextoBotao(btnOferta.getAttribute('href'), card.getAttribute('data-micro-generico') === '1');
              btnOferta.insertAdjacentElement('beforebegin', irProduto);
            }
            var btnDet = document.createElement('button');
            btnDet.type = 'button';
            btnDet.className = 'btn-detalhes';
            btnDet.textContent = 'Ver detalhes';
            btnDet.addEventListener('click', function () { abrirDetalhe(card, btnDet); });
            acao.appendChild(btnDet);
          }
          var extraCard = detalheDe(card);
          var tituloCard = card.querySelector('h3');
          if (tituloCard) {
            var res = document.createElement('p');
            res.className = 'resumo';
            if (extraCard && extraCard.resumo) res.textContent = extraCard.resumo;
            else res.setAttribute('aria-hidden', 'true');
            tituloCard.insertAdjacentElement('afterend', res);
          }
          var foto = card.querySelector('.foto');
          var titulo = card.querySelector('h3');
          if (fotoCard) {
            var acoesFoto = document.createElement('div');
            acoesFoto.className = 'card-acoes-foto';
            acoesFoto.innerHTML =
              '<button type="button" class="icone-foto icone-fav" aria-label="Favoritar esta oferta" aria-pressed="false">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.7C6.4 16.9 3 13.6 3 9.9 3 7.2 5 5 7.6 5c1.7 0 3.4.9 4.4 2.4C13 5.9 14.7 5 16.4 5 19 5 21 7.2 21 9.9c0 3.7-3.4 7-9 10.8z"/></svg></button>' +
              '<button type="button" class="icone-foto icone-share" aria-label="Compartilhar esta oferta">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="12" r="2.6"/><circle cx="17.5" cy="5.5" r="2.6"/><circle cx="17.5" cy="18.5" r="2.6"/><path d="m8.4 10.8 6.7-4M8.4 13.2l6.7 4"/></svg></button>';
            /* Fora da foto: coração/compartilhar na linha da
               categoria, em fluxo — rótulo à esquerda, botões à
               direita, sem sobrepor texto nem produto. */
            var rotuloCat = corpo ? corpo.querySelector('.cat-label') : null;
            if (corpo && rotuloCat) {
              var corpoTopo = document.createElement('div');
              corpoTopo.className = 'corpo-topo';
              rotuloCat.parentNode.insertBefore(corpoTopo, rotuloCat);
              corpoTopo.appendChild(rotuloCat);
              corpoTopo.appendChild(acoesFoto);
            } else {
              (corpo || fotoCard).appendChild(acoesFoto);
            }
            var btnFav = acoesFoto.querySelector('.icone-fav');
            var btnShare = acoesFoto.querySelector('.icone-share');
            btnFav.addEventListener('click', function (ev) { ev.stopPropagation(); alternarFav(card, btnFav); });
            btnShare.addEventListener('click', function (ev) { ev.stopPropagation(); compartilharOferta(card); });
            var imgCard = fotoCard.querySelector('img');
            if (imgCard) classificarFoto(imgCard, fotoCard);
            if (imgCard) {
              imgCard.setAttribute('decoding', 'async');
              if (imgCard.complete && imgCard.naturalWidth) fotoCard.classList.add('carregou');
              else imgCard.addEventListener('load', function () { fotoCard.classList.add('carregou'); });
            } else {
              fotoCard.classList.add('carregou');
            }
          }
          /* Foto clicável e acessível: botão sobre a foto abre os
             detalhes, como o botão "Ver detalhes". Favoritar e
             compartilhar ficam acima dele e param a propagação. */
          if (fotoCard) {
            var btnFoto = document.createElement('button');
            btnFoto.type = 'button';
            btnFoto.className = 'foto-abrir';
            btnFoto.setAttribute('aria-label', 'Ver detalhes de ' + d.nome);
            btnFoto.addEventListener('click', function (ev) {
              ev.stopPropagation();
              abrirDetalhe(card, btnFoto);
            });
            fotoCard.appendChild(btnFoto);
          }
          /* Título e preço clicáveis de forma explícita: abrem a
             página de detalhe (nunca o link de afiliado — a saída
             é só pelo botão de compra, para a medição ficar
             limpa). Foto já abre pelo botão sobre ela. */
          [titulo, precoLinha, card.querySelector('.de-linha'),
           card.querySelector('.pix-preco')].forEach(function (elClicavel) {
            if (!elClicavel) return;
            elClicavel.classList.add('abre-detalhe');
            elClicavel.setAttribute('tabindex', '0');
            elClicavel.setAttribute('role', 'button');
            elClicavel.setAttribute('aria-label', 'Ver detalhes de ' + d.nome);
            elClicavel.addEventListener('click', function (ev) {
              ev.stopPropagation();
              abrirDetalhe(card, elClicavel);
            });
            elClicavel.addEventListener('keydown', function (ev) {
              if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                abrirDetalhe(card, elClicavel);
              }
            });
          });
          /* Card inteiro clicável (foto, nome, preço): abre o detalhe.
             Cliques em botões/links internos (favorito, compartilhar,
             Ver detalhes, botão de compra) não disparam esta abertura. */
          card.addEventListener('click', function (ev) {
            if (ev.target.closest && ev.target.closest('a, button')) return;
            abrirDetalhe(card, card.querySelector('.btn-detalhes') || foto || titulo);
          });
        });

        var statOfertas = document.getElementById('stat-ofertas');
        var statDesconto = document.getElementById('stat-desconto');
        if (statOfertas) statOfertas.textContent = cards.length;
        if (statDesconto && maiorDesconto) statDesconto.textContent = '−' + maiorDesconto + '%';
        /* Marca, painel e ticker mostram o maior desconto REAL dos
           cards (nada de texto fixo): mudou a seleção, muda o valor. */
        if (maiorDesconto) {
          Array.prototype.forEach.call(document.querySelectorAll('[data-maior-desconto]'), function (el) {
            el.textContent = '−' + maiorDesconto + '%';
          });
        }
        /* Contadores gerados da lista de produtos, em um so
           lugar (revisao Claude 15/12/2026): total, quantidade
           por categoria e maior economia saem dos cards reais;
           nenhum numero digitado a mao em outro ponto. */
        var maiorEconomia = cards.filter(function (c) { return c.getAttribute('data-sem-vitrine') !== '1'; })
          .reduce(function (m, c) { return Math.max(m, numero(c, 'data-economia')); }, 0);
        Array.prototype.forEach.call(document.querySelectorAll('[data-total-ofertas]'), function (el) {
          el.textContent = cards.length;
        });
        Array.prototype.forEach.call(document.querySelectorAll('[data-maior-economia]'), function (el) {
          el.textContent = maiorEconomia > 0 ? reais(maiorEconomia) : '—';
        });
        Array.prototype.forEach.call(document.querySelectorAll('[data-qtd-cat]'), function (el) {
          var catQ = el.getAttribute('data-qtd-cat');
          el.textContent = catQ === 'todos' ? cards.length
            : cards.filter(function (c) { return c.getAttribute('data-cat') === catQ; }).length;
        });
        Array.prototype.forEach.call(document.querySelectorAll('[data-qtd-cat-texto]'), function (el) {
          var catT = el.getAttribute('data-qtd-cat-texto');
          var qtdT = cards.filter(function (c) { return c.getAttribute('data-cat') === catT; }).length;
          el.textContent = qtdT + (qtdT === 1 ? ' oferta' : ' ofertas');
        });
        /* Selo de cada categoria recalculado dos cards reais:
           Beleza, Cabelo, Cozinha e Casa, cada uma com o seu
           maior desconto — o destaque não é só de Beleza. */
        Array.prototype.forEach.call(document.querySelectorAll('[data-mega-off], [data-aba-off]'), function (el) {
          var cat = el.getAttribute('data-mega-off') || el.getAttribute('data-aba-off');
          var maior = cards.filter(function (c) {
              return c.getAttribute('data-cat') === cat && c.getAttribute('data-sem-vitrine') !== '1';
            }).reduce(function (m, c) { return Math.max(m, numero(c, 'data-off')); }, 0);
          if (maior > 0) el.textContent = 'até −' + Math.round(maior) + '% OFF';
          else el.style.display = 'none';
        });
        Array.prototype.forEach.call(document.querySelectorAll('.top3 button'), function (botao) {
          var chave = botao.getAttribute('data-abrir');
          for (var i = 0; i < cards.length; i++) {
            if ((cards[i].getAttribute('data-nome') || '').indexOf(chave) !== -1) {
              var offTopo = numero(cards[i], 'data-off');
              var tOff = botao.querySelector('.t-off');
              if (tOff && offTopo) tOff.textContent = '−' + offTopo + '%';
              break;
            }
          }
        });


        /* História e para quem é — nossas palavras, só a partir dos
           fatos do card (nome, conteúdo, foto e condições). */
        var HISTORIAS = {
          'kit-aromatizador-nattuaromas': ['Quarto com ar seco e sem cheiro nenhum é o tipo de detalhe que a gente só percebe quando muda. Este kit Nattuaromas junta o difusor umidificador elétrico — que solta a névoa e umidifica o ar — com 12 essências de 10ml para perfumar o ambiente do seu jeito, e o LED de 7 cores ainda vira luz ambiente na mesa de cabeceira. Com nota 4,8 em 2,7 mil avaliações e 6 mil+ vendidos, sai de R$ 98,90 por R$ 79,90 (19% OFF), com entrega estimada até 18/12/2026 — confira o prazo para o seu CEP —, garantia de 3 meses do fabricante e preço conferido em 16/12/2026. Só o cuidado honesto: as essências são de 10ml, então o aroma favorito acaba primeiro.', 'Quem quer o quarto mais aconchegante — ar umidificado, cheiro bom e luz suave na cabeceira — sem montar o kit peça por peça.'],
          'jogo-panelas-turim-tramontina-5-pecas': ['Montar a cozinha peça por peça sai caro e nunca fecha o conjunto. O Jogo de Panelas Turim Tramontina já traz as 5 peças vermelhas antiaderentes Starflon Max — caçarola, panela, frigideira, fervedor e colher — nos tamanhos Ø16, Ø18 e Ø20 cm, e nas avaliações recentes quem comprou destaca que \u201cnão gruda nada\u201d e que a limpeza é fácil. Com nota 4,8 em 456 avaliações e +1.000 vendidos, sai de R$ 349,90 por R$ 179,99 no Pix (48% OFF), ou R$ 189,99 em outros meios, parcelamento com juros: até 18x com cartão Mercado Pago ou até 12x nos demais cartões — valor da parcela e total na página da oferta, na loja oficial Super Depo, com entrega grátis nesta oferta — confira o prazo para o seu CEP na página da oferta, preço conferido em 16/12/2026. Só o cuidado honesto: são tamanhos compactos, para quem mora sozinho, casal ou família pequena.', 'Quem mora sozinho, casal ou família pequena e quer o conjunto de panelas antiaderentes completo — sem comprar peça por peça.'],
          'serum-medicube-deep-vita-c': ['Vitamina C é o passo que muita gente quer na rotina, mas sérum comum nem sempre entra fácil no dia a dia. O Medicube Deep Vita C Capsule aposta nas cápsulas amarelas dentro do frasco conta-gotas de 30 ml, com Vitamin Water 77% e niacinamida 5% declarados no rótulo — poucas gotas e a etapa de luminosidade está feita. Com nota 4,9 em 162 avaliações e +1.000 vendidos, sai de R$ 159,90 por R$ 100,33 no Pix (37% OFF), ou R$ 110,33 em outros meios, chegando antes do Natal — confira o prazo para o seu CEP, preço conferido em 16/12/2026. Só o cuidado honesto: sérum pede constância, o resultado vem com o uso contínuo.', 'Quem quer vitamina C na rotina de skincare, com niacinamida junto, num frasco de 30 ml que chega antes do Natal — confira o prazo para o seu CEP.'],
          'kit-cronograma-biofios-daycare': ['Cabelo pós-química fica frágil e pede cuidado em etapas — e é exatamente isso que o cronograma capilar organiza. Este kit Biofios Daycare já traz as 3 máscaras de 250g: hidratação, nutrição e reconstrução, para alternar semana a semana sem montar a rotina pote por pote. Vendido na loja oficial Biofios, com nota 4,9 em 411 opiniões e +1.000 vendidos, sai de R$ 119,90 por R$ 87,11 no Pix (27% OFF), ou R$ 97,11 em outros meios, chegando antes do Natal — confira o prazo para o seu CEP, preço conferido em 16/12/2026. Só o cuidado honesto: cronograma é constância, o resultado vem com o uso contínuo.', 'Quem tem cabelo pós-química ou frágil e quer o cronograma completo — hidratação, nutrição e reconstrução — num kit só.'],
          'mixer-elgin-lunar-3-em-1': ['Cozinha pequena não combina com três aparelhos disputando a bancada — e é aí que o Mixer Elgin Lunar 3 em 1 resolve: o mesmo corpo vira mixer para sopas e vitaminas, batedor para claras e chantilly e processador para picar e triturar. São 600W Power Inox, com haste em inox que vai direto na panela, nota 4,9 em 6,1 mil avaliações, 10 mil+ vendidos e garantia do fabricante de 12 meses. Sai de R$ 189,00 por R$ 114,00 no Pix (39% OFF), ou R$ 119,99 em outros meios, em 12x de R$ 11,64 com juros (total R$ 139,68), preço conferido em 17/12/2026. Frete grátis com cupom Shopee: compras acima de R$ 10, em fretes de até R$ 20 (acima de R$ 80, até R$ 30), válido até 31/12/2026. Sem o cupom, o frete é cobrado. Confira o valor para o seu CEP na página do produto. Exibido na página do produto. Só o cuidado de sempre: escolha a voltagem certa, 127 V ou 220 V, antes de finalizar.', 'Quem quer mixer, batedor e processador sem encher a bancada de aparelho — e sem pagar três vezes.'],
          'anthelios-fps60-sem-cor': ['Protetor solar bom é o que você passa todo dia sem pensar duas vezes — e é aí que este Anthelios FPS 60 sem cor acerta: textura sérum ultraleve que espalha e some na pele, sem deixar branco e sem brigar com a maquiagem. Por trás da leveza, ele entrega FPS 60 UVA/UVB, controle de brilho por até 16h e ativos de cuidado — ácido hialurônico, niacinamida e vitamina E — para todos os tipos de pele, inclusive oleosas e sensíveis. Com nota 4,9 em 2.887 avaliações, sai de R$ 123,90 por R$ 87,80, ou R$ 85,17 no Pix (31% OFF), com frete grátis, preço conferido em 16/12/2026. Só o cuidado honesto: pele muito oleosa pode sentir um glow ao longo do dia.', 'Quem quer proteção FPS 60 diária sem cor, sem resíduo branco e sem textura pesada — inclusive sob a maquiagem.'],
          'mascara-wella-invigo-nutri-enrich': ['Cabelo seco e com química pede nutrição de verdade — mas máscara pesada deixa o fio fino murcho, e aí ninguém usa. A Wella Invigo Nutri Enrich foi feita para esse meio-termo: textura leve que nutre sem pesar, com goji berry, ácido oleico e pantenol devolvendo maciez, brilho e maleabilidade. O pote é o profissional, de 500 ml, que rende meses de tratamento em casa. Com nota 4,9 em 1.851 avaliações, sai de R$ 251,00 por R$ 178,48 (28% OFF), em 5x de R$ 35,70 sem juros (total R$ 178,50), com frete grátis e entrega exibida entre 26 e 27 de dez, preço conferido em 16/12/2026. Só o cuidado honesto: é resultado de nutrição com uso contínuo, não milagre em 1 uso.', 'Quem tem cabelo seco ou com química e quer nutrição profunda sem pesar — inclusive fio fino.'],
          'serum-reviline-retinol-mantecorp': ['Depois dos 40, o espelho cobra o que os anos fizeram: linhas marcadas, rugas e a firmeza indo embora aos poucos. O Reviline Retinol, da Mantecorp, ataca exatamente aí — retinol e retinoato nanoencapsulados para renovar a pele, peptídeos para firmeza e elasticidade e triplo ácido hialurônico para hidratar e preencher, num frasco de 30 ml. Com nota 4,9 em 2.309 avaliações, na loja oficial, sai de R$ 259,90 por R$ 175,42 (32% OFF), em 12x de R$ 17,34 com juros (total R$ 208,08), preço conferido em 16/12/2026. O cuidado honesto: retinol pede começo devagar, 2 a 3 vezes por semana à noite, protetor solar de dia e paciência — o resultado vem semana a semana.', 'Quem tem pele madura e quer tratar linhas e rugas com retinol, começando do jeito certo.'],
          'kit-oleos-elseve-100ml': ['Frizz é o detalhe que entrega o cabelo cansado — e óleo finalizador bom é o que resolve sem pesar. Este kit traz 2 frascos de 100 ml do óleo Elseve: 2 gotinhas no comprimento e nas pontas para nutrição profunda, brilho e anti-frizz, com a fragrância nova mais leve e o mesmo efeito de sempre. Um frasco fica com você e o outro vira presente — ou reserva na bolsa. Com nota 5,0 em 26,9 mil avaliações, sai de R$ 115,12 por R$ 69,90 (39% OFF), em 12x de R$ 6,78 com juros (total R$ 81,36), preço conferido em 17/12/2026. Frete grátis com cupom em Lojas Oficiais: sem valor mínimo, em fretes de até R$ 20 (acima de R$ 80, até R$ 30), válido até 31/12/2026. Sem o cupom, o frete é cobrado. Confira o valor para o seu CEP na página do produto.', 'Quem quer controlar o frizz e nutrir o cabelo sem pesar — e ainda garantir um frasco de presente ou de reserva.'],
          'kit-kiss-me-rosa-marcante-eudora': ['Presente de Natal bom é o que já vem pronto — e este kit Eudora Kiss Me Rosa Marcante é exatamente isso: desodorante colônia 50 ml e loção perfumada corporal 100 ml combinando, dentro da caixa dourada de Natal. O cheirinho doce de rosas é daqueles que acompanham a ceia e as fotos de fim de ano sem anunciar a sua chegada de longe, e a loção deixa a pele cheirosa e macia depois do banho. Com nota 4,9 em 442 avaliações, sai por R$ 104,99, em 12x de R$ 10,38 com juros (total R$ 124,56). Só o cuidado de sempre: é colônia splash, de fixação leve — reaplique ao longo do dia.', 'Quem quer um presente feminino pronto e bonito para o Natal — ou um cheirinho doce de rosas para as festas de fim de ano.'],
          'kit-cobre-leito-casal': ['Cama arrumada muda o quarto inteiro — e este kit resolve isso numa compra só: cobre-leito casal matelado dupla face de 2,20 m x 2,40 m com 2 porta-travesseiros com aba, em micropercal 400 fios de toque macio que não precisa passar. Como é dupla face, são 2 visuais numa peça só, e as 7 cores (Avela, Branco, Cinza, Marinho, Palha, Rosa e Verde) facilitam combinar com o quarto. Com nota 4,9 em 295 avaliações, sai de R$ 176,77 por R$ 129,90 no Pix (26% OFF), ou R$ 139,90 em outros métodos, com entrega antes do Natal — confira o prazo para o seu CEP, devolução grátis em 30 dias e Compra Garantida. Só o cuidado de sempre: é 100% poliéster (não é algodão) e vale conferir a medida da cama antes de fechar.', 'Quem quer renovar a cama de casal com um kit completo e combinando, fácil de lavar e sem precisar passar.'],
          'kit-prato-raso-tramontina-churrasco': ['Churrasco bom merece prato à altura da carne — e é isso que este kit da Tramontina entrega: 6 pratos rasos de porcelana de 28 cm com as estampas STEAK, BBQ e CHURRASCO, serviço completo para 6 pessoas na mesa. A porcelana tem porosidade próxima de zero, então não absorve resíduo e fica mais higiênica, e ainda vai ao micro-ondas e à lava-louças sem drama. Com nota 4,9 em 226 opiniões e garantia de fábrica de 90 dias, sai de R$ 164,43 por R$ 151,58 (7% OFF), em 12x de R$ 14,87 com juros (total R$ 178,44) — R$ 25,26 por prato. Só dois cuidados: nada de forno ou chama direta, e a cor pode parecer um pouco mais clara ao vivo que na foto.', 'Quem faz churrasco em casa e quer servir 6 pessoas com prato bonito, resistente e fácil de lavar.'],
          'colonia-floratta-flores-secretas': ['Perfume floral bom é o que acompanha o dia sem anunciar a sua chegada de longe: a Floratta Flores Secretas, floral frutal de 75 ml do O Boticário, foi feita para o dia a dia, o lazer e encontros — leve, romântica e fácil de usar. Com nota 4,9 em 372 opiniões, sai de R$ 159,97 por R$ 109,97 no Pix (31% OFF), ou R$ 119,97 em outros meios (preço conferido em 16/12/2026) e chega antes do Natal (confira o prazo para o seu CEP): presente bonito e seguro, ou o perfume novo para as festas. Para o cheiro durar mais, borrife nos pontos de pulso e não esfregue.', 'Quem gosta de perfume floral leve para o dia a dia — ou quer um presente feminino bonito e seguro para o Natal.'],
          'kit-brae-stages-hydration': ['Cabelo seco e ressecado pede rotina, não produto solto: este kit Braé Stages Hydration junta shampoo e condicionador de 250ml com a máscara de 200g, cobrindo a lavagem, o condicionamento e o tratamento intensivo sem comprar item por item. Com nota 4,9 em 2.155 opiniões, sai de R$ 99,90 por R$ 89,90 no Pix (10% OFF), ou R$ 99,90 em outros meios, em 3x de R$ 33,30 sem juros (total R$ 99,90), com entrega grátis nesta oferta — confira o prazo para o seu CEP: serve para recuperar o cabelo nas festas ou para presentear quem vive reclamando de ressecamento.', 'Quem tem cabelo seco e ressecado e quer a rotina completa de hidratação num kit só.'],
          'kit-duo-protetor-solar-ps01-fps60': ['Protetor solar só funciona se estiver à mão na hora de reaplicar — e é aí que o kit duo resolve: duas unidades de 40 ml do PS-01 FPS 60, uma na bancada e outra na bolsa. A textura fluida, de toque seco e antioleosidade, com 5% de niacinamida, foi feita para quem tem pele oleosa e costuma fugir de protetor pesado. Com nota 4,9 em 27,4 mil avaliações, sai por R$ 82,08 no Pix, ou R$ 86,39 em outros métodos, preço conferido em 16/12/2026.', 'Quem usa protetor facial todo dia, tem pele oleosa e quer uma unidade reserva sempre na bolsa.'],
          'faqueiro-laguna-36-pecas': ['Faqueiro completo é o que separa a mesa improvisada da mesa posta: com 36 peças em aço inox brilhante, este Laguna cobre 6 lugares do churrasco ao café — facas para churrasco, garfos de mesa e de torta, colheres de mesa, de chá e de café. Pode ir à lava-louças, tem garantia de fábrica de 90 dias e nota 4,9 em 6.500 opiniões. Hoje, de R$ 228,90 por R$ 167,00 no Pix (27% OFF), ou R$ 177,00 em outros meios, em 5x de R$ 35,40 sem juros (total R$ 177,00).', 'Quem recebe em casa ou quer trocar o jogo de talheres por um completo, para 6 lugares.'],
          'kit-boticario-deleite': ['Presente de Natal bom é o que já vem pronto: caixa bonita, itens que combinam entre si e zero risco de errar a fragrância. O kit Cuide-se Bem Deleite junta body splash, loção hidratante, sabonete e creme para mãos numa caixa presenteável — você só entrega. Com nota 4,9 em 564 opiniões, sai de R$ 239,99 por R$ 125,78 no Pix (47% OFF), ou R$ 135,78 em outros meios, com entrega grátis nesta oferta, antes do Natal — confira o prazo para o seu CEP na página da oferta: é o presente resolvido sem fila de shopping.', 'Quem quer um presente de Natal pronto, bonito e seguro — sem montar kit peça por peça.'],
          'perfume-nautica-voyage': ['Perfume bom para presentear é o que não erra: fragrância fresca, frasco grande e marca conhecida. O Nautica Voyage de 100 ml entra exatamente aí — leve para o dia a dia, dura meses na prateleira e, nesta oferta, sai de R$ 219,99 por R$ 111,87, ou R$ 98,45 no Pix (55% OFF), vendido pela loja oficial Nautica. Para o Natal, é o presente masculino seguro: bonito, original e sem exagero.', 'Quem quer um perfume fresco para o dia a dia — ou um presente masculino seguro para o Natal.'],
          'cicaplast-b5': ['Todo mundo tem aquele produto que salva a pele nos dias ruins: área ressecada, sensibilizada, pedindo socorro. O Creme Multirreparador Cicaplast Baume B5+ é esse coringa em tubo de 40 ml — pequeno o bastante para morar na bolsa e aparecer exatamente quando a pele pede. Com nota 4,9 em 195.341 opiniões, sai de R$ 109,90 por R$ 71,09 no Pix (35% OFF), na loja oficial e chegando antes do Natal — confira o prazo para o seu CEP. Não é hidratante de rotina inteira; é o reparador de plantão — e, como a textura é mais densa, em pele muito oleosa vale usar camada fina.', 'Quem quer um creme multirreparador compacto para áreas ressecadas e sensibilizadas.'],
          'serum-vitamina-c12': ['Vitamina C virou o passo queridinho do skincare, mas pele oleosa costuma fugir de sérum pesado. Esta versão Oil Control da linha Pure Vitamin C12 foi feita justamente para esse público, em frasco conta-gotas de 15 ml: poucas gotas, dosagem sob controle e foco em antioleosidade. Nesta oferta, sai de R$ 235,90 por R$ 188,00, ou R$ 159,80 no Pix (32% OFF), em 6x de R$ 31,33 sem juros (total R$ 187,98), preço conferido em 16/12/2026.', 'Quem tem pele oleosa e quer incluir vitamina C na rotina sem sensação pesada.'],
          'cetaphil-1l': ['Um litro de hidratante muda a lógica da compra: em vez de repor todo mês, você resolve corpo e rosto por meses — ou divide com a família inteira. A loção Cetaphil de 1 L, com hidratação 48h indicada no produto e pump dosador, está hoje de R$ 205,90 por R$ 109,90 (46% OFF), em 4x de R$ 27,48 sem juros (total R$ 109,92) e com frete grátis, com nota 4,9 em 12.887 opiniões. É o frasco que fica no banheiro trabalhando em silêncio.', 'Famílias e quem usa hidratante todos os dias e quer pagar menos por mililitro.'],
          'kit-principia': ['Montar rotina de skincare peça por peça é onde muita gente desiste — ou compra errado. Este kit da Principia já vem fechado para pele sensível: gel de limpeza, protetor solar FPS 60 e creme hidratante, 440 ml no total. Você abre a caixa e a rotina está pronta, sem precisar pesquisar combinação. Nesta oferta, de R$ 137,00 por R$ 98,14 (28% OFF), em 12x de R$ 9,67 com juros (total R$ 116,04), com nota 4,9 em 32.125 opiniões, frete grátis e entrega entre sábado (19/12) e segunda (21/12) grátis — confira o prazo para o seu CEP.', 'Quem tem pele sensível e quer a rotina completa pronta, sem montar peça por peça.'],
          'anthelios-fps80': ['Protetor solar bom é o que você usa todo dia — e para pele oleosa, textura importa tanto quanto o FPS. O Anthelios FPS 80 entrega proteção bem acima do comum, em tubo facial de 40 g pensado para antioleosidade. Nesta oferta, um protetor de marca premium aparece abaixo de R$ 85.', 'Quem tem pele oleosa e quer proteção facial alta para o dia a dia.'],
          'kit-neutrogena-fps70': ['Na praia, o erro clássico é passar o protetor do rosto no corpo inteiro — ou o contrário. Este kit Neutrogena separa as coisas: 200 ml para o corpo e 40 g para o rosto, os dois com FPS 70. Um kit só cobre a família no sol, com nota 4,9 em 1.688 opiniões, de R$ 110,09 por R$ 101,00 (8% OFF), ou R$ 97,00 com o cupom de 5% OFF aplicado (11% OFF com cupom), em 12x de R$ 9,55 com juros (total R$ 114,60).', 'Quem quer proteção FPS 70 para corpo e rosto no mesmo kit, para praia e dia a dia.'],
          'mascara-borabella-pra-tudo': ['Cronograma capilar costuma pedir três potes diferentes na prateleira; a Borabella Pra Tudo junta hidratação, reparação e nutrição num pote só de 1 kg — o tipo de compra que resolve o tratamento por meses. Nesta oferta, sai de R$ 121,90 por R$ 111,90 no Pix (8% OFF), ou R$ 121,90 em 4x de R$ 30,48 sem juros (total R$ 121,92), com nota 4,8 em 3.087 opiniões. Para quem quer cuidar do cabelo em casa sem montar a rotina peça por peça, é o pote que fica no box trabalhando.', 'Quem segue (ou quer começar) cronograma capilar e prefere um pote grande só, sem comprar três máscaras separadas.'],
          'vichy-dercos-refil': ['Quem trata caspa sabe: o shampoo acaba, mas o frasco continua perfeito. O refil Dercos DS de 200 g da Vichy corta o custo da reposição e ainda gera menos plástico — você despeja no frasco que já tem e segue o tratamento. É a compra inteligente de quem já usa a linha.', 'Quem já usa Dercos e quer repor o tratamento pagando menos, sem frasco novo.'],
          'secador-taiff-style': ['Secador profissional é outro ritmo de secagem: 2.000 W e bico concentrador para direcionar o ar onde a escova está. O Taiff Style é um clássico de salão, aqui na versão prata 220 V, com nota 4,9 em 4,2 mil avaliações e preço menor no Pix. Só confira a voltagem da sua casa antes.', 'Quem faz escova em casa e quer potência de salão — com rede 220 V.'],
          'prancha-gama-eleganza-plus': ['Prancha para o dia a dia tem que ser simples: ligou, alisou, saiu. A GA.MA Italy Eleganza Plus é esse clássico direto ao ponto — e nesta oferta sai de R$ 144,13 por R$ 89,36, ou R$ 79,36 no Pix (44% OFF), com entrega grátis nesta oferta, antes do Natal — confira o prazo para o seu CEP na página da oferta. Nota 4,9 em 63 opiniões. Só o cuidado de sempre: protetor térmico antes de pranchar e confira a voltagem na página da oferta.', 'Quem alisa em casa no dia a dia e quer uma prancha de marca conhecida pagando pouco — e recebendo em casa.'],
          'prancha-mondial-p20': ['Prancha boa é a que acompanha a sua rotina sem exigir tomada certa: a Mondial Golden Rose P-20 é bivolt, então funciona em casa e não te deixa na mão em viagem. Nesta oferta ela sai de R$ 199,00 por R$ 88,94 no Pix (55% OFF), ou R$ 98,94 em outros meios, parcelamento com juros: até 18x com cartão Mercado Pago ou até 12x nos demais cartões — valor da parcela e total na página da oferta — chegará sábado (19/12) grátis · confira o prazo para o seu CEP; escolha a voltagem 127V/220V antes de finalizar, e o acabamento rosé gold ainda fica bonito na bancada.', 'Quem alisa em casa, viaja e quer uma prancha bivolt sem se preocupar com a voltagem.'],
          'kit-sos-cachos-kids': ['Cacho de criança pede produto feito para criança — e uma rotina que os pais consigam manter. O kit SOS Cachos Kids traz cinco itens de hidratação, do shampoo ao ativador de cachos, com nota 4,9 em 34,9 mil avaliações. É o tipo de kit que resolve o banho e a finalização de uma vez.', 'Pais de crianças cacheadas que querem a rotina de hidratação completa.'],
          'kit-amend-essenciais': ['Cronograma capilar parece complicado até você ter as três máscaras na mão: hidratação, nutrição e reconstrução, 250 ml cada. O kit Amend Essenciais entrega 750 ml de tratamento — meses de rotina — com 49% OFF: de R$ 230,73 por R$ 116,30 — economia de R$ 114,43.', 'Quem segue (ou quer começar) cronograma capilar e quer as três etapas juntas.'],
          'liquidificador-mondial-l99': ['Liquidificador é o eletro que mais trabalha na cozinha brasileira: suco de manhã, vitamina à tarde, molho no jantar. O Mondial Turbo Power L-99 FB entra nessa rotina de R$ 172,90 por R$ 100,64 (41% OFF) — o tipo de reposição que não pode esperar a promoção perfeita aparecer.', 'Quem usa liquidificador todo dia e quer repor ou equipar a cozinha gastando pouco.'],
          'jogo-talheres-jumbo-tramontina': ['Churrasco bom pede talher à altura da carne: lâmina em aço inox para cortar sem esforço e cabo firme na mão. Este jogo Jumbo da Tramontina traz 12 peças com cabos de madeira Polywood vermelhos — presença na mesa e na foto do churrasco — vendido pela loja oficial, com nota 4,9 em 9.962 opiniões e garantia de 5 anos. Hoje sai de R$ 181,34 por R$ 135,15 no Pix (25% OFF), ou R$ 145,15 em outros meios, com entrega grátis nesta oferta (confira o prazo para o seu CEP): serve para a ceia, para o churrasco de fim de ano e como presente para quem vive na grelha.', 'Quem faz churrasco em casa, vai receber no Natal ou quer presentear um churrasqueiro.'],
          'faqueiro-laguna-tramontina': ['Talher bom é investimento silencioso: aço inox que atravessa anos de almoço de domingo sem perder o brilho. O faqueiro Laguna da Tramontina traz 24 peças numa caixa só, com nota 4,9 em 1.014 opiniões, de R$ 147,14 por R$ 137,14 no Pix (6% OFF), ou R$ 147,14 em outros meios — para o dia a dia e para receber sem passar vergonha.', 'Quem quer um jogo de talheres completo e durável, para uso diário e visitas.'],
          'toalha-premier-habitat': ['Banheiro arrumado começa no jogo de toalhas combinando: 2 de banho e 2 de rosto da linha Premier Habitat, na mesma cor e padrão da foto oficial. Sai de R$ 124,90 por R$ 74,90 (40% OFF), em 12x de R$ 7,27 com juros (total R$ 87,24) — e é a troca simples que muda a cara do banheiro — só confira as medidas na loja.', 'Quem quer renovar o banheiro com um jogo combinando, sem gastar muito.']
        };

        /* ---------- Modal de detalhe ---------- */
        var fundo = document.getElementById('detalhe-fundo');
        var caixa = document.getElementById('detalhe');
        var detCorpo = document.getElementById('det-corpo');
        var detRodape = document.getElementById('det-rodape');
        var detCat = document.getElementById('det-cat');
        var ultimoFoco = null;
        var reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        function escapar(s) {
          return (s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
        }

        /* Galeria: só fotos reais de quadro inteiro (principal,
           outros ângulos e demonstração oficial), exibidas por
           completo com object-fit: contain, sem corte e sem
           montagem/infográfico com cara de print. O benefício vai
           na legenda abaixo da foto, fora da imagem. Foto com o
           produto cortado, colagem ou recorte parcial não entra.
           Cada foto vai embutida como data URI base64 para a
           exportação em arquivo único ficar autossuficiente;
           nome guarda o nome lógico do arquivo — mesma foto,
           mesma chave e mesma ordem, só muda a origem. */
        var GALERIAS = {
          'anthelios-fps60-sem-cor': [{ src: 'img/8d1a5529d858.webp', nome: 'anthelios-fps60-sem-cor-foto2.webp', rotulo: 'Textura sérum ultraleve — espalha e some na pele, sem deixar branco' }, { src: 'img/734fbde09404.webp', nome: 'anthelios-fps60-sem-cor-foto3.webp', rotulo: 'Testado em todos os fototipos — sem cor, sem resíduo branco' }, { src: 'img/583f9bbcec59.webp', nome: 'anthelios-fps60-sem-cor-foto4.webp', rotulo: 'Frasco de 45 ml para o dia a dia — cabe na bolsa e na necessaire' }, { src: 'img/6abe9d3d85c2.webp', nome: 'anthelios-fps60-sem-cor-foto5.webp', rotulo: 'Controle de brilho e ação antioxidante por até 16h' }],
          'mascara-wella-invigo-nutri-enrich': [{ src: 'img/9017eb03d008.webp', nome: 'mascara-wella-invigo-nutri-enrich-foto2.webp', rotulo: 'pote aberto: a textura cremosa da máscara' }, { src: 'img/7140fe8b59e7.webp', nome: 'mascara-wella-invigo-nutri-enrich-demo1.webp', rotulo: 'pote de 500 ml na mão — tamanho profissional que rende meses' }, { src: 'img/bf00c90a45a4.webp', nome: 'mascara-wella-invigo-nutri-enrich-foto3.webp', rotulo: 'com goji berry — nutrição profunda sem pesar' }],
          'serum-reviline-retinol-mantecorp': [{ src: 'img/7d1af4dba73b.webp', nome: 'reviline-retinol-foto2.webp', rotulo: 'frasco de 30 ml em fundo branco' }, { src: 'img/e932c42c88d2.webp', nome: 'reviline-retinol-demo1.webp', rotulo: 'aplicação do sérum na pele' }, { src: 'img/107538645f9b.webp', nome: 'reviline-retinol-demo2.webp', rotulo: 'retinol nanoencapsulado, triplo hialurônico e peptídeos' }],
          'kit-oleos-elseve-100ml': [{ src: 'img/fcc264799b6f.webp', nome: 'kit-oleos-elseve-demo1.webp', rotulo: 'Nutrição e maciez nos cachos — brilho sem pesar' }, { src: 'img/7896a6b6ca7e.webp', nome: 'kit-oleos-elseve-demo2.webp', rotulo: 'Multifuncional: cabelo seco ou úmido, umectação, day after e junto à máscara' }],
          'kit-utensilios-lumai-miami': [{ src: 'img/c958b5d2466f.webp', nome: 'kit-utensilios-lumai-miami-foto2.webp', rotulo: 'O kit em uso na cozinha — silicone que não risca o antiaderente' }, { src: 'img/3b858216fb99.webp', nome: 'kit-utensilios-lumai-miami-foto3.webp', rotulo: 'Detalhe das peças de silicone maciço livre de BPA' }, { src: 'img/ddcd22146f2e.webp', nome: 'kit-utensilios-lumai-miami-foto4.webp', rotulo: 'Kit completo: as 10 peças com as medidas de cada uma' }, { src: 'img/534bae8f5223.webp', nome: 'kit-utensilios-lumai-miami-foto5.webp', rotulo: 'Na panela quente: resiste até 260°C' }],
          'kit-kiss-me-rosa-marcante-eudora': [{ src: 'img/7da9a38cceef.webp', nome: 'kit-kiss-me-rosa-marcante-eudora-foto2.webp', rotulo: 'Kit em outro ângulo — caixa de Natal pronta para entregar, sem embrulhar' }, { src: 'img/56cd98c31d9c.webp', nome: 'kit-kiss-me-rosa-marcante-eudora-foto3.webp', rotulo: 'Caixa de presente dourada, pronta para entregar no Natal' }],
          'kit-cobre-leito-casal': [{ src: 'img/7dc5102b31ad.webp', nome: 'kit-cobre-leito-casal-foto2.webp', rotulo: 'Cama montada, vista frontal — dupla face: 2 visuais numa peça só' }, { src: 'img/48f372ada8da.webp', nome: 'kit-cobre-leito-casal-foto3.webp', rotulo: 'Porta-travesseiros com aba de 50 x 70 cm, acabamento caprichado' }, { src: 'img/c57ee146f837.webp', nome: 'kit-cobre-leito-casal-foto4.webp', rotulo: 'Textura matelada do micropercal 400 fios — toque macio, não precisa passar' }],
          'kit-prato-raso-tramontina-churrasco': [{ src: 'img/925673d6e2b8.webp', nome: 'kit-prato-raso-tramontina-churrasco-foto2.webp', rotulo: 'Na mesa posta do churrasco — serviço para 6 pessoas' }, { src: 'img/6e75712d5640.webp', nome: 'kit-prato-raso-tramontina-churrasco-foto3.webp', rotulo: 'Prato STEAK de 28 cm — porcelana que vai ao micro-ondas e à lava-louças' }],
          'colonia-floratta-flores-secretas': [{ src: 'img/1ad7f066ec8e.webp', nome: 'colonia-floratta-flores-secretas-foto2.webp', rotulo: 'Floral frutal — leve e romântico para o dia a dia' }, { src: 'img/6e56b3f364e0.webp', nome: 'colonia-floratta-flores-secretas-foto3.webp', rotulo: 'Borrife nos pontos de pulso, sem esfregar, que dura mais' }, { src: 'img/608db339a921.webp', nome: 'colonia-floratta-flores-secretas-foto4.webp', rotulo: '75 ml · floral frutal, para dia a dia, lazer e encontros' }],
          'kit-brae-stages-hydration': [{ src: 'img/faffbb930456.webp', nome: 'kit-brae-stages-hydration-foto2.webp', rotulo: 'Shampoo 250ml — limpa e hidrata profundamente' }, { src: 'img/85023e73ab30.webp', nome: 'kit-brae-stages-hydration-foto3.webp', rotulo: 'Condicionador 250ml — hidrata e repara profundamente' }, { src: 'img/3a16f1739f28.webp', nome: 'kit-brae-stages-hydration-foto4.webp', rotulo: 'Máscara 200g — hidratação intensa para cabelo seco e ressecado' }],
          'kit-duo-protetor-solar-ps01-fps60': [{ src: 'img/7a896a70de2a.webp', nome: 'kit-duo-protetor-solar-ps01-foto2.webp', rotulo: 'tubo e caixa de 40 ml · FPS 60 com 5% de niacinamida' }, { src: 'img/05846f34b1e2.webp', nome: 'kit-duo-protetor-solar-ps01-foto3.webp', rotulo: 'rótulo completo: modo de uso e composição' }],
          'faqueiro-laguna-36-pecas': [{ src: 'img/062210762a1e.webp', nome: 'faqueiro-laguna-36-pecas-foto2.webp', rotulo: 'caixa aberta com as 36 peças organizadas' }, { src: 'img/2cee50ffa894.webp', nome: 'faqueiro-laguna-36-pecas-foto3.webp', rotulo: 'caixa fechada do faqueiro de 36 peças' }, { src: 'img/bcff3d6d3ea4.webp', nome: 'faqueiro-laguna-36-pecas-foto4.webp', rotulo: 'aço inox brilhante na mesa posta' }],
          'anthelios-fps80': [{ src: 'img/388d8fbda0b3.webp', nome: 'anthelios-fps80-demo1.webp', rotulo: 'FPS 80 antioleosidade · caixa frente e verso' }, { src: 'img/d0cc25e169bc.webp', nome: 'anthelios-fps80-foto3.webp', rotulo: 'tubo de 40 g para o uso diário' }],
          'kit-boticario-deleite': [{ src: 'img/d79138c34269.webp', nome: 'kit-boticario-deleite-demo1.webp', rotulo: 'presente pronto, caixa presenteável' }, { src: 'img/23da84aa969e.webp', nome: 'kit-boticario-deleite-demo2.webp', rotulo: 'itens que combinam entre si' }],
          'perfume-nautica-voyage': [{ src: 'img/0a5300312572.webp', nome: 'perfume-nautica-voyage-foto2.webp', rotulo: 'frasco de 100 ml e caixa' }, { src: 'img/519f44c32300.webp', nome: 'perfume-nautica-voyage-demo1.webp', rotulo: 'frasco em detalhe' }, { src: 'img/c03c1c81f87c.webp', nome: 'perfume-nautica-voyage-demo2.webp', rotulo: 'Nautica Voyage de perto' }],
          'cicaplast-b5': [{ src: 'img/780b5760479f.webp', nome: 'cicaplast-b5-foto2.webp', rotulo: 'tubo e caixa' }, { src: 'img/4d7c1def523f.webp', nome: 'cicaplast-b5-demo3.webp', rotulo: 'reparador de plantão · tubo de 40 ml' }, { src: 'img/d07acc5f14a2.webp', nome: 'cicaplast-b5-demo1.webp', rotulo: 'aplicando nas mãos' }],
          'serum-vitamina-c12': [{ src: 'img/d0f5a680cb61.webp', nome: 'serum-vitamina-c12-foto2.webp', rotulo: 'caixa frente e verso' }, { src: 'img/a212271dfa10.webp', nome: 'serum-vitamina-c12-demo3.webp', rotulo: 'vitamina C12 para pele oleosa' }, { src: 'img/890b4e1f5c09.webp', nome: 'serum-vitamina-c12-demo1.webp', rotulo: 'conta-gotas de 15 ml — poucas gotas por aplicação' }],
          'cetaphil-1l': [{ src: 'img/4673c270de08.webp', nome: 'cetaphil-1l-foto3.webp', rotulo: 'verso e rótulo' }, { src: 'img/a3839db0fe13.webp', nome: 'cetaphil-1l-demo2.webp', rotulo: 'pump dosador, sem desperdício' }, { src: 'img/e62084e5e1f7.webp', nome: 'cetaphil-1l-demo1.webp', rotulo: 'loção de 1 litro na mão' }],
          'kit-principia': [{ src: 'img/08e99c6eaf58.webp', nome: 'kit-principia-foto2.webp', rotulo: 'os 3 itens do kit' }, { src: 'img/a9f2f5362bdf.webp', nome: 'kit-principia-foto3.webp', rotulo: 'rotina pronta para pele sensível' }],
          'kit-neutrogena-fps70': [{ src: 'img/3f1976b8b8dc.webp', nome: 'kit-neutrogena-fps70-demo1.webp', rotulo: 'protetor corporal de 200 ml' }, { src: 'img/f9a2012b4b8f.webp', nome: 'kit-neutrogena-fps70-foto3.webp', rotulo: 'protetor facial de 40 g' }],
          'vichy-dercos-refil': [{ src: 'img/53d71bf4b932.webp', nome: 'vichy-dercos-refil-foto2.webp', rotulo: 'frasco e refil de 200 g' }, { src: 'img/4b3db4d57862.webp', nome: 'vichy-dercos-refil-demo1.webp', rotulo: 'espuma do shampoo anticaspa' }],
          'secador-taiff-style': [{ src: 'img/f959b9537804.webp', nome: 'secador-taiff-style-foto2.webp', rotulo: 'parte traseira' }, { src: 'img/71734eab36c4.webp', nome: 'secador-taiff-style-demo1.webp', rotulo: 'potência de 2.000 W com acessórios' }, { src: 'img/f5d585903f5e.webp', nome: 'secador-taiff-style-foto3.webp', rotulo: 'bico concentrador para a escova' }],
          'prancha-mondial-p20': [{ src: 'img/03aa0df67b5a.webp', nome: 'prancha-mondial-p20-foto2.webp', rotulo: 'prancha aberta · chapas flutuantes' }, { src: 'img/778129ef39b6.webp', nome: 'prancha-mondial-p20-demo1.webp', rotulo: 'Tourmaline Íon: mais brilho, menos frizz' }, { src: 'img/bf6802348e39.webp', nome: 'prancha-mondial-p20-foto3.webp', rotulo: 'temperatura de 100°C a 220°C · bivolt e 290 g' }],
          'kit-sos-cachos-kids': [{ src: 'img/3eebad046252.webp', nome: 'kit-sos-cachos-kids-foto3.webp', rotulo: 'caixa do kit' }, { src: 'img/b0564372d8d1.webp', nome: 'kit-sos-cachos-kids-demo2.webp', rotulo: 'máscara de hidratação de 500 g' }],
          'kit-amend-essenciais': [{ src: 'img/eb416c5a445c.webp', nome: 'kit-amend-essenciais-foto3.webp', rotulo: 'as 3 máscaras do cronograma' }, { src: 'img/477821c0bd2c.webp', nome: 'kit-amend-essenciais-demo2.webp', rotulo: 'máscara de reconstrução de 250 ml' }, { src: 'img/39f9141db230.webp', nome: 'kit-amend-essenciais-demo3.webp', rotulo: 'antes e depois do tratamento' }],
          'liquidificador-mondial-l99': [{ src: 'img/c93baa928d47.webp', nome: 'liquidificador-mondial-l99-demo1.webp', rotulo: 'Turbo Power L-99 em uso' }, { src: 'img/337561eb5994.webp', nome: 'liquidificador-mondial-l99-foto3.webp', rotulo: 'na cozinha, com a caixa' }, { src: 'img/f3cdf27a7726.webp', nome: 'liquidificador-mondial-l99-foto2.webp', rotulo: 'copo e base' }],
          'faqueiro-laguna-tramontina': [{ src: 'img/74def61cd6ff.webp', nome: 'faqueiro-laguna-tramontina-demo1.webp', rotulo: 'caixa aberta com as 24 peças' }, { src: 'img/6bd51e235585.webp', nome: 'faqueiro-laguna-tramontina-foto3.webp', rotulo: '24 peças em aço inox' }, { src: 'img/bad55ae21433.webp', nome: 'faqueiro-laguna-tramontina-demo3.webp', rotulo: 'caixa fechada do faqueiro' }],
          'toalha-premier-habitat': [{ src: 'img/3569d82c20cb.webp', nome: 'toalha-premier-habitat-demo3.webp', rotulo: 'jogo com 4 peças dobrado' }, { src: 'img/9287ce4bfa3c.webp', nome: 'toalha-premier-habitat-demo2.webp', rotulo: 'tecido e listras em detalhe' }]
        };

        function abrirDetalhe(card, origem) {
          cardAtual = card;
          var d = dadosDoCard(card);
          sincronizarFav(card);
          var extra = detalheDe(card);
          ultimoFoco = origem || document.activeElement;
          detCat.textContent = d.cat || ({ beleza: 'Beleza', cabelo: 'Cabelo', cozinha: 'Cozinha', casa: 'Casa' })[d.categoria] || '';
          /* Cabecalho numerado unico de secao do detalhe; o numero
             e preenchido na ordem real da pagina apos montar. */
          function cabSecao(kicker, titulo) {
            return '<div class="det-secao-cab"><span class="det-num" data-num aria-hidden="true"></span>' +
              '<div class="det-secao-txt"><p class="det-kicker">' + kicker + '</p><h3>' + titulo + '</h3></div></div>';
          }

          var seloDet = '';
          /* Legenda de benefício da foto principal de cada produto:
             o que a foto mostra e por que vale, fora da imagem. */
          var LEGENDAS_PRINCIPAIS = {
            'kit-aromatizador-nattuaromas': 'Difusor umidificador em acabamento de madeira, cercado pelas 12 essências do kit',
            'jogo-panelas-turim-tramontina-5-pecas': 'Conjunto vermelho de 5 peças antiaderentes Starflon Max, com tampas de vidro e colher',
            'serum-medicube-deep-vita-c': 'Conta-gotas de 30 ml — vitamina C em cápsulas com niacinamida 5%',
            'kit-cronograma-biofios-daycare': '3 máscaras de 250g: hidratação, nutrição e reconstrução',
            'mixer-elgin-lunar-3-em-1': 'Mixer, batedor e processador num aparelho só — 600W Power Inox',
            'serum-reviline-retinol-mantecorp': 'Frasco de 30 ml com retinol nanoencapsulado, peptídeos e triplo ácido hialurônico',
            'kit-duo-protetor-solar-ps01-fps60': '2 tubos de 40 ml — um em casa, outro na bolsa, FPS 60 de toque seco',
            'faqueiro-laguna-36-pecas': 'Aço inox brilhante na mesa posta — 36 peças para 6 lugares',
            'mascara-borabella-pra-tudo': 'Pote de 1 kg: hidratação, reparação e nutrição num cronograma só',
            'perfume-nautica-voyage': 'Frasco de 100 ml — fragrância fresca que dura meses',
            'kit-boticario-deleite': 'Kit presente com 4 itens e caixa pronta para entregar',
            'cicaplast-b5': 'Tubo de 40 ml para áreas ressecadas e sensibilizadas',
            'serum-vitamina-c12': 'Conta-gotas de 15 ml — vitamina C para pele oleosa',
            'cetaphil-1l': '1 litro com pump dosador, para corpo e rosto, hidratação 48h',
            'kit-principia': 'Limpeza, FPS 60 e hidratante — rotina pronta para pele sensível',
            'anthelios-fps80': 'FPS 80 antioleosidade em tubo de 40 g para o uso diário',
            'kit-neutrogena-fps70': 'Corporal 200 ml + facial 40 g — FPS 70 para corpo e rosto',
            'vichy-dercos-refil': 'Refil de 200 g: tratamento anticaspa sem pagar pelo frasco novo',
            'secador-taiff-style': '2.000 W profissionais com bico concentrador para a escova em casa',
            'prancha-gama-eleganza-plus': 'Eleganza Plus 210° — entrega grátis nesta oferta · confira o prazo para o seu CEP na página da oferta',
            'prancha-mondial-p20': 'Bivolt rosé gold — alisa em casa e em viagem, sem medo da voltagem',
            'kit-sos-cachos-kids': '5 itens para hidratar os cachos das crianças',
            'kit-amend-essenciais': '3 máscaras de 250 ml: hidratação, nutrição e reconstrução',
            'jogo-talheres-jumbo-tramontina': '12 peças com cabos Polywood vermelhos, garantia de 5 anos',
            'liquidificador-mondial-l99': 'Copo cheio de frutas e gelo — sucos e vitaminas do dia a dia',
            'faqueiro-laguna-tramontina': '24 peças em aço inox para o dia a dia e para receber',
            'toalha-premier-habitat': '2 de banho + 2 de rosto, conjunto combinando'
          };
          /* Galeria: foto principal do card + fotos reais adicionais.
             Correção Clarity 13/12 (Kit Prato Tramontina): a primeira
             foto do detalhe é a de demonstração/uso real já existente
             (mesa posta do churrasco), e preço + botão sobem para
             logo abaixo do título, antes da galeria. */
          var precoPrimeiro = !!(extra && extra.id === 'kit-prato-raso-tramontina-churrasco');
          /* Ciclo Clarity 14/12/2026 20h: nestes produtos a pessoa
             parava antes de chegar ao botão — título, preço e
             "Ver oferta" abrem o detalhe, antes da galeria longa
             (ver .det-preco-topo). Nenhum valor muda: Pix e
             parcelas são os já exibidos no card de cada um. */
          /* Correção de conversão 15/12/2026: preço, botão e
             micro-instrução no topo do detalhe para TODOS os
             produtos — logo abaixo do título, antes da galeria
             longa e da descrição (ver .det-preco-topo). */
          var precoTopo = true;
          var fotos = [{ src: d.img, rotulo: (extra && extra.legendaPrincipal) || (extra && LEGENDAS_PRINCIPAIS[extra.id]) || 'foto do produto' }].concat(
            (extra && GALERIAS[extra.id]) || []
          ).filter(function (f, i, todas) {
            return todas.findIndex(function (o) { return o.src === f.src; }) === i;
          });
          if (precoPrimeiro && fotos.length > 1) {
            fotos = [fotos[1], fotos[0]].concat(fotos.slice(2));
          }
          /* LUMAI (Clarity 14/12 20h): a foto real de uso — colher
             na panela quente — abre a galeria, com o benefício já
             verificado e já escrito no detalhe (não risca o
             antiaderente; resiste até 260°C) reforçado na legenda.
             As demais fotos seguem as mesmas, só muda a ordem. */
          if (extra && extra.id === 'kit-utensilios-lumai-miami' && fotos.length > 1) {
            var idxUso = -1;
            fotos.forEach(function (f, i) {
              if ((f.nome || f.src).indexOf('kit-utensilios-lumai-miami-foto5') !== -1) idxUso = i;
            });
            if (idxUso > 0) {
              var fotoUso = fotos.splice(idxUso, 1)[0];
              fotoUso = {
                src: fotoUso.src,
                nome: fotoUso.nome,
                rotulo: 'Na panela quente, sem riscar o antiaderente — silicone que resiste até 260°C'
              };
              fotos = [fotoUso].concat(fotos);
            }
          }
          var semFoto = !d.img && !d.video;
          var midia = semFoto
            ? '<div class="det-foto-placeholder"><span class="foto-placeholder-txt">Foto do produto em preparação</span></div>'
            : d.video
            ? '<video poster="' + escapar(d.img) + '" autoplay muted loop playsinline aria-label="Vídeo do produto: ' + escapar(d.nome) + '"><source src="' + escapar(d.video) + '" type="video/mp4" /></video>'
            : '<img src="' + escapar(fotos[0].src) + '" width="1200" height="1200" decoding="async" alt="' +
              escapar(fotos[0].src === d.img ? d.imgAlt : 'Foto do produto: ' + d.nome + ' — ' + fotos[0].rotulo) + '" />';
          var setas = fotos.length > 1
            ? '<button type="button" class="det-seta anterior" data-seta="-1" aria-label="Foto anterior">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m14.5 5-7 7 7 7"/></svg></button>' +
              '<button type="button" class="det-seta proxima" data-seta="1" aria-label="Próxima foto">' +
              '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9.5 5 7 7-7 7"/></svg></button>'
            : '';
          var contador = semFoto ? '' : '<span class="det-contador" aria-hidden="true">' +
            (d.video ? 'Vídeo · ' : '1 / ' + fotos.length + ' · ') + fotos.length +
            (fotos.length === 1 ? ' foto' : ' fotos') + (d.video ? ' + vídeo' : '') + '</span>';
          var thumbs = semFoto
            ? '<p class="det-legenda-foto">Foto real do produto em preparação — sem foto real, o espaço vem identificado.</p>'
            : '<p class="det-legenda-foto" aria-live="polite">' +
            (d.video ? 'Vídeo do produto — toque nas miniaturas para ver as fotos'
                     : 'Foto 1 de ' + fotos.length + ' · ' + escapar(fotos[0].rotulo)) + '</p>' +
            '<div class="det-thumbs" role="group" aria-label="Fotos do produto">' +
            fotos.map(function (f, i) {
              return '<button type="button" class="det-thumb-foto" data-foto="' + i + '" aria-pressed="' +
                (!d.video && i === 0 ? 'true' : 'false') + '" aria-label="Ver foto ' + (i + 1) + ' de ' + fotos.length +
                ': ' + escapar(f.rotulo) + '" title="Foto ' + (i + 1) + ' · ' + escapar(f.rotulo) + '">' +
                '<img src="' + escapar(f.src) + '" alt="" loading="lazy" decoding="async" /></button>';
            }).join('') +
            (d.video
              ? '<button type="button" class="det-thumb-foto" data-midia="video" aria-pressed="true" aria-label="Ver vídeo do produto" title="Vídeo do produto">' +
                '<img src="' + escapar(d.img) + '" alt="" loading="lazy" decoding="async" />' +
                '<span class="t-rotulo">Vídeo</span>' +
                '<span class="t-play" aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15l13-7.5z"/></svg></span></button>'
              : '') +
            '<button type="button" class="det-thumb" data-midia="ampliar" aria-pressed="false">Ampliar foto</button></div>';

          var meta = '';
          if (d.avaliacao) {
            meta += '<span class="avaliacao">' + estrelas(d.nota) + escapar(d.avaliacao) + '</span>';
          }

          var raio = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4.5 13.5H11L9.5 22 19 9.5h-6.5z"/></svg>';
          var condicoes = d.condicoes.map(function (c) {
            var frete = c.indexOf('Frete grátis') !== -1;
            var destaque = c.indexOf('no Pix') !== -1 || frete;
            /* "Frete grátis com cupom" parecia botão e não respondia
               (12 toques mortos/de raiva no Clarity): vira botão que
               explica como funciona e leva ao "Ver oferta", sem
               revelar código antes do clique no link de afiliado. */
            if (c === 'Frete grátis com cupom') {
              return '<button type="button" class="pix pix-box frete-box frete-btn" data-frete-cupom aria-expanded="false" aria-label="Frete grátis com cupom — toque para ver como funciona">' +
                raio + escapar(c) +
                '<svg class="frete-seta" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>';
            }
            var textoCondicao = c;
            return '<span class="pix' + (destaque ? ' pix-box' : '') + (frete ? ' frete-box' : '') + '">' + (destaque ? raio : '') + escapar(textoCondicao) + '</span>';
          }).join('');
          var condPix = '';
          d.condicoes.forEach(function (c) { if (c.indexOf('no Pix') !== -1) condPix = c; });
          var condFato = '';
          d.condicoes.forEach(function (c) {
            if (!condFato && /antes do Natal|Frete grátis|Chegará amanhã/i.test(c)) condFato = c;
          });

          var economiaHtml = '';
          var pixValor = condPix ? precoDe(condPix) : 0;
          if (d.economia > 0 && d.de > 0) {
            var pctAgora = Math.max(8, Math.min(100, Math.round(d.menor / d.de * 100)));
            economiaHtml =
              '<div class="comparativo" aria-label="Comparativo de preço">' +
                '<div class="comp-linha"><span class="c-rotulo">Preço anterior</span>' +
                  '<span class="comp-barra" aria-hidden="true"><i class="b-antes" style="width:100%"></i></span>' +
                  '<span class="c-valor">' + escapar(d.deTexto) + '</span></div>' +
                '<div class="comp-linha agora"><span class="c-rotulo">' + (d.menorNoPix ? 'Hoje no Pix' : 'Você paga hoje') + '</span>' +
                  '<span class="comp-barra" aria-hidden="true"><i class="b-agora" style="width:' + pctAgora + '%"></i></span>' +
                  '<span class="c-valor">' + (d.menorNoPix ? reais(d.menor) : escapar(d.porTexto)) + '</span></div>' +
              '</div>' +
              '<div class="det-economia">Você economiza ' + reais(d.economia) +
              (d.off ? ' (−' + escapar(d.off.replace('% OFF', '%')) + ')' : '') +
              (d.menorNoPix ? ' pagando no Pix' : '') + ' em relação ao preço anterior.</div>';
          } else if (pixValor > 0 && pixValor < d.por) {
            var pctPix = Math.max(8, Math.min(100, Math.round(pixValor / d.por * 100)));
            economiaHtml =
              '<div class="comparativo" aria-label="Comparativo de preço">' +
                '<div class="comp-linha"><span class="c-rotulo">No cartão</span>' +
                  '<span class="comp-barra" aria-hidden="true"><i class="b-antes" style="width:100%"></i></span>' +
                  '<span class="c-valor">' + escapar(d.porTexto) + '</span></div>' +
                '<div class="comp-linha agora"><span class="c-rotulo">No Pix</span>' +
                  '<span class="comp-barra" aria-hidden="true"><i class="b-agora" style="width:' + pctPix + '%"></i></span>' +
                  '<span class="c-valor">' + reais(pixValor) + '</span></div>' +
              '</div>' +
              '<div class="det-economia">Pagando no Pix, você economiza ' + reais(d.por - pixValor) + '.</div>';
          }
          if (extra && extra.custo) {
            economiaHtml += '<p class="det-custo"><b>Custo-benefício:</b> ' + escapar(extra.custo) + '.</p>';
          }
          /* Nautica (Clarity 14/12 20h): a pessoa parou no bloco de
             preço/economia no Pix, tocou na área de preço e saiu.
             O bloco inteiro vira caminho para o botão "Ver oferta"
             (rolar até ele e destacar), com os mesmos valores. */
          var precoClicavel = !!(extra && extra.id === 'perfume-nautica-voyage');
          if (precoClicavel && economiaHtml) {
            economiaHtml = '<a class="det-economia-link" href="#" data-ir-oferta ' +
              'aria-label="Preço e economia — ir para o botão Ver preço de hoje">' + economiaHtml + '</a>';
          }

          var beneficios = extra ? extra.beneficios.slice(0, 3) : [
            '<b>Foto do anúncio</b> quando há foto real — sem foto real, o espaço vem identificado.',
            '<b>Preço e desconto conferidos</b> na data indicada nesta página.',
            '<b>Pagamento e entrega pela loja parceira</b> — o nome do vendedor aparece na página da oferta.'
          ];
          var vale = extra ? extra.vale : [
            'Confira todas as informações na página oficial antes de finalizar a compra.',
            'Preço e estoque podem mudar a qualquer momento na loja.'
          ];


          var relacionados = cards.filter(function (c) {
            return c !== card && c.getAttribute('data-cat') === d.categoria &&
              c.getAttribute('data-sem-vitrine') !== '1';
          }).slice(0, 4).map(function (c) {
            var r = dadosDoCard(c);
            return '<button type="button" class="rel-card" data-rel="' + cards.indexOf(c) + '" aria-label="Ver detalhes: ' + escapar(r.nome) + '">' +
              '<span class="rel-foto' + (c.querySelector('.foto.foto-clara') ? ' foto-clara' : '') +
              (c.querySelector('.foto.foto-contida') ? ' foto-contida' : '') + '">' +
              '<img src="' + escapar(r.imgCard || r.img) + '" alt="" loading="lazy" decoding="async" width="800" height="800" />' +
              '</span>' +
              '<span class="rel-corpo"><span class="rel-nome">' + escapar(r.nomeCurto) + '</span>' +
              '<span class="rel-preco-linha"><span class="rel-preco">' + escapar(r.porTexto) + '</span>' +
              (r.off ? '<span class="selo-off rel-off">−' + escapar(r.off.replace('% OFF', '%')) + '</span>' : '') +
              '</span></span></button>';
          }).join('');

          /* Ficha rápida sem campo vazio: linha sem valor (ou sem
             termo) não aparece — nunca um termo solto sem dado. */
          var fichaLimpa = ((extra && extra.ficha) || []).filter(function (linha) {
            return linha && String(linha[0] || '').trim() && String(linha[1] || '').trim();
          });
          var fichaHtml = '';
          if (fichaLimpa.length) {
            fichaHtml = '<section class="det-secao" id="det-ficha">' + cabSecao('Dados do produto', 'Ficha rápida') + '<dl class="det-ficha">' +
              fichaLimpa.map(function (linha) {
                return '<div><dt>' + escapar(linha[0]) + '</dt><dd>' + escapar(linha[1]) + '</dd></div>';
              }).join('') + '</dl></section>';
          }
          /* Perguntas frequentes em TODOS os produtos: mantém as
             específicas reais; sem elas, entram as 3 padrão com
             preço real do próprio card, sem inventar benefício,
             prazo ou garantia. */
          var faqItens = (extra && extra.faq && extra.faq.length) ? extra.faq : (function () {
            var condPixFaq = '', condOutrosFaq = '', parcelaFaq = '';
            d.condicoes.forEach(function (c) {
              if (c.indexOf('no Pix') !== -1) condPixFaq = c;
              if (c.indexOf('em outros meios') !== -1) condOutrosFaq = c;
              var mp = c.match(/\d+x de R\$ [\d.,]+(?: (?:sem|com) juros)?(?: \(total R\$ [\d.,]+\))?/);
              if (mp && !parcelaFaq) parcelaFaq = mp[0];
            });
            var precoFaq;
            if (d.pixPrincipal) {
              precoFaq = 'Hoje sai por ' + d.porTexto + ' no Pix' +
                (condOutrosFaq ? '. Em outros meios, ' + reais(precoDe(condOutrosFaq)) +
                  (parcelaFaq ? ', em ' + parcelaFaq : '') : '') + '.';
            } else if (condPixFaq) {
              precoFaq = 'Hoje sai por ' + reais(precoDe(condPixFaq)) + ' no Pix. Em outros meios, ' +
                d.porTexto + (parcelaFaq ? ', em ' + parcelaFaq : '') + '.';
            } else {
              precoFaq = 'Hoje sai por ' + d.porTexto +
                (parcelaFaq ? ', em ' + parcelaFaq : '') + '.';
            }
            return [
              ['Qual é o preço?', precoFaq +
                ' Preço conferido em 16/12/2026 — confere no link antes de fechar, porque preço muda.'],
              ['Como eu compro?', (lojaParceiraDe(d.link) && lojaParceiraDe(d.link).nome === 'Shopee'
                ? "Escolha a oferta aqui e toque em 'Ver preço de hoje'. "
                : "Escolha a oferta aqui, toque em 'Ver preço de hoje' e, na tela que abrir, em 'Ir para produto'. ") +
                fraseCompraFinalizada(d.link, false, d.microGenerico) + ' \u2014 o nome do vendedor aparece na p\u00e1gina da oferta.'],
              ['E a entrega e a troca?', 'Pagamento, entrega, troca e devolução são feitos pela loja parceira, conforme as condições da página da oferta. Nada é vendido nesta página e nenhum dado de pagamento passa por aqui.']
            ];
          })();
          faqItens = faqItens.concat([
            ['Onde eu pago?', (lojaParceiraDe(d.link) ? lojaParceiraDe(d.link).noCap : 'Na loja parceira') +
              ', com o pagamento seguro da pr\u00f3pria loja. A ShopifyOferta n\u00e3o recebe o seu dinheiro.'],
            ['E se eu quiser trocar ou devolver?', 'Vale a política da loja parceira, que aparece na página do produto, e o Código de Defesa do Consumidor. Confira o prazo antes de finalizar.'],
            ['O preço pode mudar?', 'Pode. O preço desta página foi conferido em 16/12/2026; o valor que vale é o da página oficial no momento da compra.'],
            ['Vocês são a loja?', 'Não. Somos uma curadoria que seleciona ofertas e confere o preço antes de publicar.']
          ]);
          var faqHtml = '<section class="det-secao" id="det-faq">' + cabSecao('Dúvidas', 'Perguntas frequentes') +
            faqItens.map(function (qa) {
              return '<details class="det-faq-item"><summary>' + escapar(qa[0]) + '</summary><p>' + escapar(qa[1]) + '</p></details>';
            }).join('') + '</section>';

          var historia = extra && HISTORIAS[extra.id] ? HISTORIAS[extra.id] : null;
          var historiaHtml = '';
          if (historia) {
            /* Mesmo texto, dividido em dois paragrafos na frase do
               meio para respiro de leitura (sem mudar uma palavra). */
            var frasesHist = historia[0].split('. ');
            var parasHist = [historia[0]];
            if (frasesHist.length >= 4) {
              var corteHist = Math.ceil(frasesHist.length / 2);
              parasHist = [
                frasesHist.slice(0, corteHist).join('. ') + '.',
                frasesHist.slice(corteHist).join('. ')
              ];
            }
            historiaHtml =
              '<section class="det-historia" id="det-historia">' +
              cabSecao('Editorial da curadoria', 'A história deste produto') +
              '<div class="h-corpo">' +
              parasHist.map(function (par) { return '<p>' + escapar(par) + '</p>'; }).join('') +
              '<div class="para-quem"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20c1.4-3.4 4.2-5 7.5-5s6.1 1.6 7.5 5"/></svg>' +
              '<span><b>Para quem é:</b> ' + escapar(historia[1]) + '</span></div></div></section>';
          }
          /* Avaliações da página oficial: só entra quando o card já traz nota verificada.
             Nota e total vêm do próprio card; a frase resume os pontos
             reais já escritos (benefícios/pontos de atenção), sem
             depoimento, nome ou citação inventados. */
          var PROVA_FRASES = {
            'kit-aromatizador-nattuaromas': 'Difusor umidificador com névoa, LED de 7 cores e 12 essências de 10ml — nota 4,8 em 2,7 mil avaliações e 6 mil+ vendidos, de R$ 98,90 por R$ 79,90 (19% OFF), com entrega estimada até 18/12/2026 — confira o prazo para o seu CEP.',
            'jogo-panelas-turim-tramontina-5-pecas': 'Jogo de 5 peças antiaderentes Starflon Max — caçarola, panela, frigideira, fervedor e colher — nota 4,8 em 456 avaliações e +1.000 vendidos, de R$ 349,90 por R$ 179,99 no Pix (48% OFF), ou R$ 189,99 em outros meios, parcelamento com juros: até 18x com cartão Mercado Pago ou até 12x nos demais cartões — valor da parcela e total na página da oferta, na loja oficial Super Depo, com entrega grátis nesta oferta — confira o prazo para o seu CEP na página da oferta.',
            'serum-medicube-deep-vita-c': 'Sérum facial de vitamina C em cápsulas, com Vitamin Water 77% e niacinamida 5% no rótulo, nota 4,9 em 162 avaliações e +1.000 vendidos — de R$ 159,90 por R$ 100,33 no Pix (37% OFF), ou R$ 110,33 em outros meios, chegando antes do Natal — confira o prazo para o seu CEP.',
            'kit-cronograma-biofios-daycare': 'Cronograma capilar completo em 3 máscaras de 250g — hidratação, nutrição e reconstrução — nota 4,9 em 411 opiniões e +1.000 vendidos, na loja oficial Biofios: de R$ 119,90 por R$ 87,11 no Pix (27% OFF), ou R$ 97,11 em outros meios, chegando antes do Natal — confira o prazo para o seu CEP.',
            'mixer-elgin-lunar-3-em-1': 'Mixer 3 em 1 de 600W Power Inox — mixer, batedor e processador — nota 4,9 em 6,1 mil avaliações e 10 mil+ vendidos, de R$ 189,00 por R$ 114,00 no Pix (39% OFF), ou R$ 119,99 em outros meios, em 12x de R$ 11,64 com juros (total R$ 139,68).',
            'anthelios-fps60-sem-cor': 'FPS 60 sem cor em textura sérum ultraleve, com controle de brilho por até 16h — de R$ 123,90 por R$ 85,17 no Pix (31% OFF), com frete grátis. Pele muito oleosa pode sentir um glow.',
            'mascara-wella-invigo-nutri-enrich': 'Pote profissional de 500 ml com goji berry, ácido oleico e pantenol, nota 4,9 em 1.851 avaliações — de R$ 251,00 por R$ 178,48 (28% OFF), em 5x de R$ 35,70 sem juros (total R$ 178,50), com frete grátis.',
            'serum-reviline-retinol-mantecorp': 'Sérum rejuvenescedor de 30 ml para linhas e rugas, nota 4,9 em 2.309 avaliações na loja oficial — de R$ 259,90 por R$ 175,42 (32% OFF), em 12x de R$ 17,34 com juros (total R$ 208,08).',
            'kit-oleos-elseve-100ml': 'Kit com 2 frascos de 100 ml, nota 5,0 em 26,9 mil avaliações — de R$ 115,12 por R$ 69,90 (39% OFF), em 12x de R$ 6,78 com juros (total R$ 81,36), com frete grátis com cupom exibido na página do produto.',
            'kit-kiss-me-rosa-marcante-eudora': 'Kit presente com desodorante colônia 50 ml e loção perfumada corporal 100 ml na caixa de Natal — por R$ 104,99, em 12x de R$ 10,38 com juros (total R$ 124,56).',
            'kit-cobre-leito-casal': 'Kit com 3 peças em micropercal 400 fios dupla face, em 7 cores — de R$ 176,77 por R$ 129,90 no Pix (26% OFF), com entrega antes do Natal — confira o prazo para o seu CEP — e devolução grátis em 30 dias.',
            'kit-prato-raso-tramontina-churrasco': '6 pratos de porcelana de 28 cm nas estampas STEAK, BBQ e CHURRASCO, com garantia de fábrica de 90 dias — de R$ 164,43 por R$ 151,58, em 12x de R$ 14,87 com juros (total R$ 178,44).',
            'colonia-floratta-flores-secretas': 'Floral frutal de 75 ml para o dia a dia e encontros — de R$ 159,97 por R$ 109,97 no Pix (31% OFF), ou R$ 119,97 em outros meios, chegando antes do Natal — confira o prazo para o seu CEP.',
            'kit-duo-protetor-solar-ps01-fps60': 'FPS 60 fluido e de toque seco, com 5% de niacinamida, em kit com 2 unidades de 40 ml — por R$ 82,08 no Pix, ou R$ 86,39 em outros métodos.',
            'faqueiro-laguna-36-pecas': '36 peças em aço inox brilhante para 6 lugares, do churrasco ao café, com garantia de fábrica de 90 dias — de R$ 228,90 por R$ 167,00 no Pix (27% OFF), ou R$ 177,00 em outros meios, em 5x de R$ 35,40 sem juros (total R$ 177,00).',
            'kit-boticario-deleite': 'Kit presente com 4 itens da linha Deleite e caixa presenteável, nota 4,9 em 564 opiniões — de R$ 239,99 por R$ 125,78 no Pix (47% OFF), ou R$ 135,78 em outros meios. Entrega grátis nesta oferta, antes do Natal · confira o prazo para o seu CEP na página da oferta. Confira a caixa ao receber, antes de presentear.',
            'perfume-nautica-voyage': 'Fragrância fresca de dia a dia em frasco de 100 ml que dura meses — com o ponto de atenção já registrado: a fixação é mais leve, de perfume discreto.',
            'kit-neutrogena-fps70': 'FPS 70 para corpo e rosto no mesmo kit — só confira os tamanhos: 200 ml para o corpo e 40 g para o rosto. De R$ 110,09 por R$ 101,00, ou R$ 97,00 com o cupom de 5% OFF aplicado.',
            'secador-taiff-style': 'Potência profissional de 2.000 W com bico concentrador para a escova em casa — atenção: esta versão é 220 V.',
            'kit-sos-cachos-kids': 'Kit com 5 itens para a rotina completa de hidratação dos cachos infantis — confira a idade indicada na página oficial.',
            'kit-amend-essenciais': 'Cronograma capilar completo em 750 ml: hidratação, nutrição e reconstrução — o kit traz só as máscaras, sem shampoo.',
            'prancha-gama-eleganza-plus': 'Prancha GA.MA Italy Eleganza Plus — de R$ 144,13 por R$ 79,36 no Pix (44% OFF), entrega grátis nesta oferta · confira o prazo para o seu CEP na página da oferta.',
            'cetaphil-1l': '1 litro para corpo e rosto, com hidratação 48h e pump dosador — de R$ 205,90 por R$ 109,90 (46% OFF), com frete grátis.',
            'cicaplast-b5': 'Creme multirreparador de 40 ml para áreas ressecadas e sensibilizadas — de R$ 109,90 por R$ 71,09 no Pix (35% OFF), chegando antes do Natal — confira o prazo para o seu CEP.',
            'jogo-talheres-jumbo-tramontina': '12 peças para churrasco com lâminas em aço inox e cabos Polywood vermelhos, garantia de 5 anos — de R$ 181,34 por R$ 135,15 no Pix (25% OFF), ou R$ 145,15 em outros meios, com entrega grátis nesta oferta — confira o prazo para o seu CEP e a composição exata na página oficial.',
            'mascara-borabella-pra-tudo': 'Cronograma capilar completo num pote de 1 kg — hidratação, reparação e nutrição — de R$ 121,90 por R$ 111,90 no Pix (8% OFF), ou R$ 121,90 em 4x de R$ 30,48 sem juros (total R$ 121,92).',
            'kit-principia': 'Rotina completa para pele sensível em 3 peças (limpeza, FPS 60 e hidratante), com frete grátis — de R$ 137,00 por R$ 98,14 (28% OFF), em 12x de R$ 9,67 com juros (total R$ 116,04). Chegará entre sábado (19/12) e segunda (21/12) grátis · confira o prazo para o seu CEP.',
            'faqueiro-laguna-tramontina': '24 peças em aço inox para o dia a dia e para receber — confira a composição exata do jogo na página oficial.'
          };
          /* Prova real dos 3 campeoes (revisao Claude
             15/12/2026): nota, contagem e vendidos lidos dos
             arquivos de oferta (avaliacoes lidas em
             10/12/2026, dentro da validade de 14 dias), com
             resumo nosso identificado — sem foto, video ou
             frase de cliente. Bloco logo depois de preco +
             botao; substitui a prova generica nestes 3. */
          var PROVA_CAMPEOES = {
            'kit-principia': { nota: '4,9', notaNum: 4.9, opinioes: '31.628 opiniões', vendidos: '+100 mil vendidos',
              resumo: 'Elogios recentes: avaliações de 5 estrelas e chegada rápida. Ressalvas: casos isolados e antigos de reação na pele e de item faltando/trocado, sem padrão repetido de defeito.' },
            'prancha-mondial-p20': { nota: '4,8', notaNum: 4.8, opinioes: '32.851 opiniões', vendidos: '+100 mil vendidos',
              resumo: 'Elogios: esquenta rápido e alisa bem. Ressalvas recentes: parte das avaliações de 1 a 3 estrelas relata aquecimento fraco e parada em poucos meses; sem padrão de falsificação nas recentes lidas em 17/12.' },
            'cetaphil-1l': { nota: '4,9', notaNum: 4.9, opinioes: '12.500 opiniões', vendidos: '+50 mil vendidos',
              resumo: 'Elogios: absorção rápida, sem cheiro e sem deixar a pele grudenta. Ressalvas: casos isolados de alergia.' }
          };
          var provaCampeao = extra ? PROVA_CAMPEOES[extra.id] : null;
          var provaCampeaoHtml = '';
          if (provaCampeao) {
            provaCampeaoHtml =
              '<section class="det-secao det-prova-campeao" id="det-prova" aria-label="Quem comprou avaliou">' +
                cabSecao('Avaliações de clientes na loja parceira', 'Quem comprou avaliou') +
                '<div class="det-prova"><div class="det-prova-corpo">' +
                  '<div class="p-nota"><b>' + escapar(provaCampeao.nota) + '</b>' + estrelas(provaCampeao.notaNum) +
                  '<span class="p-total">' + escapar(provaCampeao.opinioes) + ' · ' + escapar(provaCampeao.vendidos) + '</span></div>' +
                  '<p class="p-frase"><b>Resumo nosso das avaliações:</b> ' + escapar(provaCampeao.resumo) + '</p>' +
                '</div><p class="p-fonte">Avaliações de clientes na loja parceira · conferido em 10/12/2026. ' +
                '<a class="p-ver-avaliacoes" href="' + escapar(d.link) + '" target="_blank" rel="noopener sponsored">Ver avaliações na loja</a></p></div>' +
              '</section>';
          }
          var provaHtml = '';
          if (!provaCampeao && d.avaliacao && d.nota) {
            var totalMatch = d.avaliacao.match(/\(([^)]+)\)/);
            var notaTexto = d.avaliacao.split(' ')[0];
            var fraseProva = (extra && PROVA_FRASES[extra.id]) ||
              'Nota e total de avaliações conferidos na página oficial — veja os benefícios e os pontos de atenção abaixo antes de fechar.';
            provaHtml =
              '<section class="det-secao" id="det-prova" aria-label="Quem comprou avaliou">' +
                cabSecao('Avaliações da página oficial', 'Quem comprou avaliou') +
                '<div class="det-prova"><div class="det-prova-corpo">' +
                  '<div class="p-nota"><b>' + escapar(notaTexto) + '</b>' + estrelas(d.nota) +
                  (totalMatch ? '<span class="p-total">' + escapar(totalMatch[1]) + '</span>' : '') + '</div>' +
                  '<p class="p-frase">' + escapar(fraseProva) + '</p>' +
                '</div><p class="p-fonte">Nota e quantidade conferidas na página desta oferta. Os comentários completos de quem comprou estão na página oficial' + (d.semLink ? '.' : ' — toque em \'Ver preço de hoje\' e leia antes de decidir.') + '</p></div>' +
              '</section>';
          }
          var semLojaOficial = !!(extra && (extra.semLojaOficial || extra.id === 'colonia-floratta-flores-secretas'));
          var cupom = cupomDoCard(card);
          var comoComprarHtml = d.semLink
            ? '<section class="det-secao det-como" id="det-como">' + cabSecao('Compra segura', 'Como comprar') +
              '<p>O link desta oferta ainda está em preparação. Assim que ele entrar, a compra é finalizada na loja parceira, com pagamento seguro da própria loja — o nome do vendedor aparece na página da oferta.</p></section>'
            : '<section class="det-secao det-como" id="det-como">' + cabSecao('Compra segura', 'Como comprar em 3 passos') + '<ol>' +
              '<li><span class="c-num" aria-hidden="true">1</span><span><b>Escolha a oferta</b> e confira os detalhes</span></li>' +
              '<li><span class="c-num" aria-hidden="true">2</span><span>Toque em <b>Ver preço de hoje</b>' + (cupom && cupom.instrucao === 'aplicar-e-ir-para-produto' && !(lojaParceiraDe(d.link) && lojaParceiraDe(d.link).nome === 'Shopee')
                ? '. Na tela que abrir, toque primeiro em Aplicar cupom e depois em Ir para produto — o desconto aparece no carrinho'
                : (lojaParceiraDe(d.link) && lojaParceiraDe(d.link).nome === 'Shopee'
                  ? (cupom ? ' para liberar o cupom' : '') + ' para chegar à página da oferta'
                  : (cupom ? ' para liberar o cupom' : '') + ' e, na tela que abrir, toque em <b>\u201cIr para produto\u201d</b> para chegar à página da oferta')) + '</span></li>' +
              '<li><span class="c-num" aria-hidden="true">3</span><span><b>Finalize com segurança</b> \u2014 ' + fraseCompraFinalizada(d.link, true, d.microGenerico) + ' \u2014 o nome do vendedor aparece na p\u00e1gina da oferta</span></li>' +
            '</ol></section>';
          var ctaPrecoHtml = d.semLink
            ? '<div class="det-cta"><span class="btn btn-sem-link" aria-disabled="true">Link da oferta em preparação</span></div>' +
              '<p class="det-aviso">Produto em curadoria: o link da oferta e a foto real ainda estão em preparação. Preço e condições acima são os conferidos na data indicada.</p>'
            : '<div class="det-cta">' +
            '<p class="ir-produto det-ir-produto btn-micro">' + '<span>' + microtextoBotao(d.link, d.microGenerico) + '</span></p>' +
            '<a class="btn" href="' + escapar(d.link) + '" target="_blank" rel="noopener sponsored">Ver preço de hoje' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></a>' +
            '</div>' +
            '<p class="det-aviso">' + fraseCompraFinalizada(d.link, false, d.microGenerico) + ' \u2014 o nome do vendedor aparece na p\u00e1gina da oferta.</p>';
          /* Bloco de cupom logo abaixo do preço — anti-desvio:
             antes do clique, só "Cupom liberado neste produto" +
             valor/condição reais + campo borrado. Nenhum código,
             nenhum nome do vendedor, nenhuma instrução de
             ativação no HTML. O passo a passo (e o código, se
             houver) só é injetado pelo clique que abre o nosso
             link de afiliado em nova aba. */
          var cupomHtml = '';
          if (cupom) {
            var fimCupom = validadeCupom(cupom);
            var validadeTexto = '';
            if (fimCupom && fimCupom !== 'invalida') {
              var dd = ('0' + fimCupom.getDate()).slice(-2);
              var mm = ('0' + (fimCupom.getMonth() + 1)).slice(-2);
              validadeTexto = 'válido até ' + dd + '/' + mm + '/' + fimCupom.getFullYear();
            }
            var precoCupom = parseFloat(cupom.precoComCupom) || 0;
            var economiaCupom = precoCupom > 0 && d.menor > precoCupom
              ? d.menor - precoCupom : 0;
            var valorCupom = cupom.valor ? String(cupom.valor) : '';
            var linhaCupom = '';
            if (precoCupom > 0) {
              linhaCupom = '<p class="cupom-preco">' +
                (valorCupom && !cupom.soPrecoAntes ? '<b>' + escapar(valorCupom) + '</b> · ' : '') +
                'com o cupom, sai por <b>' + reais(precoCupom) + '</b>' +
                (economiaCupom > 0 ? ' — economia de ' + reais(economiaCupom) : '') +
                (cupom.jaAplicado
                  ? ' — esse já é o preço exibido, com o cupom aplicado' : '') + '.</p>';
            } else if (valorCupom || cupom.condicao) {
              linhaCupom = '<p class="cupom-preco">' +
                (valorCupom ? '<b>' + escapar(valorCupom) + '</b>' : '') +
                (cupom.liberacao ? ', ' + escapar(cupom.liberacao) : '') +
                (cupom.condicao ? (cupom.liberacao ? ', ' : ' ') + escapar(cupom.condicao) : '') + '.</p>';
            }
            /* Condição completa visível ANTES do clique, numa
               linha só: valor, compra mínima, desconto máximo e
               validade — o código continua oculto. Quando o item
               sozinho não atinge a compra mínima, a frase honesta
               diz o preço dele e a partir de quanto o cupom vale,
               sem inventar preço final. */
            var sozinhoHtml = '';
            var achouMinimo = cupom.condicao
              ? cupom.condicao.match(/R\$\s*([\d.]+(?:,\d{2})?)/) : null;
            var minimoCupom = achouMinimo
              ? parseFloat(achouMinimo[1].replace(/\./g, '').replace(',', '.')) : 0;
            if (!precoCupom && minimoCupom > 0 && d.menor > 0 && d.menor < minimoCupom) {
              var escopoCupom = /na marca/.test(cupom.condicao) ? 'compras da marca'
                : /na loja/.test(cupom.condicao) ? 'compras na loja' : 'compras';
              sozinhoHtml = '<p class="cupom-sozinho">Este produto sozinho custa ' +
                reais(d.menor) + (d.menorNoPix ? ' no Pix' : '') +
                ' — o cupom vale para ' + escopoCupom + ' a partir de ' +
                reais(minimoCupom) + '.</p>';
            }
            if (!precoCupom && (valorCupom || cupom.condicao)) {
              linhaCupom = '<p class="cupom-preco">Cupom de ' +
                (valorCupom ? '<b>' + escapar(valorCupom) + '</b>' : '') +
                (cupom.liberacao ? ', ' + escapar(cupom.liberacao) : '') +
                (cupom.condicao ? (cupom.liberacao ? ', ' : ' ') + escapar(cupom.condicao) : '') +
                (validadeTexto ? ', ' + escapar(validadeTexto) : '') + '.</p>';
            }
            var metaCupom = cupom.soPrecoAntes ? [] : (!precoCupom
              ? [cupom.liberacao || '', cupom.detalhe || '']
                .filter(function (t) { return t; })
              : [cupom.liberacao || '', cupom.condicao || '',
                 cupom.detalhe || '', validadeTexto]
                .filter(function (t) { return t; }));
            cupomHtml =
              '<div class="det-cupom" data-cupom-bloco>' +
                '<div class="cupom-cab"><span class="cupom-icone" aria-hidden="true">' + ICONE_TICKET + '</span>' +
                '<div><p class="cupom-titulo">' + (cupom.soPrecoAntes ? 'Tem cupom neste produto' : 'Cupom liberado neste produto') + '</p>' +
                linhaCupom + sozinhoHtml +
                (metaCupom.length
                  ? '<p class="cupom-meta">' + metaCupom.map(function (t, i) {
                      return '<span' + (t === validadeTexto ? ' class="cupom-validade"' : '') +
                        '>' + escapar(t) + '</span>';
                    }).join('') + '</p>'
                  : '') +
                '</div></div>' +
                '<div class="cupom-campo" data-cupom-campo role="button" tabindex="0" aria-label="Cupom oculto — toque para ir ao botão Ver preço de hoje e liberar o cupom">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4.5" y="10.5" width="15" height="10" rx="2"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/></svg>' +
                  '<span class="cupom-codigo" data-cupom-codigo aria-label="Cupom oculto até liberar">••••••</span>' +
                  '<button type="button" class="cupom-copiar" data-cupom-copiar>Copiar código</button>' +
                '</div>' +
                '<p class="cupom-dica" data-cupom-dica hidden></p>' +
                /* Guia de cupom acima do botao (revisao Claude
                   15/12/2026): o caminho de volta para copiar,
                   onde colar em cada plataforma e o aviso de
                   conferir o desconto. A condicao completa ja
                   esta acima; o codigo continua oculto ate o
                   clique pelo nosso link. */
                '<div class="cupom-guia"><p class="cupom-guia-passos">1. Toque em <b>Ver preço de hoje</b>. 2. Volte aqui e copie o código. 3. Cole na tela de pagamento.</p>' +
                '<p class="cupom-guia-onde">' +
                ((cupom.plataforma === 'shopee' ||
                  (lojaParceiraDe(d.link) && lojaParceiraDe(d.link).nome === 'Shopee'))
                  ? 'Onde colar: na finalização da compra na Shopee, toque em <b>“Cupom Shopee”</b> e cole o código.'
                  : 'Onde colar: no pagamento no Mercado Livre, toque em <b>“Inserir cupom de desconto”</b> e cole o código.') +
                '</p><p class="cupom-guia-aviso">Confirme o desconto no resumo antes de pagar.</p></div>' +
                '<p class="ir-produto det-ir-produto btn-micro">' + '<span>' + microtextoBotao(d.link, d.microGenerico) +
                    ((cupom.instrucao === 'aplicar-e-ir-para-produto' && !(lojaParceiraDe(d.link) && lojaParceiraDe(d.link).nome === 'Shopee')) ? '. Neste produto, toque em <b>Aplicar cupom</b> antes de ir para o produto.' : '') +
                    '</span></p>' +
                '<a class="btn cupom-btn" data-cupom-pegar href="' + escapar(d.link) + '" target="_blank" rel="noopener sponsored">Ver preço de hoje' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></a>' +
                '<div data-cupom-passos aria-live="polite"></div>' +
                '<p class="cupom-nota">O código libera aqui depois que você abre a oferta pelo botão.</p>' +
              '</div>';
            /* Com cupom, o botão do bloco é o principal: sem CTA
               duplicado logo abaixo, só o aviso de pagamento. A
               barra fixa também vira "Liberar cupom e ver oferta"
               e revela o mesmo passo a passo (ver abaixo). */
            ctaPrecoHtml = '<p class="det-aviso">' + fraseCompraFinalizada(d.link, false, d.microGenerico) + ' \u2014 o nome do vendedor aparece na p\u00e1gina da oferta.</p>';
          }
          /* Assinatura do veredito com a data real de verificacao
             de cada produto (ficha 'Preco conferido'; sem ficha,
             a data do resumo; sem registro, 15/12/2026). */
          var dataVeredito = '';
          if (extra && extra.ficha) {
            extra.ficha.forEach(function (linha) {
              if (linha[0] === 'Preço conferido') dataVeredito = linha[1];
            });
          }
          if (!dataVeredito && extra && extra.resumo) {
            var achouData = extra.resumo.match(/preço conferido em (\d{2}\/\d{2}\/\d{4})/i);
            if (achouData) dataVeredito = achouData[1];
          }
          if (!dataVeredito) dataVeredito = '16/12/2026';
          /* Veredito editorial: selo de curadoria, nota real (quando
             o card traz avaliacao verificada), pontos fortes vindos
             dos beneficios do produto, preco/economia em linha
             propria e assinatura com a data de conferencia. */
          var vereditoHtml = '';
          if (extra && extra.resumo) {
            var ledeVeredito = extra.resumo.replace(/\s*Preço conferido em \d{2}\/\d{2}\/\d{4}\.?$/i, '');
            var pontosVeredito = beneficios.map(function (b) {
              var achou = String(b).match(/<b>([^<]+)<\/b>/);
              return achou ? achou[1].replace(/:\s*$/, '') : null;
            }).filter(function (t) { return t; });
            var notaVeredito = d.avaliacao ? d.avaliacao.split(' ')[0] : '';
            var seloCuradoria = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5c0 4.6-3 8.4-7 10-4-1.6-7-5.4-7-10V6z"/><path d="m9 12 2 2 4-4.5"/></svg>';
            vereditoHtml =
              '<section class="det-veredito" id="det-veredito" aria-label="Veredito da curadoria">' +
                '<div class="v-cab"><span class="v-selo" aria-hidden="true">' + seloCuradoria + '</span>' +
                '<div class="v-cab-txt"><p class="det-kicker"><span class="v-num" data-num aria-hidden="true"></span> · Curadoria ShopifyOferta</p>' +
                '<h3 class="v-titulo">Veredito da curadoria</h3></div>' +
                (notaVeredito
                  ? '<div class="v-nota"><b>★ ' + escapar(notaVeredito) + '</b><span>nota de quem comprou</span></div>'
                  : '') +
                '</div>' +
                '<div class="v-corpo">' +
                  '<p class="v-lede">' + escapar(ledeVeredito) + '</p>' +
                  (pontosVeredito.length
                    ? '<ul class="v-pontos">' + pontosVeredito.map(function (t) {
                        return '<li>' + escapar(t) + '</li>';
                      }).join('') + '</ul>'
                    : '') +
                  '<div class="v-preco">' +
                    (d.deTexto ? '<s>' + escapar(d.deTexto) + '</s>' : '') +
                    '<b>' + escapar(d.porTexto) + (d.pixPrincipal ? ' no Pix' : '') + '</b>' +
                    (d.off ? '<span class="v-off">−' + escapar(d.off.replace('% OFF', '%')) + (d.pixPrincipal ? ' no Pix' : ' OFF') + '</span>' : '') +
                    (d.economia > 0 ? '<span class="v-eco">Você economiza ' + reais(d.economia) + '</span>' : '') +
                  '</div>' +
                '</div>' +
                '<div class="v-rodape">' + seloCuradoria +
                  '<span class="v-assinatura">Curadoria ShopifyOferta</span>' +
                  '<span class="v-sep" aria-hidden="true">·</span>' +
                  '<span class="v-data">preço conferido em ' + dataVeredito + '</span>' +
                  '<span class="v-conf">Seleção verificada</span>' +
                '</div>' +
              '</section>';
          }
          detCorpo.innerHTML =
            '<nav class="det-nav" aria-label="Ir para uma parte desta oferta">' +
              '<button type="button" class="ativo" aria-current="true" data-ir="det-preco">Preço e economia</button>' +
              '<button type="button" data-ir="det-vale-pena">Por que vale a pena</button>' +
              '<button type="button" data-ir="det-atencao">Vale saber antes</button>' +
              ((provaHtml || provaCampeaoHtml) ? '<button type="button" data-ir="det-prova">Quem comprou avaliou</button>' : '') +
              (fichaHtml ? '<button type="button" data-ir="det-ficha">Ficha rápida</button>' : '') +
              '<button type="button" data-ir="det-faq">Perguntas frequentes</button>' +
            '</nav>' +
             '<div class="det-grade' + (precoPrimeiro ? ' det-preco-primeiro' : '') + (precoTopo ? ' det-preco-topo' : '') + '"><div class="det-esq"><div class="det-galeria"><div class="det-foto' +
            (card.querySelector('.foto.foto-clara') ? ' foto-clara' : '') + '">' + seloDet + midia + setas + contador + '</div>' + thumbs + '</div></div><div class="det-dir">' +
            '<h2 class="det-titulo" id="det-titulo">' + escapar(d.nome) + '</h2>' +
            (meta ? '<div class="det-meta">' + meta + '</div>' : '') +
            '<div class="det-preco-caixa" id="det-preco"' + (precoClicavel ? ' data-preco-clicavel' : '') + '>' +
              '<div class="det-preco-cab"><span class="det-num" data-num aria-hidden="true"></span>' +
              '<div><p class="det-kicker">' + escapar(textoConferencia(card.getAttribute('data-produto'))) + '</p><h3>Preço e economia</h3></div>' +
              (d.off ? '<span class="det-preco-off">−' + escapar(d.off.replace('% OFF', '%')) + (d.pixPrincipal ? ' no Pix' : ' OFF') + '</span>' : '') +
              '</div>' +
              (d.deTexto ? '<span class="det-de">' + escapar(d.deTexto) + '</span>' : '') +
              '<div class="det-por-linha"><span class="det-por">' + escapar(d.porTexto) + '</span>' +
              (d.pixPrincipal ? '<span class="det-por-pix">no Pix</span>' : '') + '</div>' +
              (condicoes ? '<div class="det-condicoes">' + condicoes + '</div>' : '') +
              cupomHtml +
              (ctaPrecoHtml + economiaHtml) +
            '</div></div></div>' +
            provaCampeaoHtml +
            vereditoHtml +
            '<section class="det-secao" id="det-vale-pena">' + cabSecao('Pontos fortes', 'Por que vale a pena') + '<ul class="det-lista">' +
              beneficios.map(function (b) {
                return '<li><span class="ic ok" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.5 5 5 10-11"/></svg></span><span>' + b + '</span></li>';
              }).join('') +
            '</ul></section>' +
            historiaHtml +
            '<section class="det-secao" id="det-atencao">' + cabSecao('Antes de fechar', 'Vale saber antes de comprar') + '<ul class="det-lista">' +
              vale.map(function (v) {
                return '<li><span class="ic atencao" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4 2.5 20h19z"/><path d="M12 10v4.5"/><circle cx="12" cy="17.2" r=".6" fill="currentColor"/></svg></span><span>' + v + '</span></li>';
              }).join('') +
            '</ul></section>' + provaHtml + fichaHtml + comoComprarHtml + faqHtml +
            (relacionados ? '<section class="det-secao">' + cabSecao('Continue explorando', 'Você também pode gostar') + '<div class="det-rel">' + relacionados + '</div></section>' : '');

          /* Numeracao das secoes na ordem real da pagina (sem buraco
             quando um produto nao tem historia, avaliacao ou ficha)
             e o mesmo numero na navegacao fixa. */
          Array.prototype.forEach.call(detCorpo.querySelectorAll('[data-num]'), function (el, i) {
            el.textContent = ('0' + (i + 1)).slice(-2);
          });
          /* Se o vídeo não reproduzir por qualquer motivo, a foto
             real do produto entra no lugar — sem erro de mídia e
             sem placeholder quebrado. */
          function ligarFallbackVideo(videoEl) {
            if (!videoEl) return;
            function trocarPelaFoto() {
              if (!videoEl.parentNode) return;
              var imgFallback = document.createElement('img');
              imgFallback.src = d.img;
              imgFallback.alt = d.imgAlt || ('Foto do produto: ' + d.nome);
              videoEl.parentNode.replaceChild(imgFallback, videoEl);
              classificarFoto(imgFallback, fotoEl);
            }
            videoEl.addEventListener('error', trocarPelaFoto);
            var fonteVideo = videoEl.querySelector('source');
            if (fonteVideo) fonteVideo.addEventListener('error', trocarPelaFoto);
            /* Sem erro visível: se o vídeo não começar a tocar,
               a foto real do produto fica no lugar dele. */
            setTimeout(function () {
              if (videoEl.parentNode && videoEl.readyState < 2) trocarPelaFoto();
            }, 5000);
          }
          ligarFallbackVideo(detCorpo.querySelector('.det-foto video'));

          var rodapeFato = d.pixPrincipal ? 'no Pix' : (condPix || condFato);
          if (/^Chegará amanhã \(16\/12\) grátis/.test(rodapeFato || '')) rodapeFato = 'Chegará amanhã (16/12) grátis';
          var rodapeFrete = !condPix && /Frete grátis/i.test(condFato);
          detRodape.innerHTML =
            '<div class="det-rodape-in"><div class="det-rodape-preco">' +
              (d.deTexto ? '<s>' + escapar(d.deTexto) + '</s>' : '') +
              '<b>' + escapar(d.porTexto) + '</b>' +
              (rodapeFato
                ? (rodapeFato === 'Frete grátis com cupom'
                  ? '<button type="button" class="frete-rodape" data-frete-cupom aria-expanded="false" aria-label="Frete grátis com cupom — toque para ver como funciona">' + escapar(rodapeFato) + '</button>'
                  : '<span' + (rodapeFrete ? ' class="frete-rodape"' : '') + '>' + escapar(rodapeFato) + '</span>')
                : '') +
            '</div>' +
            (d.semLink
              ? '<span class="btn btn-sem-link" aria-disabled="true">Link da oferta em preparação</span>'
              : '<a class="btn' + (cupom ? ' btn-cupom-rodape' : '') + '"' +
                (cupom ? ' data-cupom-pegar' : '') +
                ' href="' + escapar(d.link) + '" target="_blank" rel="noopener sponsored">' +
                'Ver preço de hoje' +
                '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg></a>' +
                '<p class="ir-produto det-rodape-ir">' + '<span>' + microtextoBotao(d.link, d.microGenerico) + '</span></p>') +
            '</div>';

          classificarFotos(detCorpo, '.det-foto img');
          classificarFotos(detCorpo, '.det-thumb-foto img');
          classificarFotos(detCorpo, '.rel-foto img');
          Array.prototype.forEach.call(detCorpo.querySelectorAll('.rel-card'), function (botao) {
            botao.addEventListener('click', function () {
              abrirDetalhe(cards[parseInt(botao.getAttribute('data-rel'), 10)], botao);
            });
          });

          /* Cupom anti-desvio: o clique (bloco ou barra fixa) abre
             o link de afiliado em nova aba — âncora normal, sem
             preventDefault — e SÓ ENTÃO injeta aqui o passo a passo
             de ativação (e decodifica/mostra o código, se houver
             código digitável, já copiando para a área de
             transferência). Antes do clique, nada disso existe no
             DOM. Clicar de novo só reabre a oferta pelo nosso link. */
          if (cupom) {
            var blocoCupom = detCorpo.querySelector('[data-cupom-bloco]');
            var campoCupom = detCorpo.querySelector('[data-cupom-campo]');
            var dicaCupom = detCorpo.querySelector('[data-cupom-dica]');
            var codigoCupom = detCorpo.querySelector('[data-cupom-codigo]');
            var copiarCupom = detCorpo.querySelector('[data-cupom-copiar]');
            var passosCupom = detCorpo.querySelector('[data-cupom-passos]');
            var codigoRevelado = '';
            var timerCopiadoCampo = null;
            /* Próximo passo do cupom sem código, na mesma instrução
               do passo a passo revelado — usado no aviso e na dica
               quando a pessoa toca no campo já liberado. */
            var passoCupom =
              cupom.instrucao === 'seguir-loja'
                ? { aviso: 'Volte à aba da oferta e siga a loja na página do produto para ativar o cupom.',
                    dica: 'Toque para voltar à oferta e seguir a loja na página do produto',
                    aria: 'Cupom liberado — toque para voltar à oferta e seguir a loja na página do produto' }
                : cupom.instrucao === 'aplicar-e-ir-para-produto'
                ? { aviso: ((lojaParceiraDe(d.link) && lojaParceiraDe(d.link).nome === 'Shopee') ? 'Volte à aba da oferta e aplique o cupom na página do produto.' : 'Na aba da oferta, toque primeiro em Aplicar cupom e depois em Ir para produto.'),
                    dica: 'Toque para voltar à oferta e aplicar o cupom',
                    aria: 'Cupom liberado — toque para voltar à oferta e aplicar o cupom' }
                : cupom.instrucao === 'aplicar-na-pagina'
                ? { aviso: 'Volte à aba da oferta e toque em Aplicar no cupom.',
                    dica: 'Toque para voltar à oferta e aplicar o cupom',
                    aria: 'Cupom liberado — toque para voltar à oferta e aplicar o cupom' }
                : cupom.instrucao === 'ativar-na-pagina'
                ? { aviso: 'Volte à aba da oferta e toque em Ativar no cupom.',
                    dica: 'Toque para voltar à oferta e ativar o cupom',
                    aria: 'Cupom liberado — toque para voltar à oferta e ativar o cupom' }
                : cupom.plataforma === 'shopee'
                ? { aviso: 'Volte à aba da oferta e ative o cupom da loja na página do produto.',
                    dica: 'Toque para voltar à oferta e ativar o cupom',
                    aria: 'Cupom liberado — toque para voltar à oferta e ativar o cupom' }
                : { aviso: 'Volte à aba da oferta, toque em Ver cupons disponíveis e ative o cupom.',
                    dica: 'Toque para voltar à oferta e ativar o cupom',
                    aria: 'Cupom liberado — toque para voltar à oferta e ativar o cupom' };
            function copiarCodigoCupom(avisar, mostrarNoCampo) {
              if (!codigoRevelado) return;
              function copiado() {
                if (copiarCupom) {
                  copiarCupom.textContent = 'Copiado ✓';
                  setTimeout(function () { copiarCupom.textContent = 'Copiar código'; }, 2400);
                }
                if (mostrarNoCampo && codigoCupom) {
                  codigoCupom.textContent = 'Copiado ✓';
                  codigoCupom.classList.add('copiado');
                  clearTimeout(timerCopiadoCampo);
                  timerCopiadoCampo = setTimeout(function () {
                    codigoCupom.textContent = codigoRevelado;
                    codigoCupom.classList.remove('copiado');
                  }, 2400);
                }
                /* Toda copia bem-sucedida do codigo (botao, campo
                   ou a automatica ao liberar) dispara o evento. */
                if (typeof clarity === 'function') {
                  try { clarity('event', 'cupom_copiado'); } catch (e) {}
                }
                if (avisar) {
                  mostrarToast('Código copiado — cole no carrinho da aba que abriu.');
                }
              }
              function copiaManual() {
                var campo = document.createElement('textarea');
                campo.value = codigoRevelado;
                campo.setAttribute('readonly', '');
                campo.style.position = 'fixed';
                campo.style.opacity = '0';
                document.body.appendChild(campo);
                campo.select();
                try { document.execCommand('copy'); copiado(); }
                catch (e) { if (avisar) mostrarToast('Copie o código: ' + codigoRevelado); }
                document.body.removeChild(campo);
              }
              if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(codigoRevelado).then(copiado, copiaManual);
              } else {
                copiaManual();
              }
            }
            function revelarCupom(origemBarraFixa) {
              if (!blocoCupom || blocoCupom.classList.contains('revelado')) return;
              blocoCupom.classList.add('revelado');
              var cadeadoCupom = blocoCupom.querySelector('.cupom-campo svg');
              if (cadeadoCupom) {
                cadeadoCupom.outerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m8.5 12.5 2.5 2.5 4.5-5.5"/></svg>';
              }
              codigoRevelado = decodificarCodigoCupom(cupom);
              if (codigoCupom) {
                if (codigoRevelado) {
                  codigoCupom.textContent = codigoRevelado;
                  codigoCupom.setAttribute('aria-label', 'Código do cupom: ' + codigoRevelado);
                  if (copiarCupom) copiarCupom.hidden = false;
                  if (campoCupom) {
                    campoCupom.setAttribute('aria-label',
                      'Código do cupom: ' + codigoRevelado + ' — toque para copiar o código');
                  }
                } else {
                  codigoCupom.textContent = 'Cupom liberado ✓';
                  codigoCupom.classList.add('liberado');
                  codigoCupom.setAttribute('aria-label', 'Cupom liberado');
                  if (campoCupom) campoCupom.setAttribute('aria-label', passoCupom.aria);
                  if (dicaCupom) {
                    dicaCupom.textContent = passoCupom.dica;
                    dicaCupom.hidden = false;
                  }
                }
              }
              var passo2 = codigoRevelado
                ? 'Cole o <b>código acima</b> no carrinho dessa aba para aplicar o desconto.'
                : (cupom.instrucao === 'seguir-loja'
                  ? ((lojaParceiraDe(d.link) && lojaParceiraDe(d.link).nome === 'Shopee') ? 'Na página do produto, <b>siga a loja</b> para ativar o cupom' : 'Depois de tocar em <b>\u201cIr para produto\u201d</b>, <b>siga a loja</b> na página do produto para ativar o cupom') +
                    (cupom.valor && !cupom.semValorNaInstrucao ? ' de <b>' + escapar(cupom.valor) + '</b>' : '') +
                    (cupom.condicao ? ' (' + (cupom.liberacao ? escapar(cupom.liberacao) + ', ' : '') + escapar(cupom.condicao) : '') +
                    (cupom.detalhe ? ', ' + escapar(cupom.detalhe) : '') +
                    (validadeTexto ? ', ' + escapar(validadeTexto) : '') +
                    (cupom.condicao ? ')' : '') +
                    (cupom.liberacao ? ', antes de aplicar no carrinho.' : '.')
                  : cupom.instrucao === 'aplicar-e-ir-para-produto'
                  ? 'Confira no carrinho se o desconto do cupom foi aplicado antes de finalizar.'
                  : cupom.instrucao === 'aplicar-na-pagina'
                  ? '<b>Toque em “Aplicar”</b> no cupom' +
                    (cupom.nome ? ' <b>' + escapar(cupom.nome) + '</b>' : '') +
                    (cupom.valor ? ' de <b>' + escapar(cupom.valor) + '</b>' : '') +
                    ' na página do produto que abriu pelo nosso link' +
                    (precoCupom > 0 ? ' para pagar <b>' + reais(precoCupom) + '</b>' : '') + '.'
                  : (cupom.instrucao === 'ativar-na-pagina'
                  ? '<b>Toque em “Ativar”</b> na página do produto que abriu pelo nosso link para ativar o cupom' +
                    (cupom.valor ? ' de <b>' + escapar(cupom.valor) + '</b>' : '') +
                    (cupom.condicao ? ' (' + (cupom.liberacao ? escapar(cupom.liberacao) + ', ' : '') + escapar(cupom.condicao) : '') +
                    (validadeTexto ? ', ' + escapar(validadeTexto) : '') +
                    (cupom.condicao ? ')' : '') + '.'
                  : (cupom.plataforma === 'shopee'
                  ? '<b>Ative o cupom da loja</b> na página do produto.'
                  : 'Nela, toque em <b>“Ver cupons disponíveis”</b> e <b>ative o cupom</b>.')));
              if (passosCupom) {
                passosCupom.innerHTML =
                  '<div class="cupom-passos"><ol>' +
                  '<li><span class="cupom-passo-num" aria-hidden="true">1</span><span>' +
                  ((lojaParceiraDe(d.link) && lojaParceiraDe(d.link).nome === 'Shopee')
                    ? 'Na página que abrir pelo nosso link, você já está na oferta — ative o cupom da loja antes de finalizar.'
                    : (cupom.instrucao === 'aplicar-e-ir-para-produto'
                    ? 'Na tela que abrir, toque primeiro em Aplicar cupom e depois em Ir para produto — o desconto aparece no carrinho.'
                    : 'Na tela que abriu pelo nosso link, toque em <b>\u201cIr para produto\u201d</b> para chegar à página deste item.')) +
                  '</span></li>' +
                  '<li><span class="cupom-passo-num" aria-hidden="true">2</span><span>' + passo2 + '</span></li>' +
                  '<li><span class="cupom-passo-num" aria-hidden="true">3</span><span>Finalize a compra <b>nessa mesma aba</b> para o desconto valer.</span></li>' +
                  '</ol>' +
                  '<p class="cupom-aviso-final">' +
                  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m4.5 12.5 5 5 10-11"/></svg>' +
                  '<span>Finalize a compra na aba que abriu para garantir o desconto desta oferta.</span></p></div>';
              }
              var notaCupom = blocoCupom.querySelector('.cupom-nota');
              if (notaCupom) notaCupom.hidden = true;
              Array.prototype.forEach.call(
                document.querySelectorAll('[data-cupom-pegar]'), function (botao) {
                  trocarRotuloBotao(botao, 'Abrir a oferta de novo');
                });
              if (codigoRevelado) copiarCodigoCupom(false);
              /* Veio da barra fixa: traz o bloco liberado para a
                 vista, para a pessoa ler os passos ao voltar da aba
                 da loja. */
              if (origemBarraFixa && blocoCupom.scrollIntoView) {
                setTimeout(function () {
                  blocoCupom.scrollIntoView({
                    behavior: reduzMovimento ? 'auto' : 'smooth', block: 'center'
                  });
                }, 60);
              }
            }
            Array.prototype.forEach.call(
              document.querySelectorAll('[data-cupom-pegar]'), function (botao) {
                botao.addEventListener('click', function () {
                  revelarCupom(botao.classList.contains('btn-cupom-rodape'));
                });
              });
            /* Veio do botão do card: o clique já abriu o nosso
               link em nova aba, então o cupom libera aqui. */
            if (card.getAttribute('data-revelar-cupom') === '1') {
              card.removeAttribute('data-revelar-cupom');
              revelarCupom(false);
            }
            if (copiarCupom) {
              copiarCupom.addEventListener('click', function (ev) {
                ev.stopPropagation();
                /* Antes da liberacao, o botao orienta; depois,
                   copia o codigo (ou orienta a ativacao quando
                   o cupom nao tem codigo digitavel). */
                if (!blocoCupom || !blocoCupom.classList.contains('revelado')) {
                  mostrarToast('Toque em Ver preço de hoje para liberar o cupom — depois volte aqui e copie o código.');
                  destacarBotaoOferta(blocoCupom ? blocoCupom.querySelector('[data-cupom-pegar]') : null);
                  return;
                }
                if (codigoRevelado) { copiarCodigoCupom(true); return; }
                mostrarToast(passoCupom.aviso);
              });
            }
            /* Toque no campo do cupom (dead tap do Clarity,
               15/12/2026): antes da liberação, só orienta e leva
               ao botão — nada do cupom aparece; liberado com
               código, copia; liberado sem código, reabre a oferta
               pelo nosso link e lembra o próximo passo. */
            function acaoCampoCupom() {
              if (!blocoCupom || !blocoCupom.classList.contains('revelado')) {
                mostrarToast('Toque em Ver preço de hoje para liberar o cupom');
                destacarBotaoOferta(
                  blocoCupom ? blocoCupom.querySelector('[data-cupom-pegar]') : null);
                return;
              }
              if (codigoRevelado) {
                copiarCodigoCupom(true, true);
                return;
              }
              var botaoOferta = blocoCupom.querySelector('[data-cupom-pegar]');
              window.open(botaoOferta ? botaoOferta.href : d.link, '_blank', 'noopener');
              mostrarToast(passoCupom.aviso);
            }
            if (campoCupom) {
              campoCupom.addEventListener('click', function (ev) {
                if (ev.target.closest && ev.target.closest('[data-cupom-copiar]')) return;
                acaoCampoCupom();
              });
              campoCupom.addEventListener('keydown', function (ev) {
                if (ev.target.closest && ev.target.closest('[data-cupom-copiar]')) return;
                if (ev.key === 'Enter' || ev.key === ' ' || ev.key === 'Spacebar') {
                  ev.preventDefault();
                  acaoCampoCupom();
                }
              });
            }
          }

          /* ---------- Galeria: miniaturas, setas, deslize e ampliar ---------- */
          var fotoAtual = d.video ? -1 : 0;
          var fotoEl = detCorpo.querySelector('.det-foto');
          var legendaFoto = detCorpo.querySelector('.det-legenda-foto');
          var ampliarBtn = detCorpo.querySelector('[data-midia="ampliar"]');

          function marcarThumbs() {
            Array.prototype.forEach.call(detCorpo.querySelectorAll('.det-thumb-foto'), function (t) {
              var ehVideo = t.getAttribute('data-midia') === 'video';
              var ativa = ehVideo ? fotoAtual === -1
                                  : parseInt(t.getAttribute('data-foto'), 10) === fotoAtual;
              t.setAttribute('aria-pressed', ativa ? 'true' : 'false');
            });
          }
          function atualizarContador() {
            var c = fotoEl.querySelector('.det-contador');
            if (!c) return;
            c.textContent = (fotoAtual === -1 ? 'Vídeo · ' : (fotoAtual + 1) + ' / ' + fotos.length + ' · ') +
              fotos.length + (fotos.length === 1 ? ' foto' : ' fotos') + (d.video ? ' + vídeo' : '');
          }
          function mostrarFoto(indice) {
            fotoAtual = ((indice % fotos.length) + fotos.length) % fotos.length;
            var f = fotos[fotoAtual];
            fotoEl.classList.remove('ampliada');
            if (ampliarBtn) {
              ampliarBtn.setAttribute('aria-pressed', 'false');
              ampliarBtn.textContent = 'Ampliar foto';
            }
            fotoEl.innerHTML = seloDet +
              '<img class="troca" src="' + escapar(f.src) + '" alt="' +
              escapar('Foto do produto: ' + d.nome + ' — ' + f.rotulo) + '" />' + setas + contador;
            ligarSetas();
            marcarThumbs();
            atualizarContador();
            classificarFoto(fotoEl.querySelector('img'), fotoEl);
            if (legendaFoto) {
              legendaFoto.textContent = 'Foto ' + (fotoAtual + 1) + ' de ' + fotos.length + ' · ' + f.rotulo;
            }
          }
          function mostrarVideo() {
            fotoAtual = -1;
            fotoEl.classList.remove('ampliada');
            if (ampliarBtn) {
              ampliarBtn.setAttribute('aria-pressed', 'false');
              ampliarBtn.textContent = 'Ampliar foto';
            }
            fotoEl.innerHTML = seloDet +
              '<video poster="' + escapar(d.img) +
              '" autoplay muted loop playsinline aria-label="Vídeo do produto: ' + escapar(d.nome) + '"><source src="' + escapar(d.video) + '" type="video/mp4" /></video>' +
              setas + contador;
            ligarFallbackVideo(fotoEl.querySelector('video'));
            ligarSetas();
            marcarThumbs();
            atualizarContador();
            if (legendaFoto) legendaFoto.textContent = 'Vídeo do produto — toque nas miniaturas para ver as fotos';
            var novoVideo = fotoEl.querySelector('video');
            if (novoVideo && reduzMovimento) { novoVideo.removeAttribute('autoplay'); novoVideo.pause(); }
          }
          function ligarSetas() {
            Array.prototype.forEach.call(fotoEl.querySelectorAll('.det-seta'), function (seta) {
              seta.addEventListener('click', function (ev) {
                ev.stopPropagation();
                var passo = parseInt(seta.getAttribute('data-seta'), 10);
                mostrarFoto((fotoAtual === -1 ? 0 : fotoAtual) + passo);
              });
            });
          }
          ligarSetas();

          Array.prototype.forEach.call(detCorpo.querySelectorAll('.det-thumb-foto'), function (thumb) {
            thumb.addEventListener('click', function () {
              if (thumb.getAttribute('data-midia') === 'video') mostrarVideo();
              else mostrarFoto(parseInt(thumb.getAttribute('data-foto'), 10));
            });
          });

          if (ampliarBtn) {
            ampliarBtn.addEventListener('click', function () {
              if (fotoEl.querySelector('video')) mostrarFoto(0);
              var ampliada = fotoEl.classList.toggle('ampliada');
              ampliarBtn.setAttribute('aria-pressed', ampliada ? 'true' : 'false');
              ampliarBtn.textContent = ampliada ? 'Reduzir foto' : 'Ampliar foto';
            });
          }

          /* Deslize lateral na foto principal (celular) */
          var toqueX = null;
          fotoEl.addEventListener('touchstart', function (ev) {
            toqueX = ev.changedTouches[0].clientX;
          }, { passive: true });
          fotoEl.addEventListener('touchend', function (ev) {
            if (toqueX === null || fotos.length < 2) return;
            var delta = ev.changedTouches[0].clientX - toqueX;
            toqueX = null;
            if (Math.abs(delta) < 42) return;
            mostrarFoto((fotoAtual === -1 ? 0 : fotoAtual) + (delta < 0 ? 1 : -1));
          }, { passive: true });

          /* Setas do teclado com o detalhe aberto */
          fotoEl.setAttribute('tabindex', '0');
          fotoEl.setAttribute('role', 'group');
          fotoEl.setAttribute('aria-label', 'Galeria de fotos de ' + d.nome + '. Use as setas para trocar de foto.');
          fotoEl.addEventListener('keydown', function (ev) {
            if (ev.key === 'ArrowRight') { ev.preventDefault(); mostrarFoto((fotoAtual === -1 ? 0 : fotoAtual) + 1); }
            if (ev.key === 'ArrowLeft') { ev.preventDefault(); mostrarFoto((fotoAtual === -1 ? 0 : fotoAtual) - 1); }
            if (ev.key === 'Escape' && fotoEl.classList.contains('ampliada') && ampliarBtn) ampliarBtn.click();
          });

          fotoEl.addEventListener('click', function (ev) {
            if (ev.target && ev.target.tagName === 'IMG' && ampliarBtn) ampliarBtn.click();
          });
          /* Navegacao fixa de secoes: clique rola ate a secao e o
             item ativo (dourado) acompanha a rolagem da pagina;
             a barra rola sozinha para manter o ativo a vista e o
             desvanecimento das bordas indica que ha mais itens. */
          var navDet = detCorpo.querySelector('.det-nav');
          var botoesNav = Array.prototype.slice.call(navDet.querySelectorAll('button'));
          function atualizarFadeNav() {
            navDet.classList.toggle('rolou', navDet.scrollLeft > 6);
            navDet.classList.toggle('no-fim',
              navDet.scrollLeft + navDet.clientWidth >= navDet.scrollWidth - 6);
          }
          function marcarNavAtivo(botao) {
            if (!botao || botao.classList.contains('ativo')) return;
            botoesNav.forEach(function (b) {
              b.classList.remove('ativo');
              b.removeAttribute('aria-current');
            });
            botao.classList.add('ativo');
            botao.setAttribute('aria-current', 'true');
            navDet.scrollTo({
              left: botao.offsetLeft - (navDet.clientWidth - botao.clientWidth) / 2,
              behavior: reduzMovimento ? 'auto' : 'smooth'
            });
          }
          botoesNav.forEach(function (botao) {
            botao.addEventListener('click', function () {
              var alvo = document.getElementById(botao.getAttribute('data-ir'));
              marcarNavAtivo(botao);
              if (alvo) alvo.scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth', block: 'start' });
            });
          });
          navDet.addEventListener('scroll', atualizarFadeNav, { passive: true });
          atualizarFadeNav();
          var navRaf = false;
          caixa.onscroll = function () {
            if (navRaf) return;
            navRaf = true;
            requestAnimationFrame(function () {
              navRaf = false;
              var atual = botoesNav[0];
              botoesNav.forEach(function (b) {
                var alvo = document.getElementById(b.getAttribute('data-ir'));
                if (alvo && alvo.getBoundingClientRect().top <= 175) atual = b;
              });
              marcarNavAtivo(atual);
            });
          };

          var videoDet = detCorpo.querySelector('.det-foto video');
          if (videoDet && reduzMovimento) { videoDet.removeAttribute('autoplay'); videoDet.pause(); }

          fundo.classList.add('aberto');
          document.body.classList.add('travado');
          barra.classList.remove('mostra');
          caixa.scrollTop = 0;
          if (extra && extra.id) {
            try { history.replaceState(null, '', '#produto-' + extra.id); } catch (e) {}
          }
          document.getElementById('det-voltar').focus();
        }

        function fecharDetalhe() {
          fundo.classList.remove('aberto');
          document.body.classList.remove('travado');
          aoRolar();
          var videoDet = detCorpo.querySelector('.det-foto video');
          if (videoDet) videoDet.pause();
          try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
          if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
        }

        document.getElementById('det-voltar').addEventListener('click', fecharDetalhe);
        /* ===== Ciclo Clarity 14/12/2026 20h: toques que respondem =====
           Logo volta ao topo, selo de frete explica e leva ao botão,
           bloco de preço do Nautica leva ao botão. Nenhum código de
           cupom é revelado antes do clique no link de afiliado. */
        function destacarBotaoOferta(botao) {
          if (!botao) return;
          botao.scrollIntoView({
            behavior: reduzMovimento ? 'auto' : 'smooth',
            block: 'center'
          });
          botao.classList.remove('cta-destaque');
          void botao.offsetWidth;
          botao.classList.add('cta-destaque');
          window.setTimeout(function () { botao.classList.remove('cta-destaque'); }, 1900);
          window.setTimeout(function () {
            try { botao.focus({ preventScroll: true }); } catch (e) { botao.focus(); }
          }, reduzMovimento ? 60 : 520);
        }
        function botaoOfertaPerto(el) {
          var card = el.closest ? el.closest('.card') : null;
          if (card) return card.querySelector('.acao .btn');
          return detCorpo.querySelector('.det-cta .btn, .cupom-btn');
        }
        var TEXTO_FRETE_CUPOM = 'Frete grátis com cupom Shopee: em Lojas Oficiais, sem valor mínimo; nas demais lojas, em compras acima de R$ 10 — em fretes de até R$ 20 (acima de R$ 80, até R$ 30), válido até 31/12/2026. Sem o cupom, o frete é cobrado. Confira o valor para o seu CEP na página do produto.';
        document.addEventListener('click', function (ev) {
          var alvo = ev.target;
          if (!alvo.closest) return;
          /* Bloco de preço/economia (Nautica): tocar leva ao botão.
             Cliques nos próprios botões/links internos não entram. */
          var caixaPreco = alvo.closest('[data-preco-clicavel]');
          if (caixaPreco && !alvo.closest('a, button')) {
            destacarBotaoOferta(botaoOfertaPerto(caixaPreco));
            return;
          }
          var linkEconomia = alvo.closest('[data-ir-oferta]');
          if (linkEconomia) {
            ev.preventDefault();
            destacarBotaoOferta(botaoOfertaPerto(linkEconomia));
            return;
          }
          var seloFrete = alvo.closest('[data-frete-cupom]');
          if (!seloFrete) return;
          ev.preventDefault();
          ev.stopPropagation();
          /* Na barra fixa, a explicação abre no selo principal do
             detalhe (mesma caixa de preço), sem inchar a barra. */
          if (seloFrete.closest('#det-rodape')) {
            var seloPrincipal = detCorpo.querySelector('[data-frete-cupom]');
            if (seloPrincipal && seloPrincipal.getAttribute('aria-expanded') !== 'true') {
              seloPrincipal.click();
            } else {
              destacarBotaoOferta(botaoOfertaPerto(seloFrete));
            }
            return;
          }
          var explica = seloFrete.nextElementSibling;
          if (!explica || !explica.classList.contains('frete-explica')) {
            explica = document.createElement('span');
            explica.className = 'frete-explica';
            explica.setAttribute('role', 'note');
            explica.textContent = TEXTO_FRETE_CUPOM;
            seloFrete.insertAdjacentElement('afterend', explica);
          }
          var abrir = seloFrete.getAttribute('aria-expanded') !== 'true';
          seloFrete.setAttribute('aria-expanded', abrir ? 'true' : 'false');
          explica.hidden = !abrir;
          if (abrir) {
            /* Primeiro a explicação entra na tela (o toque pode vir
               da barra fixa, longe da caixa de preço); um instante
               para ler, depois rola até o "Ver oferta" e destaca. */
            explica.scrollIntoView({
              behavior: reduzMovimento ? 'auto' : 'smooth',
              block: 'center'
            });
            var botao = botaoOfertaPerto(seloFrete);
            window.setTimeout(function () { destacarBotaoOferta(botao); }, reduzMovimento ? 60 : 1500);
          }
        });
        /* Logo do cabeçalho: fecha o detalhe aberto (se houver) e
           volta ao topo da página inicial, no PC e no celular. */
        function voltarAoTopoPelaLogo(botaoLogo) {
          if (fundo.classList.contains('aberto')) fecharDetalhe();
          try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
          window.scrollTo({ top: 0, behavior: reduzMovimento ? 'auto' : 'smooth' });
          var logoCabecalho = document.getElementById('logo-topo');
          try { (logoCabecalho || botaoLogo).focus({ preventScroll: true }); } catch (e) {}
        }
        ['logo-topo', 'logo-detalhe'].forEach(function (idLogo) {
          var botaoLogo = document.getElementById(idLogo);
          if (botaoLogo) {
            botaoLogo.addEventListener('click', function () { voltarAoTopoPelaLogo(botaoLogo); });
          }
        });

        document.getElementById('det-fav').addEventListener('click', function () {
          if (cardAtual) alternarFav(cardAtual, this);
        });
        document.getElementById('det-share').addEventListener('click', function () {
          if (cardAtual) compartilharOferta(cardAtual);
        });
        fundo.addEventListener('click', function (ev) {
          if (ev.target === fundo) fecharDetalhe();
        });
        document.addEventListener('keydown', function (ev) {
          if (!fundo.classList.contains('aberto')) return;
          if (ev.key === 'Escape') fecharDetalhe();
          if (ev.key === 'Tab') {
            var focaveis = Array.prototype.slice.call(
              caixa.querySelectorAll('button, a[href], summary, [tabindex]:not([tabindex="-1"])')
            ).filter(function (el) { return el.offsetParent !== null; });
            if (!focaveis.length) return;
            var primeiro = focaveis[0];
            var ultimo = focaveis[focaveis.length - 1];
            if (ev.shiftKey && document.activeElement === primeiro) { ev.preventDefault(); ultimo.focus(); }
            else if (!ev.shiftKey && document.activeElement === ultimo) { ev.preventDefault(); primeiro.focus(); }
          }
        });

        function abrirPorNome(chave, origem) {
          for (var i = 0; i < cards.length; i++) {
            if ((cards[i].getAttribute('data-nome') || '').indexOf(chave) !== -1) {
              abrirDetalhe(cards[i], origem);
              return;
            }
          }
        }
        var heroDetalhes = document.getElementById('hero-detalhes');
        if (heroDetalhes) {
          heroDetalhes.addEventListener('click', function () {
            abrirPorNome('prancha alisadora mondial', heroDetalhes);
          });
        }
        /* Oferta do dia inteira clicável: tocar na foto (ou em qualquer
           parte do card) abre o detalhe da Prancha P-20. Os botões
           "Ver oferta" e "Ver detalhes" mantêm o clique próprio. */
          var ofertaDia = document.querySelector('.oferta-dia');
          if (ofertaDia) {
            ['.od-nome', '.od-precos'].forEach(function (selOd) {
              var elOd = ofertaDia.querySelector(selOd);
              if (!elOd) return;
              elOd.classList.add('abre-detalhe');
              elOd.setAttribute('tabindex', '0');
              elOd.setAttribute('role', 'button');
              elOd.setAttribute('aria-label', 'Ver detalhes da oferta: Prancha Alisadora Mondial Golden Rose P-20 Bivolt');
              elOd.addEventListener('keydown', function (ev) {
                if (ev.key === 'Enter' || ev.key === ' ') {
                  ev.preventDefault();
                  abrirPorNome('prancha alisadora mondial', elOd);
                }
              });
            });
          var odFoto = ofertaDia.querySelector('.od-foto');
          if (odFoto) {
            odFoto.setAttribute('tabindex', '0');
            odFoto.setAttribute('role', 'button');
            odFoto.setAttribute('aria-label', 'Ver detalhes da oferta: Prancha Alisadora Mondial Golden Rose P-20 Bivolt');
            odFoto.addEventListener('keydown', function (ev) {
              if (ev.key === 'Enter' || ev.key === ' ') {
                ev.preventDefault();
                abrirPorNome('prancha alisadora mondial', odFoto);
              }
            });
          }
          ofertaDia.addEventListener('click', function (ev) {
            if (ev.target.closest && ev.target.closest('a, button')) return;
            abrirPorNome('prancha alisadora mondial', odFoto || heroDetalhes);
          });
        }
        Array.prototype.forEach.call(document.querySelectorAll('.top3 button'), function (botao) {
          botao.addEventListener('click', function () {
            abrirPorNome(botao.getAttribute('data-abrir'), botao);
          });
        });

        // Link direto para o detalhe: #produto-<id>
        if (location.hash.indexOf('#produto-') === 0) {
          var alvoId = location.hash.replace('#produto-', '');
          for (var i = 0; i < cards.length; i++) {
            var extra = detalheDe(cards[i]);
            if (extra && extra.id === alvoId) { abrirDetalhe(cards[i], null); break; }
          }
        }

        // Vídeos dos cards: tocam sozinhos, sem som e em loop; pausam fora da tela
        var videos = Array.prototype.slice.call(document.querySelectorAll('.foto video'));
        videos.forEach(function (v) {
          function removerVideoQuebrado() { if (v.parentNode) v.parentNode.removeChild(v); }
          v.addEventListener('error', removerVideoQuebrado);
          var fonteCard = v.querySelector('source');
          if (fonteCard) fonteCard.addEventListener('error', removerVideoQuebrado);
        });
        if (videos.length) {
          if (reduzMovimento) {
            videos.forEach(function (v) { v.removeAttribute('autoplay'); v.pause(); });
          } else if ('IntersectionObserver' in window) {
            var observador = new IntersectionObserver(function (entradas) {
              entradas.forEach(function (e) {
                if (e.isIntersecting) { e.target.play().catch(function () {}); }
                else { e.target.pause(); }
              });
            }, { threshold: 0.15 });
            videos.forEach(function (v) { observador.observe(v); });
          }
        }

        /* ---------- Busca com sugestões ---------- */
        var sugestoes = document.getElementById('sugestoes');
        var sugestaoAtiva = -1;
        var sugestoesCards = [];
        busca.setAttribute('role', 'combobox');
        busca.setAttribute('aria-expanded', 'false');
        busca.setAttribute('aria-controls', 'sugestoes');
        busca.setAttribute('aria-autocomplete', 'list');
        function fecharSugestoes() {
          if (!sugestoes) return;
          sugestoes.hidden = true;
          sugestoes.innerHTML = '';
          sugestaoAtiva = -1;
          sugestoesCards = [];
          busca.setAttribute('aria-expanded', 'false');
          busca.removeAttribute('aria-activedescendant');
        }
        function mostrarSugestoes() {
          if (!sugestoes) return;
          var termo = normalizar(busca.value.trim());
          if (termo.length < 2) { fecharSugestoes(); return; }
          sugestoesCards = cards.filter(function (c) {
            return bateBusca(c, termo);
          }).slice(0, 6);
          if (!sugestoesCards.length) { fecharSugestoes(); return; }
          sugestaoAtiva = -1;
          sugestoes.innerHTML = sugestoesCards.map(function (c, i) {
            var d = dadosDoCard(c);
            /* Resultado da busca ja com botao de compra (revisao
               Claude 15/12/2026): foto/nome/preco abrem o
               detalhe; o botao sai direto pelo nosso link. */
            return '<div class="sugestao" role="option" id="sugestao-' + i + '" aria-selected="false" data-indice="' + i + '">' +
              '<button type="button" class="sug-main" aria-label="Ver detalhes: ' + escapar(d.nome) + '">' +
              ((d.imgCard || d.img)
                ? '<img src="' + escapar(d.imgCard || d.img) + '" alt="" loading="lazy" decoding="async" width="800" height="800" />'
                : '<span class="sug-sem-foto" aria-hidden="true">Foto em preparação</span>') +
              '<span class="s-nome">' + escapar(d.nomeCurto) + '</span>' +
              '<span class="s-preco"><b>' + escapar(d.porTexto) + '</b>' +
              (d.off ? '<span>−' + escapar(d.off.replace('% OFF', '%')) + '</span>' : '') + '</span></button>' +
              (d.semLink
                ? '<span class="s-acao"><span class="sug-comprar sug-sem-link" aria-disabled="true">Link da oferta em preparação</span></span></div>'
                : '<span class="s-acao"><a class="sug-comprar" href="' + escapar(d.link) + '" target="_blank" rel="noopener sponsored">Ver preço de hoje</a>' +
                  '<span class="sug-comissao">Posso receber comissão, sem custo extra para você.</span></span></div>');
          }).join('');
          sugestoes.hidden = false;
          busca.setAttribute('aria-expanded', 'true');
          Array.prototype.forEach.call(sugestoes.querySelectorAll('.sugestao'), function (item) {
            item.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
            var principal = item.querySelector('.sug-main');
            if (principal) principal.addEventListener('click', function () {
              var card = sugestoesCards[parseInt(item.getAttribute('data-indice'), 10)];
              fecharSugestoes();
              if (card) abrirDetalhe(card, busca);
            });
            var comprar = item.querySelector('.sug-comprar');
            if (comprar) comprar.addEventListener('click', function () {
              var card = sugestoesCards[parseInt(item.getAttribute('data-indice'), 10)];
              fecharSugestoes();
              /* Com cupom, o detalhe abre nesta aba ja liberado,
                 igual ao botao do card; o link abre em nova aba. */
              if (card && cupomDoCard(card)) {
                card.setAttribute('data-revelar-cupom', '1');
                abrirDetalhe(card, busca);
              }
            });
          });
        }
        function destacarSugestao(indice) {
          var botoes = sugestoes ? sugestoes.querySelectorAll('.sugestao') : [];
          if (!botoes.length) return;
          sugestaoAtiva = (indice + botoes.length) % botoes.length;
          Array.prototype.forEach.call(botoes, function (b, i) {
            b.classList.toggle('ativa', i === sugestaoAtiva);
            b.setAttribute('aria-selected', i === sugestaoAtiva ? 'true' : 'false');
          });
          busca.setAttribute('aria-activedescendant', 'sugestao-' + sugestaoAtiva);
        }
        busca.addEventListener('input', mostrarSugestoes);
        busca.addEventListener('focus', mostrarSugestoes);
        busca.addEventListener('blur', function () { setTimeout(fecharSugestoes, 140); });
        busca.addEventListener('keydown', function (ev) {
          if (!sugestoes || sugestoes.hidden) return;
          if (ev.key === 'ArrowDown') { ev.preventDefault(); destacarSugestao(sugestaoAtiva + 1); }
          else if (ev.key === 'ArrowUp') { ev.preventDefault(); destacarSugestao(sugestaoAtiva - 1); }
          else if (ev.key === 'Escape') { fecharSugestoes(); }
          else if (ev.key === 'Enter' && sugestaoAtiva >= 0 && sugestoesCards[sugestaoAtiva]) {
            ev.preventDefault();
            var card = sugestoesCards[sugestaoAtiva];
            fecharSugestoes();
            abrirDetalhe(card, busca);
          }
        });
        limpar.addEventListener('click', fecharSugestoes);

        /* Buscas populares e atalhos do estado vazio */
        Array.prototype.forEach.call(document.querySelectorAll('.buscas-populares button'), function (botao) {
          botao.addEventListener('click', function () {
            busca.value = botao.getAttribute('data-termo');
            selecionarCategoria('todos');
            aplicar();
            fecharSugestoes();
            document.getElementById('selecao').scrollIntoView({ behavior: reduzMovimento ? 'auto' : 'smooth', block: 'start' });
          });
        });
        Array.prototype.forEach.call(document.querySelectorAll('[data-vazio-cat]'), function (botao) {
          botao.addEventListener('click', function () {
            busca.value = '';
            filtroRapido = '';
            filtros.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
            selecionarCategoria(botao.getAttribute('data-vazio-cat'));
            aplicar();
            irAoTopoDaArea();
          });
        });


        /* ---------- Site de primeira linha: ranking, mega-categorias e acabamento ---------- */
        var ranking = document.getElementById('ranking');
        if (ranking) {
          var topEco = cards.map(function (c) { return { card: c, d: dadosDoCard(c) }; })
            .filter(function (x) { return x.d.economia > 0 && !x.d.semVitrine; })
            .sort(function (a, b) { return b.d.economia - a.d.economia; })
            .slice(0, 3);
          ranking.innerHTML = topEco.map(function (x, i) {
            return '<button type="button" class="rank-linha" data-rank="' + cards.indexOf(x.card) + '" aria-label="Ver detalhes: ' + escapar(x.d.nome) + '">' +
              '<span class="rank-num" aria-hidden="true">0' + (i + 1) + '</span>' +
              '<span class="rank-foto-caixa"><img class="rank-foto" src="' + escapar(x.d.imgCard || x.d.img) + '" alt="" loading="lazy" decoding="async" width="800" height="800" /></span>' +
              '<span><span class="rank-nome">' + escapar(x.d.nomeCurto) + '</span>' +
              '<span class="rank-sub">de ' + escapar(x.d.deTexto) + ' por ' + (x.d.menorNoPix ? reais(x.d.menor) + ' no Pix' : escapar(x.d.porTexto)) + (x.d.off ? ' · −' + escapar(x.d.off.replace('% OFF', '%')) : '') + '</span></span>' +
              '<span class="rank-eco"><b>−' + reais(x.d.economia) + '</b><span>de economia</span></span></button>';
          }).join('');
          classificarFotos(ranking, '.rank-foto');
          Array.prototype.forEach.call(ranking.querySelectorAll('.rank-linha'), function (botao) {
            botao.addEventListener('click', function () {
              abrirDetalhe(cards[parseInt(botao.getAttribute('data-rank'), 10)], botao);
            });
          });
        }
        function irParaCategoria(cat) {
          busca.value = '';
          filtroRapido = '';
          filtros.forEach(function (o) { o.setAttribute('aria-pressed', 'false'); });
          selecionarCategoria(cat);
          aplicar();
          irAoTopoDaArea();
        }
        Array.prototype.forEach.call(document.querySelectorAll('[data-mega]'), function (tile) {
          tile.addEventListener('click', function () { irParaCategoria(tile.getAttribute('data-mega')); });
        });
        Array.prototype.forEach.call(document.querySelectorAll('[data-foot-cat]'), function (botao) {
          botao.addEventListener('click', function () { irParaCategoria(botao.getAttribute('data-foot-cat')); });
        });
        var progresso = document.getElementById('progresso');
        function aoRolarPremium() {
          var max = document.documentElement.scrollHeight - window.innerHeight;
          if (progresso) progresso.style.width = (max > 0 ? Math.min(100, window.scrollY / max * 100) : 0) + '%';
        }
        window.addEventListener('scroll', aoRolarPremium, { passive: true });
        aoRolarPremium();

        /* ---------- Animação premium ---------- */
        (function animacaoPremium() {
          if (reduzMovimento || !('IntersectionObserver' in window)) {
            document.documentElement.classList.remove('animar');
            return;
          }
          document.documentElement.classList.add('animar');
          document.documentElement.classList.add('animacao-pronta');

          /* H1 do hero + títulos de seção, palavra a palavra */
          var titulos = document.querySelectorAll('.hero h1, .secao-cab h2, .grade-cab h2');
          Array.prototype.forEach.call(titulos, function (h2) {
            var indice = 0;
            function dividir(no) {
              Array.prototype.slice.call(no.childNodes).forEach(function (filho) {
                if (filho.nodeType === 3) {
                  var frag = document.createDocumentFragment();
                  filho.textContent.split(/(\s+)/).forEach(function (parte) {
                    if (!parte) return;
                    if (/^\s+$/.test(parte)) { frag.appendChild(document.createTextNode(' ')); return; }
                    var span = document.createElement('span');
                    span.className = 'palavra';
                    span.style.setProperty('--i', indice++);
                    span.textContent = parte;
                    frag.appendChild(span);
                  });
                  no.replaceChild(frag, filho);
                } else if (filho.nodeType === 1) dividir(filho);
              });
            }
            dividir(h2);
          });

          var observador = new IntersectionObserver(function (entradas) {
            var lote = 0;
            entradas.forEach(function (entrada) {
              if (!entrada.isIntersecting) return;
              var el = entrada.target;
              if (el.classList.contains('card') || el.classList.contains('revela')) {
                el.style.setProperty('--atraso', Math.min(lote, 5) * 55 + 'ms');
                lote++;
                el.classList.add('entra');
              } else {
                el.classList.add('visivel');
              }
              observador.unobserve(el);
            });
          }, { threshold: 0, rootMargin: '0px 0px 160px 0px' });
          Array.prototype.forEach.call(titulos, function (titulo) {
            if (titulo.tagName === 'H1') {
              /* H1 revela na carga, sem esperar rolagem. */
              requestAnimationFrame(function () {
                requestAnimationFrame(function () { titulo.classList.add('visivel'); });
              });
            } else {
              observador.observe(titulo);
            }
          });
          Array.prototype.forEach.call(document.querySelectorAll('.card'), function (card) {
            observador.observe(card);
          });
          /* Blocos flagship entram em cascata ao rolar. */
          Array.prototype.forEach.call(
            document.querySelectorAll('.mega-tile, .conf-item, .cc-passo, .cc-nota, .top3 button, .ranking'),
            function (bloco) {
              bloco.classList.add('revela');
              observador.observe(bloco);
            });

          /* Segurança: mesmo sem rolagem (captura integral, salto por
             âncora, observador que não dispara), nada fica oculto —
             depois de 2,6s tudo que restou revela de uma vez. */
          var timerSeguro = null;
          function revelarSeguro() {
            Array.prototype.forEach.call(document.querySelectorAll('.card:not(.entra), .revela:not(.entra)'), function (card) {
              card.classList.add('entra');
              observador.unobserve(card);
            });
            Array.prototype.forEach.call(titulos, function (titulo) {
              titulo.classList.add('visivel');
              observador.unobserve(titulo);
            });
          }
          function agendarSeguro() {
            if (timerSeguro) clearTimeout(timerSeguro);
            timerSeguro = setTimeout(revelarSeguro, 2600);
          }
          agendarSeguro();

          /* Reanimação após filtrar: quem está na tela entra em
             cascata; quem está fora volta a esperar a rolagem. */
          window.__reanimarCards = function (visiveis) {
            agendarSeguro();
            var lote = 0;
            visiveis.forEach(function (card) {
              card.classList.remove('entra');
              void card.offsetWidth;
              var r = card.getBoundingClientRect();
              if (r.top < window.innerHeight && r.bottom > 0) {
                card.style.setProperty('--atraso', Math.min(lote, 5) * 45 + 'ms');
                lote++;
                card.classList.add('entra');
                observador.unobserve(card);
              } else {
                observador.observe(card);
              }
            });
          };

          /* Parallax discreto: Oferta do Dia e categorias (máx. 14px) */
          var alvosParallax = Array.prototype.slice.call(
            document.querySelectorAll('.od-foto, .mega-tile'));
          var pendente = false;
          function aplicarParallax() {
            pendente = false;
            var centro = window.innerHeight / 2;
            alvosParallax.forEach(function (el) {
              var r = el.getBoundingClientRect();
              if (r.bottom < 0 || r.top > window.innerHeight) return;
              var desvio = (r.top + r.height / 2 - centro) / window.innerHeight;
              var px = Math.max(-14, Math.min(14, -desvio * 28));
              el.style.setProperty('--parallax', px.toFixed(1) + 'px');
            });
          }
          window.addEventListener('scroll', function () {
            if (!pendente) { pendente = true; requestAnimationFrame(aplicarParallax); }
          }, { passive: true });
          aplicarParallax();
        })();

        classificarFotos(document, '.od-foto img');
        classificarFotos(document, '.mega-tile img');

        aplicar();
      })();
;
/* "Ver a seleção de hoje" (Clarity 15/12/2026: dead click):
         rola suavemente até #selecao, move o foco para o título
         do catálogo e acende o anel temporário no título e no
         primeiro card visível — resposta inequívoca mesmo quando
         o catálogo já está parcialmente visível no PC. Com
         prefers-reduced-motion: só foco e rolagem direta. */
      (function () {
        var link = document.querySelector('.hero-ver-selecao');
        var alvo = document.getElementById('selecao');
        if (!link || !alvo) return;
        var titulo = alvo.querySelector('h2');
        if (!titulo) return;
        if (!titulo.hasAttribute('tabindex')) titulo.setAttribute('tabindex', '-1');
        var temporizador = null;
        var cliqueAtual = 0;
        function acenderDestaque(primeiro) {
          titulo.classList.remove('resposta-selecao');
          if (primeiro) primeiro.classList.remove('resposta-selecao');
          void titulo.offsetWidth;
          titulo.classList.add('resposta-selecao');
          if (primeiro) primeiro.classList.add('resposta-selecao');
          if (temporizador) clearTimeout(temporizador);
          temporizador = setTimeout(function () {
            titulo.classList.remove('resposta-selecao');
            if (primeiro) primeiro.classList.remove('resposta-selecao');
            temporizador = null;
          }, 1500);
        }
        link.addEventListener('click', function (ev) {
          if (ev.button !== 0 || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey) return;
          ev.preventDefault();
          var reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          try {
            if (window.location.hash !== '#selecao') {
              window.history.pushState(null, '', '#selecao');
            }
          } catch (e) {}
          var primeiro = null;
          var cards = document.querySelectorAll('#lista .card');
          for (var i = 0; i < cards.length; i++) {
            var estilo = window.getComputedStyle(cards[i]);
            if (estilo.display !== 'none' && estilo.visibility !== 'hidden' &&
                cards[i].getBoundingClientRect().width > 0) {
              primeiro = cards[i];
              break;
            }
          }
          if (primeiro) primeiro.classList.add('entra');
          var meuClique = ++cliqueAtual;
          alvo.scrollIntoView({ behavior: reduzido ? 'auto' : 'smooth', block: 'start' });
          try { titulo.focus({ preventScroll: true }); }
          catch (e) { titulo.focus(); }
          if (!reduzido) {
            /* Acende já no clique (resposta imediata, mesmo com o
               catálogo já parcialmente visível) e reacende ao
               chegar, para o anel ficar ~1,5s no destino mesmo
               quando a rolagem suave é longa. Clicar de novo
               responde de novo. */
            acenderDestaque(primeiro);
            var inicio = Date.now();
            var ultimoY = window.pageYOffset;
            var ultimoMovimento = inicio;
            var vigiarChegada = function () {
              if (meuClique !== cliqueAtual) return;
              var agora = Date.now();
              var margem = parseFloat(window.getComputedStyle(alvo).scrollMarginTop) || 0;
              var chegou = Math.abs(alvo.getBoundingClientRect().top - margem) <= 4;
              if (chegou && agora - inicio > 80) { acenderDestaque(primeiro); return; }
              if (window.pageYOffset !== ultimoY) {
                ultimoY = window.pageYOffset;
                ultimoMovimento = agora;
              } else if (agora - inicio > 300 && agora - ultimoMovimento > 250) {
                return; /* rolagem interrompida pela pessoa */
              }
              if (agora - inicio > 4000) return;
              window.requestAnimationFrame(vigiarChegada);
            };
            window.requestAnimationFrame(vigiarChegada);
          }
        });
      })();
