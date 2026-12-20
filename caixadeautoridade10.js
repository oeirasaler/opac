/* ========================================================== 
   Authority BOX / OPAC
   Miguel Mimoso Correia CC-BY-NC-SA
   Infobox de autores com Wikidata e Wikipédia.
   ========================================================== */

(function () {
  'use strict';

  const CONFIG = {
    version: '1.6.0',
    titulo: 'Autor principal',
    notaFinal: '<strong>Fontes: Wikidata e Wikipédia</strong><br>Informação de origem externa.',
    cacheMinutos: 15,
    langs: ['pt', 'pt-br', 'en', 'fr', 'es'],

    papeis: [
      'Autor',
      'Co-autor',
      'Tradutor',
      'Editor literário',
      'Introdução',
      'Ilustrador',
      'Prefácio',
      'Seleção',
      'Organizador',
      'Coordenador',
      'Compilador',
      'Comentador',
      'Anotador',
      'Adaptador'
    ],

    externalIds: [
      { prop: 'P214', label: 'VIAF', url: 'https://viaf.org/viaf/$1' },
      { prop: 'P1005', label: 'BNP', url: 'https://urn.bnportugal.gov.pt/nca/unimarc-authorities/html?id=$1' },
      { prop: 'P244', label: 'LoC', url: 'https://id.loc.gov/authorities/names/$1' },
      { prop: 'P268', label: 'BnF', url: 'https://catalogue.bnf.fr/ark:/12148/cb$1' },
      { prop: 'P227', label: 'GND', url: 'https://d-nb.info/gnd/$1' }
    ]
  };

  const cacheQID = new Map();
  const cacheWikidata = new Map();
  const cacheLabels = new Map();
  const cacheWikipedia = new Map();

  // Inicializar mesmo quando o ficheiro é carregado depois de DOMContentLoaded.
  function arrancarAutoridataBox() {
    setTimeout(function () {
      initAutoridataBox().catch(function (erro) {
        console.error('[Authority BOX] Falha na inicialização:', erro);
      });
    }, 500);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', arrancarAutoridataBox, { once: true });
  } else {
    arrancarAutoridataBox();
  }

  async function initAutoridataBox() {
    if (!location.pathname.endsWith('/opac-detail.pl') || document.getElementById('authoritybox-rbmo')) return;
    const link = autorPrincipal();
    if (!link || link.origin !== location.origin) return;
    const authid = extrairAuthId(link.href);
    if (!authid) return;
    const qid = await obterQID(authid);
    if (!qid) return;
    const html = await construirCartaoComWikidata(qid, {
      authid, nome: limparNomeAutor(link.textContent)
    });
    if (html) criarCaixa(html);
  }

  function autorPrincipal() {
    const seletor = 'a[href*="opac-search.pl"], a[href*="opac-authoritiesdetail.pl"]';
    const principal = el => /^(?:autor(?:a|es)?(?: principal)?|por|by|main author|author)$/.test(normalizarTexto(el?.textContent));
    const raiz = document.querySelector("#catalogue_detail_biblio") || document;
    // Parar no primeiro campo principal, mesmo sem ligação de autoridade.
    for (const tr of raiz.querySelectorAll('tr')) {
      if (tr.cells.length >= 2 && principal(tr.cells[0])) return tr.cells[1].querySelector(seletor);
    }
    for (const dt of raiz.querySelectorAll('dt')) {
      if (principal(dt)) return dt.nextElementSibling?.matches('dd') ? dt.nextElementSibling.querySelector(seletor) : null;
    }
    for (const bloco of raiz.querySelectorAll('.results_summary, .author, .authors, .biblio-details p, .biblio-details li')) {
      if (bloco.closest('.contributor, .contributors, .subject, .subjects, .author_secondary, .secondary_author')) continue;
      const rotulo = bloco.querySelector(':scope > .label, :scope > strong, :scope > span:first-child');
      if (!principal(rotulo)) {
        if (!bloco.matches('.author') || bloco.querySelector('.label')) continue;
        const prefixo = normalizarTexto(bloco.firstChild?.nodeType === 3 ? bloco.firstChild.textContent : '');
        if (prefixo && !principal(bloco.firstChild)) continue;
      }
      return [...bloco.querySelectorAll(seletor)].find(a => !a.closest('.contributor, .contributors, .secondary_author, .author_secondary')) || null;
    }
    return null;
  }

  function limparNomeAutor(texto) {
    let nome = limparTexto(texto);

    CONFIG.papeis.forEach(function (papel) {
      const re = new RegExp(',?\\s*' + escapeRegExp(papel) + '\\s*$', 'i');
      nome = nome.replace(re, '');
    });

    return limparTexto(nome);
  }

  function extrairAuthId(url) {
    try {
      const u = new URL(url, location.origin);
      const direto = u.searchParams.get('authid');
      if (direto && /^\d+$/.test(direto)) return direto;
      const q = u.searchParams.get('q') || '';
      if (/^\d+$/.test(q)) return q;
      const indice = u.searchParams.get('idx') || '';
      const match = q.match(/^(?:an|an,ext|authid):?\s*(\d+)$/i);
      if (match) return match[1];
      if (/^an(?:,ext)?$/i.test(indice) && /^\d+$/.test(q)) return q;
      return null; // Uma pesquisa textual por autor não é um authid.
    } catch (e) {
      return null;
    }
  }

  async function obterQID(authid) {
    if (cacheQID.has(authid)) return cacheQID.get(authid);

    try {
      const url = '/cgi-bin/koha/opac-authoritiesdetail.pl?authid=' +
        encodeURIComponent(authid) +
        '&marc=1';

      const response = await fetch(url, {
        credentials: 'same-origin',
        cache: 'no-store'
      });

      if (!response.ok) {
        cacheQID.set(authid, null);
        return null;
      }

      const html = await response.text();
      const qid = extrairQIDWikidata(html);

      cacheQID.set(authid, qid);

      return qid;
    } catch (e) {
      console.warn('Autoridata: erro ao obter QID', authid, e);
      cacheQID.set(authid, null);
      return null;
    }
  }

  function extrairQIDWikidata(html) {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    doc.querySelectorAll('script,style,noscript,template,nav,footer').forEach(el => el.remove());
    const ids = new Set();
    function lerCampo(texto) {
      if (!/\bwikidata\b/i.test(texto)) return;
      for (const m of texto.matchAll(/\bQ[1-9]\d*\b/gi)) ids.add(m[0].toUpperCase());
    }
    // As apresentações MARC do Koha podem distribuir os subcampos por várias linhas.
    for (const el of doc.querySelectorAll('td,th,span,div,br,li,p,tr,dt,dd')) el.prepend(' ');
    const texto = limparTexto(doc.body.textContent);
    const campos = texto.split(/(?=\b017\b|\b\d{3}\b\s*(?:[A-ZÀ-Ú]|[0-9#_ |]{0,3}[$‡|]))/);
    for (const campo of campos) if (/^017\b/.test(campo)) lerCampo(campo);
    for (const el of doc.querySelectorAll('tr,li,p,pre,.tag,.field,.marc_field,.auth_subfield,div')) {
      if (el.matches('div') && el.querySelector('div,table,ul,ol')) continue;
      const t = limparTexto(el.textContent);
      if (/^(?:017\b|wikidata\b|[$‡|]a\s*Q\d+|Q\d+\b)/i.test(t) && t.length < 450) lerCampo(t);
    }
    for (const a of doc.querySelectorAll('a[href]')) {
      const m = a.getAttribute('href').match(/^https?:\/\/(?:www\.)?wikidata\.org\/(?:wiki|entity)\/(Q[1-9]\d*)\/?(?:[?#].*)?$/i);
      if (m && !a.closest('header, .newsitem, #opacheader, #opaccredits')) ids.add(m[1].toUpperCase());
    }
    return ids.size === 1 ? [...ids][0] : null;
  }

  async function dadosAutor(entidade) {
    const props = ['P27','P21','P19','P20','P106'];
    const grupos = props.map(p => (entidade.claims?.[p] || [])
      .filter(c => c.rank !== 'deprecated').map(c => c.mainsnak?.datavalue?.value?.id)
      .filter(id => /^Q[1-9]\d*$/.test(id)));
    const ids = [...new Set(grupos.flat())];
    const labels = {};
    for (let i=0; i<ids.length; i+=50) Object.assign(labels, await obterLabels(ids.slice(i,i+50)));
    const [pais,genero,nasc,morte,profissao] = grupos.map(g =>
      [...new Set(g.map(id => labels[id]).filter(Boolean))].join(', '));
    const inicio = obterDataClaim(entidade,'P2031');
    const fim = obterDataClaim(entidade,'P2032');
    const atividade = inicio && fim ? (inicio === fim ? inicio : inicio + ' a ' + fim)
      : inicio || (fim ? 'até ' + fim : obterDataClaim(entidade,'P1317'));
    return [
      ['Nacionalidade', pais],
      ['Género', genero.charAt(0).toUpperCase() + genero.slice(1)],
      ['Nascimento', [obterDataClaim(entidade,'P569'),nasc].filter(Boolean).join(', ')],
      ['Morte', [obterDataClaim(entidade,'P570'),morte].filter(Boolean).join(', ')],
      ['Profissão', profissao],
      ['Atividade', atividade]
    ].filter(([,valor]) => valor);
  }

  async function obterEntidade(qid) {
    if (cacheWikidata.has(qid)) return cacheWikidata.get(qid);

    const key = 'autoridata_' + CONFIG.version + '_wd_' + qid;
    const cached = lerSessionCache(key);

    if (cached !== undefined) {
      cacheWikidata.set(qid, cached);
      return cached;
    }

    try {
      const url = 'https://www.wikidata.org/wiki/Special:EntityData/' +
        encodeURIComponent(qid) +
        '.json';

      const response = await fetch(url);

      if (!response.ok) {
        cacheWikidata.set(qid, null);
        return null;
      }

      const data = await response.json();
      const entidade = data.entities[qid];

      if (!entidade || 'missing' in entidade) {
        cacheWikidata.set(qid, null);
        return null;
      }

      cacheWikidata.set(qid, entidade);
      gravarSessionCache(key, entidade);

      return entidade;
    } catch (e) {
      console.warn('Autoridata: erro Wikidata', qid, e);
      cacheWikidata.set(qid, null);
      return null;
    }
  }

  async function construirCartaoComWikidata(qid, autor) {
    const entidade = await obterEntidade(qid);
    if (!entidade) return '';
    const label = obterTextoMultilingue(entidade.labels) || autor.nome || qid;
    const descricao = obterDescricaoPT(entidade);
    const imagem = obterValorClaim(entidade, 'P18');
    const dados = await dadosAutor(entidade);
    const wikipediaInfo = obterWikipediaInfo(entidade);
    const resumoWikipedia = wikipediaInfo?.lang === 'pt' ? await obterResumoWikipedia(wikipediaInfo) : null;
    const externos = obterIdentificadoresExternos(entidade);
    let html = '<article class="authoritybox-rbmo-card authoritybox-rbmo-card-main">';

    html += '<div class="authoritybox-rbmo-top">';

    if (imagem) {
      html +=
        '<div class="authoritybox-rbmo-photo">' +
          '<img src="' + escapeAttr(imagemCommons(imagem)) + '" alt="">' +
        '</div>';
    } else {
      html +=
        '<div class="authoritybox-rbmo-photo authoritybox-rbmo-photo-empty">' +
          '<span>' + escapeHtml(iniciais(label)) + '</span>' +
        '</div>';
    }

    html +=
      '<div class="authoritybox-rbmo-heading">' +
        '<div class="authoritybox-rbmo-name">' + escapeHtml(label) + '</div>' +
        (descricao ? '<div class="authoritybox-rbmo-desc">' + escapeHtml(descricao) + '</div>' : '') +
      '</div>' +
    '</div>';

    if (dados.length) {
      html += '<dl class="authoritybox-rbmo-facts">';
      for (const [campo,valor] of dados) {
        html += '<div><dt>' + escapeHtml(campo) + '</dt><dd>' + escapeHtml(valor) + '</dd></div>';
      }
      html += '</dl>';
    }
    html += cartaoObras(autor.authid);
    html += avisoIdiomas(wikipediaInfo);
    if (resumoWikipedia && resumoWikipedia.extract) {
      html += sinopseWikipedia(wikipediaInfo, resumoWikipedia, false);
    } else if (wikipediaInfo && wikipediaInfo.url) {
      html += '<div class="authoritybox-rbmo-links authoritybox-rbmo-links-main">';
      html += '<a class="authoritybox-rbmo-btn authoritybox-rbmo-btn-wikipedia" href="' + escapeAttr(wikipediaInfo.url) + '" target="_blank" rel="noopener">Ler mais na Wikipédia</a>';
      html += '</div>';
    }

    html += '<div class="authoritybox-rbmo-links authoritybox-rbmo-links-external">';
    html += '<a class="authoritybox-rbmo-btn authoritybox-rbmo-btn-small" href="https://www.wikidata.org/wiki/' + escapeAttr(qid) + '" target="_blank" rel="noopener">Wikidata</a>';

    externos.forEach(function (ext) {
      html += '<a class="authoritybox-rbmo-btn authoritybox-rbmo-btn-small" href="' + escapeAttr(ext.url) + '" target="_blank" rel="noopener">' + escapeHtml(ext.label) + '</a>';
    });

    html += '</div>';
    html += '</article>';

    return html;
  }

  function obterTextoMultilingue(obj) {
    if (!obj) return '';

    for (const lang of CONFIG.langs) {
      if (obj[lang] && obj[lang].value) return obj[lang].value;
    }

    return '';
  }

  function obterDescricaoPT(entidade) {
    if (!entidade.descriptions) return '';
    if (entidade.descriptions.pt && entidade.descriptions.pt.value) return entidade.descriptions.pt.value;
    if (entidade.descriptions['pt-br'] && entidade.descriptions['pt-br'].value) return entidade.descriptions['pt-br'].value;
    if (entidade.descriptions.en && entidade.descriptions.en.value) return entidade.descriptions.en.value;
    return '';
  }

  function obterValorClaim(entidade, prop) {
    try {
      return entidade.claims[prop][0].mainsnak.datavalue.value;
    } catch (e) {
      return null;
    }
  }

  function obterDataClaim(entidade, prop) {
    try {
      const valor = entidade.claims[prop][0].mainsnak.datavalue.value;
      return formatarDataWikidata(valor.time, valor.precision);
    } catch (e) {
      return '';
    }
  }

  function formatarDataWikidata(time, precision) {
    if (!time) return '';

    const match = time.match(/^([+-])(\d{4,})-(\d{2})-(\d{2})/);
    if (!match) return '';

    const sinal = match[1];
    const ano = match[2];
    const mes = match[3];
    const dia = match[4];

    if (sinal === '-') return ano + ' a.C.';
    if (precision >= 11) return dia + '/' + mes + '/' + ano;
    if (precision === 10) return mes + '/' + ano;
    if (precision === 9) return ano;

    return ano;
  }

  async function obterLabels(ids) {
    const resultado = {};
    const porBuscar = ids.filter(function (id) {
      return id && !cacheLabels.has(id);
    });

    if (porBuscar.length) {
      try {
        const url =
          'https://www.wikidata.org/w/api.php?action=wbgetentities&ids=' +
          encodeURIComponent(porBuscar.join('|')) +
          '&props=labels&languages=pt|pt-br|en|fr|es&format=json&origin=*';

        const response = await fetch(url);
        const data = await response.json();

        Object.keys(data.entities || {}).forEach(function (id) {
          const entidade = data.entities[id];
          let label = '';

          for (const lang of CONFIG.langs) {
            if (entidade.labels && entidade.labels[lang]) {
              label = entidade.labels[lang].value;
              break;
            }
          }

          cacheLabels.set(id, label || '');
        });
      } catch (e) {
        console.warn('Autoridata: erro ao obter labels', e);
      }
    }

    ids.forEach(function (id) {
      resultado[id] = cacheLabels.get(id) || '';
    });

    return resultado;
  }

  // Só artigos da Wikipédia ligados à própria entidade.
  function obterWikipediaInfo(entidade) {
    const sites = entidade && entidade.sitelinks;
    if (!sites) return null;
    const pt = sites.ptwiki;
    if (pt && pt.title) return artigoWikipedia('pt', pt.title);

    const artigos = [];
    for (const [lang, nome] of [['en', 'Inglês'], ['es', 'Espanhol'], ['fr', 'Francês']]) {
      const entrada = sites[lang + 'wiki'];
      if (entrada && entrada.title) artigos.push({ ...artigoWikipedia(lang, entrada.title), nome });
    }
    if (!artigos.length) return null;
    return { artigos };
  }

  function artigoWikipedia(lang, title) {
    return { lang, title, url: 'https://' + lang + '.wikipedia.org/wiki/' +
      encodeURIComponent(title.replace(/ /g, '_')) };
  }

  function cartaoObras(authid) {
    return '<a class="rbmo-obras" hidden href="/cgi-bin/koha/opac-search.pl?idx=an,ext&amp;q=' + encodeURIComponent(authid) + '">' +
      '<span class="rbmo-livros"><svg aria-hidden="true" width="22" height="22" viewBox="0 0 23 22">' +
      '<path d="M1 2h5v18H1zM7 2h5v18H7zM13 4l4-1 4 16-4 1zM1 6h5M7 16h5M16 16l4-1"/></svg></span>' +
      '<span class="rbmo-obra-texto"><span class="rbmo-obra-titulo">Obras no catálogo</span>' +
      '<span class="rbmo-total">Ver títulos relacionados</span></span>' +
      '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18"><path d="M2 9h14m-6-6 6 6-6 6"/></svg></a>';
  }

  function ativarRecolha(raiz) {
    const cabecalho = raiz.querySelector('#authoritybox-rbmo-header, .authority-entity-header');
    const corpo = raiz.querySelector('#authoritybox-rbmo-content, .authority-entity-content');
    const fontes = raiz.querySelector('#authoritybox-rbmo-source, .authority-entity-source');
    if (!cabecalho || !corpo || !fontes || cabecalho.querySelector('.rbmo-recolher')) return;
    if (!corpo.id) corpo.id = raiz.id + '-content';
    if (!fontes.id) fontes.id = raiz.id + '-source';
    const botao = document.createElement('button');
    botao.type = 'button';
    botao.className = 'rbmo-recolher';
    botao.setAttribute('aria-controls', corpo.id + ' ' + fontes.id);
    botao.innerHTML = '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20">' +
      '<path d="M4 10h12"/><path class="rbmo-vertical" d="M10 4v12"/></svg>';
    const nome = cabecalho.firstElementChild.textContent.trim();
    function mostrar(aberta) {
      corpo.hidden = fontes.hidden = !aberta;
      botao.setAttribute('aria-expanded', String(aberta));
      botao.title = aberta ? 'Minimizar' : 'Expandir';
      botao.setAttribute('aria-label', botao.title + ' (' + nome + ')');
    }
    mostrar(true);
    botao.addEventListener('click', () => mostrar(corpo.hidden));
    cabecalho.appendChild(botao);
  }

  function ativarCartao(raiz) {
    if (!raiz) return;
    if (!document.getElementById('rbmo-obras-css')) {
      const css = document.createElement('style');
      css.id = 'rbmo-obras-css';
      css.textContent = `
        #authoritybox-rbmo > [hidden],#authority-entity-opac > [hidden] {display:none!important}
        #authoritybox-rbmo-header,#authority-entity-opac .authority-entity-header {gap:8px;padding-block:9px}
        #authority-entity-opac .authority-entity-authid {margin-left:auto}
        :is(#authoritybox-rbmo,#authority-entity-opac) button.rbmo-recolher {
          display:inline-flex!important;align-items:center;justify-content:center;flex:0 0 34px;
          width:34px!important;height:34px!important;padding:0!important;margin:0!important;
          border-radius:9px!important;border:1px solid #c9deeb!important;background:#edf6fb!important;
          color:#105883!important;box-shadow:none!important;cursor:pointer}
        :is(#authoritybox-rbmo,#authority-entity-opac) button.rbmo-recolher:hover {background:#d6ebf7!important}
        button.rbmo-recolher:focus-visible {outline:2px solid #105883!important;outline-offset:2px}
        button.rbmo-recolher svg {stroke:currentColor;stroke-width:2;stroke-linecap:round;fill:none}
        button.rbmo-recolher[aria-expanded="true"] .rbmo-vertical {display:none}
        :is(#authoritybox-rbmo,#authority-entity-opac) a.rbmo-obras {
          display:flex!important;align-items:center;gap:11px;width:100%!important;max-width:420px;box-sizing:border-box;
          padding:12px!important;margin:13px 0!important;background:#e7f3fb!important;border:1px solid #bedbea!important;
          border-radius:11px!important;box-shadow:none!important;text-decoration:none!important;
          color:#105883!important;white-space:normal!important;text-align:left;line-height:1.35!important}
        :is(#authoritybox-rbmo,#authority-entity-opac) a.rbmo-obras[hidden] {display:none!important}
        :is(#authoritybox-rbmo,#authority-entity-opac) a.rbmo-obras:hover {background:#d9ecf9!important;border-color:#76accd!important}
        a.rbmo-obras:focus-visible {outline:2px solid #105883!important;outline-offset:3px}
        a.rbmo-obras::after,a.rbmo-obras::before {content:none!important}
        a.rbmo-obras svg {fill:none;stroke:#105883;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;flex:none}
        a.rbmo-obras .rbmo-livros {display:grid;place-items:center;flex:none;width:39px;height:39px;border-radius:10px;background:#cfe7f7}
        a.rbmo-obras .rbmo-obra-texto {flex:1;min-width:0;overflow-wrap:anywhere}
        a.rbmo-obras .rbmo-obra-titulo {display:block;font-weight:700!important;font-size:14px!important;color:#105883!important}
        a.rbmo-obras .rbmo-total {display:block;margin-top:3px;font-size:12px!important;font-weight:400!important;color:#325870!important}
        #authoritybox-rbmo .authoritybox-rbmo-btn-wikipedia,#authority-entity-opac .authority-entity-summary a {font-size:12px!important}
      `;
      document.head.appendChild(css);
    }
    ativarRecolha(raiz);
    ativarIdiomas(raiz);
    const link = raiz.querySelector('a.rbmo-obras');
    if (link) atualizarTotalObras(link);
  }

  async function atualizarTotalObras(link) {
    let total;
    try {
      total = await obterTotalObras(link);
    } catch (_) {
      // Manter a ligação se o serviço de contagem estiver indisponível.
    }
    if (total === 0 || total === 1) {
      link.remove();
      return;
    }
    const destino = link.querySelector('.rbmo-total');
    if (destino && Number.isSafeInteger(total) && total > 1) {
      destino.textContent = total.toLocaleString('pt-PT') + ' títulos relacionados';
    }
    link.hidden = false;
  }

  async function obterTotalObras(link) {
    const url = new URL(link.href);
    if (url.origin !== location.origin || url.pathname !== '/cgi-bin/koha/opac-search.pl') return;
    const chave = 'rbmo_obras_' + CONFIG.version + '_' + url.search;
    let total = lerSessionCache(chave);
    if (!Number.isSafeInteger(total) || total < 0) {
      url.searchParams.set('format', 'rss');
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 6500);
      try {
        const resposta = await fetch(url.href, {signal:ctrl.signal, credentials:'same-origin', mode:'same-origin'});
        if (!resposta.ok) return;
        const final = new URL(resposta.url || url.href);
        if (resposta.redirected && final.pathname === '/cgi-bin/koha/opac-detail.pl' &&
            /^\d+$/.test(final.searchParams.get('biblionumber'))) {
          total = 1;
        } else {
          const xml = new DOMParser().parseFromString(await resposta.text(), 'application/xml');
          if (xml.querySelector('parsererror')) return;
          const campo = xml.getElementsByTagNameNS('*','totalResults')[0];
          const valor = campo?.textContent.trim();
          if (!valor || !/^\d+$/.test(valor)) return;
          total = Number(valor);
          if (!Number.isSafeInteger(total)) return;
        }
        gravarSessionCache(chave, total);
      } catch (_) {
        // A pesquisa permanece disponível mesmo sem contagem.
        return;
      } finally { clearTimeout(timer); }
    }
    return total;
  }

  function avisoIdiomas(info) {
    if (!info || !info.artigos) return '';
    const artigos = info.artigos;
    const botoes = artigos.map(a =>
      '<button type="button" aria-pressed="false" aria-controls="rbmo-wp-painel" data-lang="' +
      a.lang + '" data-title="' + escapeAttr(a.title) + '">' + escapeHtml(a.nome) + '</button>'
    ).join('');
    if (!document.getElementById('rbmo-wp-css')) {
      const css = document.createElement('style');
      css.id = 'rbmo-wp-css';
      css.textContent = `
        #rbmo-wp-cartao {margin:14px 0;border:1px solid #d5e2ec;border-radius:13px;
          background:#fff;box-shadow:0 2px 5px rgba(21,62,90,.045);text-align:left;overflow:hidden}
        #rbmo-wp-cartao .rbmo-wp-topo {background:#f3f8fc;padding:13px}
        #rbmo-wp-cartao .rbmo-wp-nota {margin:6px 0 11px;color:#40586b!important;font-size:12px!important;line-height:1.35!important}
        #rbmo-wp-cartao .rbmo-wp-lista {display:flex;gap:5px;flex-wrap:wrap;max-width:340px}
        #rbmo-wp-cartao .rbmo-wp-lista button {appearance:none;display:inline-flex!important;align-items:center;
          justify-content:center;flex:1 0 auto;min-height:36px;max-width:100%;margin:0!important;
          padding:6px!important;cursor:pointer;font:inherit;font-size:12px!important;font-weight:600!important;
          line-height:1.35!important;letter-spacing:normal;text-transform:none!important;overflow-wrap:anywhere;
          border:1px solid #b9cfdf!important;border-radius:8px!important;background:#fff!important;
          color:#10577f!important;-webkit-text-fill-color:currentColor!important;text-shadow:none!important;
          box-shadow:none!important;opacity:1!important}
        #rbmo-wp-cartao .rbmo-wp-lista button:hover {background:#e4eff7!important;border-color:#487b9b!important}
        #rbmo-wp-cartao .rbmo-wp-lista button[aria-pressed="true"] {background:#105883!important;
          color:#fff!important;-webkit-text-fill-color:#fff!important;border-color:#105883!important;
          box-shadow:inset 0 -3px 0 #083c5c!important}
        #rbmo-wp-cartao :focus-visible {outline:2px solid #154968!important;outline-offset:2px}
        #rbmo-wp-painel:empty {display:none!important}
        #rbmo-wp-painel {font-size:12px;overflow-wrap:anywhere}
      `;
      document.head.appendChild(css);
    }
    return '<div id="rbmo-wp-cartao"><div class="rbmo-wp-topo">' +
      '<div class="rbmo-wp-nota">Artigo da Wikipédia indisponível em português. ' +
      (artigos.length === 1 ? 'Selecione a língua para ler a sinopse.' : 'Escolha uma língua para ler a sinopse.') +
      '</div><div class="rbmo-wp-lista" role="group" aria-label="Língua da sinopse">' + botoes +
      '</div></div></div><div id="rbmo-wp-painel" aria-live="polite" aria-atomic="true"></div>';
  }

  // Todas as línguas usam a mesma estrutura e os estilos da página em que aparecem.
  function sinopseWikipedia(artigo, resumo, ficha) {
    const caixa = ficha ? 'authority-entity-summary' : 'authoritybox-rbmo-wikipedia-summary';
    const titulo = ficha ? 'authority-entity-mini-title' : 'authoritybox-rbmo-wikipedia-label';
    const classe = ficha ? 'authority-entity-btn' : 'authoritybox-rbmo-btn authoritybox-rbmo-btn-wikipedia';
    const lang = escapeAttr(artigo.lang);
    const texto = resumo?.extract
      ? '<p lang="' + lang + '">' + escapeHtml(resumo.extract) + '</p>'
      : '<p>Não foi possível carregar a sinopse. Selecione novamente a língua para voltar a tentar.</p>';
    const link = '<a class="' + classe + '" href="' + escapeAttr(artigo.url) + '" hreflang="' + lang +
      '" target="_blank" rel="noopener noreferrer">Ler mais</a>';
    return '<div class="' + caixa + '"><div class="' + titulo + '">Wikipédia</div>' + texto +
      (ficha ? link : '<div class="authoritybox-rbmo-links authoritybox-rbmo-links-main">' + link + '</div>') +
      '</div>';
  }

  function ativarIdiomas(raiz) {
    const painel = raiz?.querySelector('#rbmo-wp-painel');
    if (!painel) return;
    const botoes = raiz.querySelectorAll('.rbmo-wp-lista button');
    let pedido = 0;
    for (const botao of botoes) {
      botao.addEventListener('click', async () => {
        const {lang, title} = botao.dataset;
        if (!['en','es','fr'].includes(lang) || !title) return;
        const atual = ++pedido;
        const artigo = artigoWikipedia(lang, title);
        for (const b of botoes) b.setAttribute('aria-pressed', String(b === botao));
        const lingua = escapeHtml(botao.textContent.toLowerCase());
        painel.textContent = 'A carregar a sinopse em ' + lingua + '…';
        const resumo = await obterResumoWikipedia(artigo);
        // Uma resposta tardia nunca substitui a última escolha do leitor.
        if (atual !== pedido) return;
        painel.innerHTML = sinopseWikipedia(artigo, resumo, raiz.id === 'authority-entity-opac');
      });
    }
  }

  async function obterResumoWikipedia(wikipediaInfo) {
    if (!wikipediaInfo || !wikipediaInfo.lang || !wikipediaInfo.title) return null;

    const key = 'autoridata_' + CONFIG.version + '_wp_' + wikipediaInfo.lang + '_' + wikipediaInfo.title;

    if (cacheWikipedia.has(key)) return cacheWikipedia.get(key);

    const cached = lerSessionCache(key);

    if (cached !== undefined) {
      cacheWikipedia.set(key, cached);
      return cached;
    }

    try {
      const url =
        'https://' +
        encodeURIComponent(wikipediaInfo.lang) +
        '.wikipedia.org/api/rest_v1/page/summary/' +
        encodeURIComponent(wikipediaInfo.title.replace(/ /g, '_'));

      const response = await fetch(url);

      if (!response.ok) {
        return null;
      }

      const data = await response.json();

      const extract = limparResumoWikipedia(data.extract || '');
      const finalUrl =
        data.content_urls &&
        data.content_urls.desktop &&
        data.content_urls.desktop.page
          ? data.content_urls.desktop.page
          : wikipediaInfo.url;

      if (!extract) {
        return null;
      }

      const resumo = {
        extract: extract,
        url: finalUrl,
        lang: wikipediaInfo.lang
      };

      cacheWikipedia.set(key, resumo);
      gravarSessionCache(key, resumo);

      return resumo;
    } catch (e) {
      console.warn('Autoridata: erro ao obter resumo da Wikipédia', wikipediaInfo, e);
      return null;
    }
  }

  function limparResumoWikipedia(texto) {
    const limpo = limparTexto(texto);

    if (!limpo) return '';

    const limite = 420;

    if (limpo.length <= limite) return limpo;

    const cortado = limpo.slice(0, limite);
    const ultimoPonto = cortado.lastIndexOf('.');

    if (ultimoPonto > 180) {
      return cortado.slice(0, ultimoPonto + 1);
    }

    return cortado.replace(/\s+\S*$/, '') + '...';
  }

  function obterIdentificadoresExternos(entidade) {
    const resultado = [];

    CONFIG.externalIds.forEach(function (ext) {
      try {
        const valor = String(entidade.claims[ext.prop][0].mainsnak.datavalue.value || '').trim();
        if (ext.prop === 'P1005' && !/^\d+$/.test(valor)) return;

        if (valor) {
          resultado.push({
            label: ext.label,
            url: ext.url.replace('$1', encodeURIComponent(valor))
          });
        }
      } catch (e) {}
    });

    return resultado;
  }

  function imagemCommons(filename) {
    const normalizado = String(filename).replace(/ /g, '_');
    return 'https://commons.wikimedia.org/wiki/Special:Redirect/file/' + encodeURIComponent(normalizado);
  }

  function criarCaixa(cartao) {
    if (document.querySelector('#authoritybox-rbmo')) return;

    inserirEstilos();

    const html =
      '<aside id="authoritybox-rbmo" aria-label="Autor principal">' +
        '<div id="authoritybox-rbmo-header">' +
          '<span>' + escapeHtml(CONFIG.titulo) + '</span>' +
        '</div>' +
        '<div id="authoritybox-rbmo-content">' + cartao + '</div>' +
        '<div id="authoritybox-rbmo-source">' + CONFIG.notaFinal + '</div>' +
      '</aside>';

    const alvo =
      document.querySelector('#action') ||
      document.querySelector('.actions-menu') ||
      document.querySelector('#opac-detail-sidebar') ||
      document.querySelector('.col-lg-3') ||
      document.querySelector('.col-md-3') ||
      document.querySelector('#bibliodescriptions') ||
      document.querySelector('#catalogue_detail_biblio') ||
      document.body;

    alvo.insertAdjacentHTML('afterbegin', html);
    ativarCartao(document.getElementById('authoritybox-rbmo'));
  }

  function inserirEstilos() {
    if (document.querySelector('#authoritybox-rbmo-style')) return;

    const css =
      '<style id="authoritybox-rbmo-style">' +
        '#authoritybox-rbmo {' +
          'background:#ffffff;' +
          'border:1px solid #e5e7eb;' +
          'border-radius:16px;' +
          'box-shadow:0 10px 30px rgba(15,23,42,0.08);' +
          'margin:0 0 16px 0;' +
          'overflow:hidden;' +
          'color:#111827;' +
          'font-size:14px;' +
        '}' +

        '#authoritybox-rbmo-header {' +
          'display:flex;' +
          'justify-content:space-between;' +
          'align-items:center;' +
          'padding:14px 16px 10px 16px;' +
          'font-weight:700;' +
          'font-size:17px;' +
          'letter-spacing:-0.01em;' +
          'border-bottom:1px solid #f1f3f5;' +
          'background:linear-gradient(180deg,#ffffff 0%,#fafafa 100%);' +
        '}' +

        '#authoritybox-rbmo-count {' +
          'display:inline-flex;' +
          'align-items:center;' +
          'justify-content:center;' +
          'min-width:22px;' +
          'height:22px;' +
          'padding:0 7px;' +
          'border-radius:999px;' +
          'background:#f1f5f9;' +
          'color:#64748b;' +
          'font-size:12px;' +
          'font-weight:600;' +
        '}' +

        '#authoritybox-rbmo-content {' +
          'padding:4px 14px 2px 14px;' +
        '}' +

        '.authoritybox-rbmo-card {' +
          'padding:14px 0;' +
          'border-bottom:1px solid #f0f0f0;' +
        '}' +

        '.authoritybox-rbmo-card:last-child {' +
          'border-bottom:none;' +
        '}' +

        '.authoritybox-rbmo-hidden {' +
          'display:none;' +
        '}' +

        '.authoritybox-rbmo-top {' +
          'display:flex;' +
          'gap:12px;' +
          'align-items:flex-start;' +
        '}' +

        '.authoritybox-rbmo-photo {' +
          'flex:0 0 62px;' +
          'width:62px;' +
          'height:78px;' +
          'border-radius:14px;' +
          'overflow:hidden;' +
          'border:1px solid #e5e7eb;' +
          'background:#f8fafc;' +
          'display:flex;' +
          'align-items:center;' +
          'justify-content:center;' +
        '}' +

        '.authoritybox-rbmo-card-main .authoritybox-rbmo-photo {' +
          'flex-basis:118px;' +
          'width:118px;' +
          'height:148px;' +
          'border-radius:20px;' +
        '}' +

        '.authoritybox-rbmo-photo img {' +
          'width:100%;' +
          'height:100%;' +
          'object-fit:cover;' +
          'display:block;' +
        '}' +

        '.authoritybox-rbmo-photo-empty span {' +
          'font-size:20px;' +
          'font-weight:700;' +
          'color:#64748b;' +
        '}' +

        '.authoritybox-rbmo-card-main .authoritybox-rbmo-photo-empty span {' +
          'font-size:32px;' +
        '}' +

        '.authoritybox-rbmo-heading {' +
          'min-width:0;' +
          'flex:1;' +
        '}' +

        '.authoritybox-rbmo-name {' +
          'font-weight:700;' +
          'font-size:16px;' +
          'line-height:1.2;' +
          'margin-bottom:4px;' +
          'letter-spacing:-0.01em;' +
        '}' +

        '.authoritybox-rbmo-card-main .authoritybox-rbmo-name {' +
          'font-size:18px;' +
        '}' +

        '.authoritybox-rbmo-roles {' +
          'display:flex;' +
          'flex-wrap:wrap;' +
          'gap:4px;' +
          'margin:2px 0 7px 0;' +
        '}' +

        '.authoritybox-rbmo-roles span {' +
          'display:inline-flex;' +
          'font-size:11px;' +
          'color:#475569;' +
          'background:#f1f5f9;' +
          'border:1px solid #e2e8f0;' +
          'border-radius:999px;' +
          'padding:2px 8px;' +
          'line-height:1.2;' +
        '}' +

        '.authoritybox-rbmo-desc {' +
          'color:#4b5563;' +
          'line-height:1.35;' +
          'font-size:13px;' +
        '}' +

        '.authoritybox-rbmo-card-compact {' +
          'padding-top:10px;' +
          'padding-bottom:10px;' +
        '}' +

        '.authoritybox-rbmo-card-compact .authoritybox-rbmo-desc {' +
          'font-size:13px;overflow-wrap:anywhere;' +
        '}' +

        '.authoritybox-rbmo-wikipedia-summary {' +
          'margin-top:12px;' +
          'padding:10px 11px;' +
          'border:1px solid #eef2f7;' +
          'border-radius:12px;' +
          'background:#fbfdff;' +
        '}' +

        '.authoritybox-rbmo-wikipedia-label {' +
          'font-size:11px;' +
          'font-weight:700;' +
          'letter-spacing:0.02em;' +
          'text-transform:uppercase;' +
          'color:#64748b;' +
          'margin-bottom:5px;' +
        '}' +

        '.authoritybox-rbmo-wikipedia-summary p {' +
          'margin:0;' +
          'font-size:12px!important;' +
          'line-height:1.35!important;' +
          'color:#374151;' +
        '}' +

        '.authoritybox-rbmo-facts {' +
          'margin:12px 0 0 0;' +
          'padding:0;' +
        '}' +

        '.authoritybox-rbmo-card-compact .authoritybox-rbmo-facts {' +
          'margin-top:8px;' +
        '}' +

        '.authoritybox-rbmo-facts div {' +
          'display:grid;' +
          'grid-template-columns:min(40%,105px) minmax(0,1fr);' +
          'gap:8px;' +
          'padding:5px 0;' +
          'border-top:1px solid #f5f5f5;' +
        '}' +

        '.authoritybox-rbmo-facts dt {' +
          'color:#6b7280;' +
          'font-weight:600;' +
          'font-size:12px;' +
        '}' +

        '.authoritybox-rbmo-facts dd {' +
          'margin:0;' +
          'color:#111827;' +
          'font-size:13px;overflow-wrap:anywhere;' +
          'line-height:1.35;' +
        '}' +

        '.authoritybox-rbmo-links {' +
          'display:flex;' +
          'flex-wrap:wrap;' +
          'gap:6px;' +
          'margin-top:9px;' +
        '}' +

        '.authoritybox-rbmo-links-external {' +
          'margin-top:6px;' +
        '}' +

        '.authoritybox-rbmo-btn {' +
          'display:inline-flex;' +
          'align-items:center;' +
          'border:1px solid #e5e7eb;' +
          'background:#fafafa;' +
          'border-radius:999px;' +
          'padding:4px 9px;' +
          'font-size:12px;' +
          'line-height:1;' +
          'text-decoration:none !important;' +
          'color:#0369a1;' +
        '}' +

        '.authoritybox-rbmo-btn:hover {' +
          'background:#f0f9ff;' +
          'border-color:#bae6fd;' +
          'text-decoration:none !important;' +
        '}' +

        '.authoritybox-rbmo-btn-small {' +
          'font-size:10.5px;' +
          'padding:2px 7px;' +
          'color:#667085;' +
          'border-color:#edf0f3;' +
          'background:#fbfbfc;' +
        '}' +

        '.authoritybox-rbmo-btn-small:hover {' +
          'color:#0369a1;' +
          'border-color:#dbe3eb;' +
          'background:#f8fafc;' +
        '}' +

        '.authoritybox-rbmo-btn-authority {' +
          'color:#0f172a;' +
          'font-weight:600;' +
          'border-color:#cbd5e1;' +
          'background:#ffffff;' +
        '}' +

        '.authoritybox-rbmo-btn-authority:hover {' +
          'color:#0369a1;' +
          'background:#f0f9ff;' +
          'border-color:#7dd3fc;' +
        '}' +

        '.authoritybox-rbmo-empty {' +
          'color:#6b7280;' +
          'font-size:13px;' +
          'font-style:italic;' +
          'padding:3px 0;' +
        '}' +

        '.authoritybox-rbmo-card-missing {' +
          'opacity:0.9;' +
        '}' +

        '.authoritybox-rbmo-toggle-more {' +
          'width:100%;' +
          'border:1px solid #e5e7eb;' +
          'background:#f8fafc;' +
          'color:#0369a1;' +
          'border-radius:999px;' +
          'padding:7px 10px;' +
          'margin:10px 0 8px 0;' +
          'font-size:12px;' +
          'cursor:pointer;' +
        '}' +

        '.authoritybox-rbmo-toggle-more:hover {' +
          'background:#f0f9ff;' +
          'border-color:#bae6fd;' +
        '}' +

        '#authoritybox-rbmo-source {' +
          'padding:8px 16px 12px 16px;' +
          'color:#9ca3af;' +
          'font-size:10.5px;' +
          'line-height:1.35;' +
          'border-top:1px solid #f3f4f6;' +
          'background:#fcfcfc;' +
        '}' +

        '#authoritybox-rbmo-source strong {' +
          'color:#64748b;' +
          'font-weight:700;' +
        '}' +
      '</style>';

    document.head.insertAdjacentHTML('beforeend', css);
  }

  function lerSessionCache(key) {
    if (!CONFIG.cacheMinutos || CONFIG.cacheMinutos <= 0) return undefined;

    try {
      const raw = sessionStorage.getItem(key);
      if (!raw) return undefined;

      const parsed = JSON.parse(raw);

      if (!parsed || !parsed.expires || Date.now() > parsed.expires) {
        sessionStorage.removeItem(key);
        return undefined;
      }

      return parsed.value;
    } catch (e) {
      return undefined;
    }
  }

  function gravarSessionCache(key, value) {
    if (!CONFIG.cacheMinutos || CONFIG.cacheMinutos <= 0) return;

    try {
      sessionStorage.setItem(key, JSON.stringify({
        value: value,
        expires: Date.now() + CONFIG.cacheMinutos * 60 * 1000
      }));
    } catch (e) {}
  }

  function normalizarTexto(texto) {
    return limparTexto(texto)
      .toLowerCase()
      .replace(/:$/, '')
      .trim();
  }

  function iniciais(nome) {
    return String(nome || '')
      .replace(/,\s*\d{4}.*/g, '')
      .replace(/,/g, ' ')
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map(function (p) {
        return p.charAt(0).toUpperCase();
      })
      .join('');
  }

  function limparTexto(texto) {
    return String(texto || '').replace(/\s+/g, ' ').trim();
  }

  function escapeHtml(str) {
    return String(str || '').replace(/[&<>"']/g, function (m) {
      return ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
      })[m];
    });
  }

  function escapeAttr(str) {
    return escapeHtml(str);
  }

  function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
/* ==========================================================
   Authority BOX / Página da autoridade OPAC
   Extensão para opac-authoritiesdetail.pl
   Mantém a caixa do registo bibliográfico e acrescenta ficha
   enriquecida na página pública da autoridade.
   ========================================================== */

(function () {
  'use strict';

  const ENTITY_CONFIG = {
    version: '1.2-authority-page',
    titulo: 'Ficha da autoridade',
    notaFinal: '<strong>Fontes:</strong> autoridade local Koha, Wikidata e Wikipédia.<br>Ligação semântica estabelecida através do registo de autoridade local.',
    langs: ['pt', 'pt-br', 'en', 'fr', 'es'],
    cacheMinutos: 15,
    externalIds: [...CONFIG.externalIds,
      { prop: 'P213', label: 'ISNI', url: 'https://isni.org/isni/$1' },
    ]
  };

  function arrancarAuthorityEntityBox() {
    if (!window.location.pathname.includes('/cgi-bin/koha/opac-authoritiesdetail.pl')) return;
    setTimeout(initAuthorityEntityBox, 500);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', arrancarAuthorityEntityBox, { once: true });
  } else {
    arrancarAuthorityEntityBox();
  }

  async function initAuthorityEntityBox() {
    if (document.querySelector('#authority-entity-opac')) return;

    const authid = obterAuthidDaPagina();
    if (!authid) return;

    const qid = await obterQID(authid);
    if (!qid) return;
    const entidade = await obterEntidade(qid);
    if (!entidade) return;
    const nomeLocal = obterNomeLocalDaPagina();
    const wikipediaInfo = obterWikipediaInfo(entidade);
    const resumo = wikipediaInfo?.lang === 'pt' ? await obterResumoWikipedia(wikipediaInfo) : null;
    const dados = await dadosAutor(entidade);
    inserirEstilosEntity();
    const caixa = criarEstruturaBase(authid);
    const content = caixa.querySelector('.authority-entity-content');
    renderComWikidata(content, authid, qid, nomeLocal, entidade, resumo, wikipediaInfo, dados);
    ativarCartao(caixa);
    obterAlvoAuthorityPage().insertAdjacentElement('afterbegin', caixa);
  }
  function criarEstruturaBase(authid) {
    const aside = document.createElement('aside');
    aside.id = 'authority-entity-opac';
    aside.setAttribute('aria-label', 'Ficha enriquecida da autoridade');

    const header = document.createElement('div');
    header.className = 'authority-entity-header';

    const title = document.createElement('div');
    title.className = 'authority-entity-title';
    title.textContent = ENTITY_CONFIG.titulo;

    const id = document.createElement('div');
    id.className = 'authority-entity-authid';
    id.textContent = 'authid ' + authid;

    header.appendChild(title);
    header.appendChild(id);

    const content = document.createElement('div');
    content.className = 'authority-entity-content';

    const source = document.createElement('div');
    source.className = 'authority-entity-source';
    source.innerHTML = ENTITY_CONFIG.notaFinal;

    aside.appendChild(header);
    aside.appendChild(content);
    aside.appendChild(source);

    return aside;
  }

  function renderComWikidata(content, authid, qid, nomeLocal, entidade, resumo, wikipediaInfo, dados) {
    content.textContent = '';

    const label = obterTextoMultilingue(entidade.labels) || nomeLocal || qid;
    const descricao = obterDescricao(entidade);
    const imagem = obterValorClaim(entidade, 'P18');
    const fundacao = obterDataClaim(entidade, 'P571');
    const externos = obterIdentificadoresExternos(entidade, qid);

    const top = document.createElement('div');
    top.className = 'authority-entity-top';

    const photo = document.createElement('div');
    photo.className = 'authority-entity-photo';

    if (imagem) {
      const img = document.createElement('img');
      img.alt = '';
      img.loading = 'lazy';
      img.src = imagemCommons(imagem);
      photo.appendChild(img);
    } else {
      photo.classList.add('authority-entity-photo-empty');
      photo.textContent = iniciais(label);
    }

    const main = document.createElement('div');
    main.className = 'authority-entity-main';

    const h = document.createElement('h2');
    h.textContent = label;
    main.appendChild(h);

    if (descricao) {
      const p = document.createElement('p');
      p.className = 'authority-entity-desc';
      p.textContent = descricao;
      main.appendChild(p);
    }

    const facts = document.createElement('dl');
    facts.className = 'authority-entity-facts';
    for (const [campo,valor] of dados) addFact(facts,campo,valor);
    if (fundacao) addFact(facts, 'Fundação', fundacao);
    if (facts.children.length) main.appendChild(facts);

    main.insertAdjacentHTML('beforeend', cartaoObras(authid));
    if (wikipediaInfo && wikipediaInfo.artigos) main.insertAdjacentHTML('beforeend', avisoIdiomas(wikipediaInfo));
    if (resumo && resumo.extract) {
      main.insertAdjacentHTML('beforeend', sinopseWikipedia(wikipediaInfo, resumo, true));
    } else if (wikipediaInfo && wikipediaInfo.url) {
      const a = criarLinkSeguro(wikipediaInfo.url, 'Ler mais na Wikipédia');
      a.className = 'authority-entity-btn';
      main.appendChild(a);
    }

    main.appendChild(criarBlocoIdentificadores(externos));

    top.appendChild(photo);
    top.appendChild(main);
    content.appendChild(top);
  }

  function criarBlocoIdentificadores(externos) {
    const box = document.createElement('div');
    box.className = 'authority-entity-identifiers';

    const title = document.createElement('div');
    title.className = 'authority-entity-mini-title';
    title.textContent = 'Identificadores';
    box.appendChild(title);

    const links = document.createElement('div');
    links.className = 'authority-entity-id-links';

    externos.forEach(function (ext) {
      const a = criarLinkSeguro(ext.url, ext.label);
      a.className = 'authority-entity-id';
      links.appendChild(a);
    });

    box.appendChild(links);
    return box;
  }

  function addFact(dl, label, value) {
    const wrap = document.createElement('div');
    const dt = document.createElement('dt');
    const dd = document.createElement('dd');
    dt.textContent = label;
    dd.textContent = value;
    wrap.appendChild(dt);
    wrap.appendChild(dd);
    dl.appendChild(wrap);
  }

  function obterAlvoAuthorityPage() {
    return (
      document.querySelector('#maincontent') ||
      document.querySelector('main') ||
      document.querySelector('.main') ||
      document.querySelector('#content') ||
      document.body
    );
  }

  function obterAuthidDaPagina() {
    try {
      const u = new URL(window.location.href);
      const authid = u.searchParams.get('authid') || '';
      return /^\d+$/.test(authid) ? authid : '';
    } catch (e) {
      return '';
    }
  }

  function obterNomeLocalDaPagina() {
    const candidatos = [
      document.querySelector('h1'),
      document.querySelector('.authorityheading'),
      document.querySelector('#authdescriptions'),
      document.querySelector('#userauthdetails')
    ].filter(Boolean);

    for (const el of candidatos) {
      const t = limparTexto(el.textContent);
      if (t && !/detalhes|autoridade|registo/i.test(t)) return t;
    }

    const title = limparTexto(document.title || '').replace(/\|.*$/, '').trim();
    if (title && !/autoridade|opac/i.test(title)) return title;
    return '';
  }

  function obterTextoMultilingue(obj) {
    if (!obj) return '';
    for (const lang of ENTITY_CONFIG.langs) {
      if (obj[lang] && obj[lang].value) return obj[lang].value;
    }
    return '';
  }

  function obterDescricao(entidade) {
    return obterTextoMultilingue(entidade && entidade.descriptions ? entidade.descriptions : null);
  }

  function obterIdentificadoresExternos(entidade, qid) {
    const resultado = [];

    ENTITY_CONFIG.externalIds.forEach(function (ext) {
      try {
        const valor = String(entidade.claims[ext.prop][0].mainsnak.datavalue.value || '').trim();
        if (ext.prop === 'P1005' && !/^\d+$/.test(valor)) return;
        if (valor) resultado.push({ label: ext.label, url: ext.url.replace('$1', encodeURIComponent(valor)) });
      } catch (e) {}
    });

    resultado.push({ label: 'Wikidata', url: 'https://www.wikidata.org/wiki/' + encodeURIComponent(qid) });
    return resultado;
  }

  function imagemCommons(filename) {
    return 'https://commons.wikimedia.org/wiki/Special:Redirect/file/' + encodeURIComponent(String(filename || '').replace(/ /g, '_'));
  }

  function criarLinkSeguro(url, texto) {
    const a = document.createElement('a');
    a.href = url;
    a.textContent = texto;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    return a;
  }

  function inserirEstilosEntity() {
    if (document.querySelector('#authority-entity-opac-style')) return;

    const style = document.createElement('style');
    style.id = 'authority-entity-opac-style';
    style.textContent = `
      #authority-entity-opac {
        background:#ffffff;
        border:1px solid #e5e7eb;
        border-radius:18px;
        box-shadow:0 10px 30px rgba(15,23,42,0.08);
        margin:0 0 20px 0;
        overflow:hidden;
        color:#111827;
        font-size:14px;
      }
      .authority-entity-header {
        display:flex;
        justify-content:space-between;
        align-items:center;
        gap:12px;
        padding:15px 18px;
        border-bottom:1px solid #eef2f7;
        background:linear-gradient(180deg,#ffffff 0%,#fafafa 100%);
      }
      .authority-entity-title { font-weight:700; font-size:17px; }
      .authority-entity-authid { color:#64748b; font-size:12px; }
      .authority-entity-content { padding:18px; }
      .authority-entity-top { display:flex; gap:18px; align-items:flex-start; }
      .authority-entity-photo {
        flex:0 0 120px;
        width:120px;
        height:150px;
        border-radius:18px;
        overflow:hidden;
        border:1px solid #e5e7eb;
        background:#f8fafc;
        display:flex;
        align-items:center;
        justify-content:center;
        font-size:34px;
        font-weight:700;
        color:#64748b;
      }
      .authority-entity-photo img { width:100%; height:100%; object-fit:cover; display:block; }
      .authority-entity-main { min-width:0; flex:1; }
      .authority-entity-main h2 { margin:0 0 6px 0; font-size:25px; line-height:1.15; }
      .authority-entity-desc { margin:0 0 12px 0; color:#4b5563; font-size:14px; line-height:1.45; }
      .authority-entity-facts { margin:10px 0 12px 0; padding:0; }
      .authority-entity-facts div { display:grid; grid-template-columns:105px minmax(0,1fr); gap:8px; padding:4px 0; border-top:1px solid #f3f4f6; }
      .authority-entity-facts dt { color:#6b7280; font-weight:600; font-size:12px; }
      .authority-entity-facts dd { margin:0; color:#111827; font-size:13px; line-height:1.35; }
      .authority-entity-summary,
      .authority-entity-identifiers {
        margin-top:12px;
        padding:11px 12px;
        border:1px solid #eef2f7;
        border-radius:13px;
        background:#fbfdff;
      }
      .authority-entity-summary p { margin:0 0 8px 0; color:#374151; font-size:12px!important; line-height:1.35!important; }
      .authority-entity-mini-title {
        font-size:11px;
        font-weight:700;
        text-transform:uppercase;
        letter-spacing:0.03em;
        color:#64748b;
        margin-bottom:6px;
      }
      .authority-entity-btn,
      .authority-entity-id {
        display:inline-flex;
        align-items:center;
        border:1px solid #e5e7eb;
        background:#fafafa;
        border-radius:999px;
        padding:5px 10px;
        font-size:12px;
        line-height:1;
        text-decoration:none !important;
        color:#0369a1;
        margin-right:6px;
        margin-bottom:6px;
      }
      .authority-entity-btn-primary { background:#f0f9ff; border-color:#bae6fd; }
      .authority-entity-id-links { display:flex; flex-wrap:wrap; gap:6px; }
      .authority-entity-source {
        padding:9px 18px 13px 18px;
        color:#9ca3af;
        font-size:10.5px;
        line-height:1.35;
        border-top:1px solid #f3f4f6;
        background:#fcfcfc;
      }
      .authority-entity-source strong { color:#64748b; }
      @media (max-width: 700px) {
        .authority-entity-top { flex-direction:column; }
        .authority-entity-photo { width:96px; height:120px; flex-basis:auto; }
      }
    `;
    document.head.appendChild(style);
  }

})();
})();
