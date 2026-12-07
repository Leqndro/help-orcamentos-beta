  /* ---------- MARCA D'ÁGUA (usada em todos os PDFs) ---------- */
  function adicionarMarcaDagua(doc) {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const totalPaginas = doc.internal.getNumberOfPages();
    for (let p = 1; p <= totalPaginas; p++) {
      doc.setPage(p);
      doc.setFontSize(7);
      doc.setFont(undefined, 'normal');
      // Cantos superiores (sobre a faixa escura do cabeçalho)
      doc.setTextColor(255, 255, 255);
      doc.text('Help Orçamentos', 4, 6);
      doc.text('Help Orçamentos', pageWidth - 4, 6, { align: 'right' });
      // Cantos inferiores (fundo branco)
      doc.setTextColor(200, 200, 200);
      doc.text('Help Orçamentos', 4, pageHeight - 3);
      doc.text('Help Orçamentos', pageWidth - 4, pageHeight - 3, { align: 'right' });
    }
    doc.setTextColor(0, 0, 0);
  }

  function gerarPDFMedidasDryWall() {
    const itens = orcamentoAtual.filter(it => it.categoria === 'Gesso' && it._drywallRegistroId);
    if (itens.length === 0) {
      alert('Adicione medidas de Gesso ao orçamento antes de gerar o PDF.');
      return;
    }

    try {
      if (!window.jspdf || !window.jspdf.jsPDF) {
        alert('Não foi possível carregar a biblioteca de PDF. Verifique sua conexão com a internet.');
        return;
      }

      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margemEsq = 14;
      const margemDir = pageWidth - 14;
      const centro = pageWidth / 2;
      const CONCRETO = [43, 47, 51];
      const AMARELO = [245, 166, 35];
      const CINZA_CLARO = [244, 244, 244];
      const CINZA_TEXTO = [110, 110, 110];
      const PRETO = [25, 25, 25];

      const headerH = 58;
      doc.setFillColor(...CONCRETO);
      doc.rect(0, 0, pageWidth, headerH, 'F');
      doc.setFillColor(...AMARELO);
      doc.rect(0, headerH, pageWidth, 1.5, 'F');
      const logoSize = 46;
      doc.addImage(validarLogo(perfilLogo) || LOGO_BASE64, validarLogo(perfilLogo) ? 'JPEG' : 'PNG', centro - logoSize/2, (headerH-logoSize)/2, logoSize, logoSize);

      let y = headerH + 14;
      const hoje = new Date();
      const dataEmissao = String(hoje.getDate()).padStart(2, '0') + '/' +
        String(hoje.getMonth() + 1).padStart(2, '0') + '/' + hoje.getFullYear();

      doc.setFontSize(9);
      doc.setTextColor(...CINZA_TEXTO);
      doc.text('MEDIDAS GESSO', margemEsq, y);
      doc.text('Emitido em: ' + dataEmissao, margemDir, y, { align: 'right' });
      doc.setTextColor(...PRETO);
      y += 12;

      const categorias = [...new Set(itens.map(it => it.nome))];
      categorias.forEach(nome => {
        const grupo = itens.filter(it => it.nome === nome);
        if (y > 260) { doc.addPage(); y = 20; }

        doc.setFillColor(...AMARELO);
        doc.rect(margemEsq, y, margemDir - margemEsq, 7, 'F');
        doc.setFontSize(10);
        doc.setFont(undefined, 'bold');
        doc.setTextColor(...CONCRETO);
        doc.text(nome.toUpperCase(), margemEsq + 3, y + 5);
        doc.setFont(undefined, 'normal');
        doc.setTextColor(...PRETO);
        y += 11;

        let zebra = false;
        grupo.forEach(it => {
          if (y > 270) { doc.addPage(); y = 20; }

          if (zebra) {
            doc.setFillColor(...CINZA_CLARO);
            doc.rect(margemEsq, y - 4.5, margemDir - margemEsq, 8, 'F');
          }
          zebra = !zebra;

          const linhaMedidas = it.nome === 'Parede de dry wall'
            ? `Largura: ${it.largura.toFixed(2)} m   Altura: ${it.altura.toFixed(2)} m`
            : `Largura: ${it.largura.toFixed(2)} m   Comprimento: ${it.comprimento.toFixed(2)} m`;

          doc.setFontSize(10);
          doc.setFont(undefined, 'bold');
          doc.text(it.comodo || 'Sem cômodo', margemEsq + 2, y);
          doc.setFont(undefined, 'normal');
          doc.setFontSize(9);
          doc.setTextColor(...CINZA_TEXTO);
          doc.text(linhaMedidas, margemEsq + 2, y + 5);
          doc.setTextColor(...PRETO);
          doc.setFontSize(10);
          doc.text(`= ${it.quantidade.toFixed(2)} ${it.unidade}`, margemDir - 2, y + 5, { align: 'right' });
          y += 12;
        });

        const totalGrupo = grupo.reduce((sum, it) => sum + it.quantidade, 0);
        const valorGrupo = grupo.reduce((sum, it) => sum + it.total, 0);
        y += 2;
        doc.setFont(undefined, 'bold');
        doc.text(`Subtotal: ${totalGrupo.toFixed(2)} ${grupo[0].unidade}`, margemEsq + 2, y);
        doc.text(`R$ ${valorGrupo.toFixed(2)}`, margemDir - 2, y, { align: 'right' });
        doc.setFont(undefined, 'normal');
        y += 10;
      });

      const totalMetragem = itens.reduce((sum, it) => sum + it.quantidade, 0);
      const totalValor = itens.reduce((sum, it) => sum + it.total, 0);

      if (y > 255) { doc.addPage(); y = 25; }
      doc.setFillColor(...AMARELO);
      doc.roundedRect(margemEsq, y, margemDir - margemEsq, 18, 3, 3, 'F');
      doc.setFont(undefined, 'bold');
      doc.setTextColor(...CONCRETO);
      doc.text(`TOTAL DE METRAGEM: ${totalMetragem.toFixed(2)} ${itens.some(it => it.unidade === 'm²') ? 'm²' : 'm'}`, margemEsq + 4, y + 7);
      doc.text(`VALOR TOTAL: R$ ${totalValor.toFixed(2)}`, margemDir - 4, y + 7, { align: 'right' });
      doc.setFont(undefined, 'normal');

      // Dados do cliente, seguindo o mesmo padrão dos demais PDFs.
      if (dadosCliente.nome || dadosCliente.empresa || dadosCliente.telefone || dadosCliente.endereco) {
        y += 27;
        if (y > 270) { doc.addPage(); y = 20; }
        doc.setFontSize(9);
        doc.setTextColor(...CINZA_TEXTO);
        doc.text('CLIENTE', margemEsq, y);
        y += 6;
        doc.setTextColor(...PRETO);
        doc.setFontSize(10);
        if (dadosCliente.nome) { doc.text(dadosCliente.nome, margemEsq, y); y += 5; }
        if (dadosCliente.empresa) { doc.text('Empresa: ' + dadosCliente.empresa, margemEsq, y); y += 5; }
        if (dadosCliente.telefone) { doc.text('Telefone: ' + dadosCliente.telefone, margemEsq, y); y += 5; }
        if (dadosCliente.endereco) { doc.text('Endereço: ' + dadosCliente.endereco, margemEsq, y); }
      }

      const totalPaginas = doc.internal.getNumberOfPages();
      for (let p = 1; p <= totalPaginas; p++) {
        doc.setPage(p);
        doc.setDrawColor(210, 210, 210);
        doc.line(margemEsq, pageHeight - 22, margemDir, pageHeight - 22);
        doc.setFontSize(8);
        doc.setTextColor(...CINZA_TEXTO);
        doc.text('Página ' + p + ' de ' + totalPaginas, margemEsq, pageHeight - 15);
      }

      adicionarMarcaDagua(doc);
      const nomeArquivo = 'medidas.pdf';
      const blob = doc.output('blob');
      const arquivo = new File([blob], nomeArquivo, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
        navigator.share({
          files: [arquivo],
          title: 'Medidas Gesso',
          text: 'Segue o PDF de medidas de Gesso em anexo.',
        }).catch(() => doc.save(nomeArquivo));
      } else {
        doc.save(nomeArquivo);
        alert('Seu navegador não suporta compartilhamento direto. O PDF foi baixado — envie manualmente pelo WhatsApp.');
      }
    } catch (erro) {
      console.error(erro);
      alert('Ocorreu um erro ao gerar o PDF: ' + erro.message);
    }
  }

  function gerarPDFMateriaisDrywall() {
    const materiaisDrywall = calcularMateriaisDrywall();
    if (materiaisDrywall.length === 0) {
      alert('Adicione itens de Parede de dry wall ou Forro ao orçamento para calcular os materiais.');
      return;
    }

    try {
      if (!window.jspdf || !window.jspdf.jsPDF) {
        alert('Não foi possível carregar a biblioteca de PDF. Verifique sua conexão com a internet e tente novamente.');
        return;
      }
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margemEsq = 14;
      const margemDir = pageWidth - 14;
      const centro = pageWidth / 2;

      const CONCRETO = [43, 47, 51];
      const AMARELO = [245, 166, 35];
      const CINZA_CLARO = [244, 244, 244];
      const CINZA_TEXTO = [110, 110, 110];
      const PRETO = [25, 25, 25];

      const headerH = 58;
      doc.setFillColor(0, 0, 0);
      doc.rect(0, 0, pageWidth, headerH, 'F');
      doc.setFillColor(...AMARELO);
      doc.rect(0, headerH, pageWidth, 1.5, 'F');
      const logoSize = 46;
      doc.addImage(validarLogo(perfilLogo) || LOGO_BASE64, validarLogo(perfilLogo) ? 'JPEG' : 'PNG', centro - logoSize/2, (headerH-logoSize)/2, logoSize, logoSize);

      let y = headerH + 14;
      const hoje = new Date();
      const dataEmissao = String(hoje.getDate()).padStart(2, '0') + '/' +
        String(hoje.getMonth() + 1).padStart(2, '0') + '/' + hoje.getFullYear();
      doc.setFontSize(9);
      doc.setTextColor(...CINZA_TEXTO);
      doc.text('MATERIAIS GESSO', margemEsq, y);
      doc.text('Emitido em: ' + dataEmissao, margemDir, y, { align: 'right' });
      doc.setTextColor(...PRETO);
      y += 12;

      materiaisDrywall.forEach(bloco => {
        if (y > 260) { doc.addPage(); y = 20; }

        doc.setFillColor(...AMARELO);
        doc.rect(margemEsq, y, margemDir - margemEsq, 7, 'F');
        doc.setFontSize(10);
        doc.setFont(undefined, 'bold');
        doc.setTextColor(...CONCRETO);
        doc.text(`${bloco.titulo.toUpperCase()} (${bloco.area.toFixed(2)} m²)`, margemEsq + 3, y + 5);
        doc.setFont(undefined, 'normal');
        doc.setTextColor(...PRETO);
        y += 11;

        let zebra = false;
        bloco.itens.forEach(item => {
          if (y > 270) { doc.addPage(); y = 20; }
          if (zebra) {
            doc.setFillColor(...CINZA_CLARO);
            doc.rect(margemEsq, y - 4.5, margemDir - margemEsq, 7, 'F');
          }
          zebra = !zebra;
          doc.setFontSize(10);
          doc.text(item.nome, margemEsq + 2, y);
          doc.text(`${item.quantidade} ${item.unidade}`, margemDir - 2, y, { align: 'right' });
          y += 7;
        });

        y += 3;
        doc.setFontSize(8);
        doc.setTextColor(...CINZA_TEXTO);
        doc.text('Estimativa de mercado — confirme com seu fornecedor.', margemEsq + 2, y);
        doc.setTextColor(...PRETO);
        y += 8;
      });

      const totalPaginas = doc.internal.getNumberOfPages();
      for (let p = 1; p <= totalPaginas; p++) {
        doc.setPage(p);
        doc.setDrawColor(210, 210, 210);
        doc.line(margemEsq, pageHeight - 22, margemDir, pageHeight - 22);
        doc.setFontSize(8);
        doc.setTextColor(...CINZA_TEXTO);
        doc.text('Página ' + p + ' de ' + totalPaginas, margemEsq, pageHeight - 15);

        if (p === totalPaginas && (meuNome || meuTelefone || empresaNome || empresaCnpj)) {
          const linhasRodape = [];
          if (empresaNome) linhasRodape.push({ texto: 'Empresa: ' + empresaNome, tamanho: 9, cor: PRETO });
          if (empresaCnpj) linhasRodape.push({ texto: 'CNPJ: ' + empresaCnpj, tamanho: 8, cor: CINZA_TEXTO });
          if (meuNome) linhasRodape.push({ texto: 'Enviado por: ' + meuNome, tamanho: 9, cor: PRETO });
          if (meuTelefone) linhasRodape.push({ texto: meuTelefone, tamanho: 8, cor: CINZA_TEXTO });
          let yRodape = pageHeight - 16 - (linhasRodape.length - 1) * 5;
          linhasRodape.forEach(linha => {
            doc.setFontSize(linha.tamanho);
            doc.setTextColor(...linha.cor);
            doc.text(linha.texto, margemDir, yRodape, { align: 'right' });
            yRodape += 5;
          });
        }
      }

      const nomeArquivo = 'materiais-drywall.pdf';
      adicionarMarcaDagua(doc);
      const blob = doc.output('blob');
      const arquivo = new File([blob], nomeArquivo, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
        navigator.share({
          files: [arquivo],
          title: 'Materiais Gesso',
          text: 'Segue a lista de materiais de gesso em anexo.',
        }).catch(() => doc.save(nomeArquivo));
      } else {
        doc.save(nomeArquivo);
        alert('Seu navegador não suporta compartilhamento direto. O PDF foi baixado — envie manualmente pelo WhatsApp.');
      }
    } catch (erro) {
      console.error(erro);
      alert('Ocorreu um erro ao gerar o PDF: ' + erro.message);
    }
  }

  function gerarPDFMateriais() {
    const valores = Array.from(document.querySelectorAll('.material-input'))
      .map(inp => inp.value.trim())
      .filter(v => v.length > 0);

    if (valores.length === 0) {
      alert('Preencha ao menos um material antes de finalizar.');
      return;
    }

    try {
      if (!window.jspdf || !window.jspdf.jsPDF) {
        alert('Não foi possível carregar a biblioteca de PDF. Verifique sua conexão com a internet e tente novamente.');
        return;
      }
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margemEsq = 14;
      const margemDir = pageWidth - 14;
      const centro = pageWidth / 2;

      const CONCRETO = [43, 47, 51];
      const AMARELO = [245, 166, 35];
      const CINZA_CLARO = [244, 244, 244];
      const CINZA_TEXTO = [110, 110, 110];
      const PRETO = [25, 25, 25];

      const headerH = 58;
      doc.setFillColor(0, 0, 0);
      doc.rect(0, 0, pageWidth, headerH, 'F');
      doc.setFillColor(...AMARELO);
      doc.rect(0, headerH, pageWidth, 1.5, 'F');
      const logoSize = 46;
      doc.addImage(validarLogo(perfilLogo) || LOGO_BASE64, validarLogo(perfilLogo) ? 'JPEG' : 'PNG', centro - logoSize/2, (headerH-logoSize)/2, logoSize, logoSize);

      let y = headerH + 14;
      const hoje = new Date();
      const dataEmissao = String(hoje.getDate()).padStart(2, '0') + '/' +
        String(hoje.getMonth() + 1).padStart(2, '0') + '/' + hoje.getFullYear();
      doc.setFontSize(9);
      doc.setTextColor(...CINZA_TEXTO);
      doc.text('LISTA DE MATERIAIS', margemEsq, y);
      doc.text('Emitido em: ' + dataEmissao, margemDir, y, { align: 'right' });
      doc.setTextColor(...PRETO);

      y += 12;

      let zebra = false;
      valores.forEach((material, idx) => {
        y = y > 275 ? (doc.addPage(), 20) : y;
        if (zebra) {
          doc.setFillColor(...CINZA_CLARO);
          doc.rect(margemEsq, y - 4.5, margemDir - margemEsq, 7, 'F');
        }
        zebra = !zebra;
        doc.setFontSize(10);
        doc.setTextColor(...PRETO);
        doc.text(`${idx + 1}. ${material}`, margemEsq + 2, y);
        y += 7;
      });

      const totalPaginas = doc.internal.getNumberOfPages();
      for (let p = 1; p <= totalPaginas; p++) {
        doc.setPage(p);
        doc.setDrawColor(210, 210, 210);
        doc.line(margemEsq, pageHeight - 22, margemDir, pageHeight - 22);
        doc.setFontSize(8);
        doc.setTextColor(...CINZA_TEXTO);
        doc.text('Página ' + p + ' de ' + totalPaginas, margemEsq, pageHeight - 15);

        if (p === totalPaginas && (meuNome || meuTelefone || empresaNome || empresaCnpj)) {
          const linhasRodape = [];
          if (empresaNome) linhasRodape.push({ texto: 'Empresa: ' + empresaNome, tamanho: 9, cor: PRETO });
          if (empresaCnpj) linhasRodape.push({ texto: 'CNPJ: ' + empresaCnpj, tamanho: 8, cor: CINZA_TEXTO });
          if (meuNome) linhasRodape.push({ texto: 'Enviado por: ' + meuNome, tamanho: 9, cor: PRETO });
          if (meuTelefone) linhasRodape.push({ texto: meuTelefone, tamanho: 8, cor: CINZA_TEXTO });
          let yRodape = pageHeight - 16 - (linhasRodape.length - 1) * 5;
          linhasRodape.forEach(linha => {
            doc.setFontSize(linha.tamanho);
            doc.setTextColor(...linha.cor);
            doc.text(linha.texto, margemDir, yRodape, { align: 'right' });
            yRodape += 5;
          });
        }
      }

      const nomeArquivo = 'lista-materiais.pdf';
      adicionarMarcaDagua(doc);
      const blob = doc.output('blob');
      const arquivo = new File([blob], nomeArquivo, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
        navigator.share({
          files: [arquivo],
          title: 'Lista de materiais',
          text: 'Segue a lista de materiais em anexo.',
        }).catch(() => doc.save(nomeArquivo));
      } else {
        doc.save(nomeArquivo);
        alert('Seu navegador não suporta compartilhamento direto. O PDF foi baixado — envie manualmente pelo WhatsApp.');
      }
    } catch (erro) {
      console.error(erro);
      alert('Ocorreu um erro ao gerar o PDF: ' + erro.message);
    }
  }

  /* ---------- VALOR POR EXTENSO (reais e centavos) ---------- */
  function numeroPorExtenso(valor) {
    const unidades = ['', 'um', 'dois', 'três', 'quatro', 'cinco', 'seis', 'sete', 'oito', 'nove'];
    const dezA19 = ['dez', 'onze', 'doze', 'treze', 'quatorze', 'quinze', 'dezesseis', 'dezessete', 'dezoito', 'dezenove'];
    const dezenas = ['', '', 'vinte', 'trinta', 'quarenta', 'cinquenta', 'sessenta', 'setenta', 'oitenta', 'noventa'];
    const centenas = ['', 'cento', 'duzentos', 'trezentos', 'quatrocentos', 'quinhentos', 'seiscentos', 'setecentos', 'oitocentos', 'novecentos'];

    function tresDigitos(num) {
      if (num === 0) return '';
      if (num === 100) return 'cem';
      const c = Math.floor(num / 100);
      const resto = num % 100;
      const partes = [];
      if (c > 0) partes.push(centenas[c]);
      if (resto > 0) {
        if (resto < 10) partes.push(unidades[resto]);
        else if (resto < 20) partes.push(dezA19[resto - 10]);
        else {
          const d = Math.floor(resto / 10);
          const u = resto % 10;
          partes.push(u > 0 ? dezenas[d] + ' e ' + unidades[u] : dezenas[d]);
        }
      }
      return partes.join(' e ');
    }

    function grupoExtenso(num, singular, plural) {
      if (num === 0) return '';
      if (num === 1) return 'um ' + singular;
      return tresDigitos(num) + ' ' + plural;
    }

    const n = Math.round(valor * 100) / 100;
    const inteiro = Math.floor(n);
    const centavos = Math.round((n - inteiro) * 100);

    if (inteiro === 0 && centavos === 0) return 'zero reais';

    const milhoes = Math.floor(inteiro / 1000000);
    const milhares = Math.floor((inteiro % 1000000) / 1000);
    const resto3 = inteiro % 1000;

    const partesInteiro = [];
    if (milhoes > 0) partesInteiro.push(grupoExtenso(milhoes, 'milhão', 'milhões'));
    if (milhares > 0) partesInteiro.push(milhares === 1 ? 'mil' : tresDigitos(milhares) + ' mil');
    if (resto3 > 0) partesInteiro.push(tresDigitos(resto3));

    let textoReais = '';
    if (inteiro > 0) {
      const precisaDe = milhoes > 0 && milhares === 0 && resto3 === 0 ? ' de' : '';
      textoReais = partesInteiro.join(' e ') + precisaDe + (inteiro === 1 ? ' real' : ' reais');
    }

    let textoCentavos = '';
    if (centavos > 0) {
      textoCentavos = tresDigitos(centavos) + (centavos === 1 ? ' centavo' : ' centavos');
    }

    if (textoReais && textoCentavos) return textoReais + ' e ' + textoCentavos;
    return textoReais || textoCentavos;
  }

  /* ---------- GERAR RECIBO ---------- */
  function gerarReciboPDF() {
    const pagador = document.getElementById('recibo-pagador').value.trim();
    const docPagador = document.getElementById('recibo-doc-pagador').value.trim();
    const valorStr = document.getElementById('recibo-valor').value;
    const referente = document.getElementById('recibo-referente').value.trim();
    const formaPagamento = document.getElementById('recibo-forma-pagamento').value.trim();
    const cidade = document.getElementById('recibo-cidade').value.trim();
    const dataStr = document.getElementById('recibo-data').value;

    const valor = parseFloat(valorStr);
    if (!pagador) { alert('Informe de quem foi recebido o pagamento.'); return; }
    if (isNaN(valor) || valor <= 0) { alert('Informe um valor válido.'); return; }
    if (!referente) { alert('Informe a que se refere o pagamento.'); return; }

    try {
      if (!window.jspdf || !window.jspdf.jsPDF) {
        alert('Não foi possível carregar a biblioteca de PDF. Verifique sua conexão com a internet e tente novamente.');
        return;
      }
      const { jsPDF } = window.jspdf;
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margemEsq = 14;
      const margemDir = pageWidth - 14;
      const centro = pageWidth / 2;

      const CONCRETO = [43, 47, 51];
      const AMARELO = [245, 166, 35];
      const CINZA_TEXTO = [110, 110, 110];
      const PRETO = [25, 25, 25];

      // ---------- CABEÇALHO (logo) ----------
      const headerH = 58;
      doc.setFillColor(0, 0, 0);
      doc.rect(0, 0, pageWidth, headerH, 'F');
      doc.setFillColor(...AMARELO);
      doc.rect(0, headerH, pageWidth, 1.5, 'F');
      const logoSize = 46;
      doc.addImage(validarLogo(perfilLogo) || LOGO_BASE64, validarLogo(perfilLogo) ? 'JPEG' : 'PNG', centro - logoSize / 2, (headerH - logoSize) / 2, logoSize, logoSize);

      let y = headerH + 20;

      doc.setFontSize(20);
      doc.setFont(undefined, 'bold');
      doc.setTextColor(...PRETO);
      doc.text('RECIBO', centro, y, { align: 'center' });
      y += 14;

      // ---------- VALOR EM DESTAQUE ----------
      doc.setFillColor(...CONCRETO);
      doc.roundedRect(margemEsq, y, margemDir - margemEsq, 16, 2, 2, 'F');
      doc.setFontSize(18);
      doc.setTextColor(...AMARELO);
      doc.text(`R$ ${valor.toFixed(2)}`, centro, y + 11, { align: 'center' });
      doc.setFont(undefined, 'normal');
      y += 28;

      // ---------- TEXTO DO RECIBO ----------
      doc.setTextColor(...PRETO);
      doc.setFontSize(12);
      const extenso = numeroPorExtenso(valor);
      const docTexto = docPagador ? ` (${docPagador})` : '';
      const textoRecibo =
        `Recebi de ${pagador}${docTexto} a quantia de R$ ${valor.toFixed(2)} ` +
        `(${extenso}), referente a ${referente}.`;
      const linhas = doc.splitTextToSize(textoRecibo, margemDir - margemEsq);
      doc.text(linhas, margemEsq, y);
      y += linhas.length * 7 + 8;

      if (formaPagamento) {
        doc.setFontSize(11);
        doc.setTextColor(...CINZA_TEXTO);
        doc.text('Forma de pagamento: ' + formaPagamento, margemEsq, y);
        doc.setTextColor(...PRETO);
        y += 14;
      }

      // ---------- LOCAL E DATA ----------
      y += 10;
      const dataObj = dataStr ? new Date(dataStr + 'T00:00:00') : new Date();
      const dataFormatada = String(dataObj.getDate()).padStart(2, '0') + '/' +
        String(dataObj.getMonth() + 1).padStart(2, '0') + '/' + dataObj.getFullYear();
      const localData = cidade ? `${cidade}, ${dataFormatada}` : dataFormatada;
      doc.setFontSize(12);
      doc.text(localData, centro, y, { align: 'center' });
      y += 30;

      // ---------- ASSINATURA ----------
      doc.setDrawColor(...PRETO);
      doc.line(centro - 45, y, centro + 45, y);
      y += 6;
      doc.setFontSize(11);
      doc.text(empresaNome || meuNome || 'Assinatura', centro, y, { align: 'center' });
      if (empresaCnpj) {
        y += 6;
        doc.setFontSize(9);
        doc.setTextColor(...CINZA_TEXTO);
        doc.text('CNPJ: ' + empresaCnpj, centro, y, { align: 'center' });
      }

      // ---------- RODAPÉ ----------
      doc.setDrawColor(210, 210, 210);
      doc.line(margemEsq, pageHeight - 22, margemDir, pageHeight - 22);
      doc.setFontSize(8);
      doc.setTextColor(...CINZA_TEXTO);
      doc.text('Página 1 de 1', margemEsq, pageHeight - 15);
      if (meuNome || meuTelefone) {
        let yRodape = pageHeight - 16;
        doc.setFontSize(9);
        doc.setTextColor(...PRETO);
        if (meuNome) { doc.text('Emitido por: ' + meuNome, margemDir, yRodape, { align: 'right' }); yRodape += 5; }
        if (meuTelefone) {
          doc.setFontSize(8);
          doc.setTextColor(...CINZA_TEXTO);
          doc.text(meuTelefone, margemDir, yRodape, { align: 'right' });
        }
      }

      adicionarMarcaDagua(doc);

      const nomeArquivo = `recibo-${pagador.replace(/\s+/g, '-').toLowerCase()}.pdf`;
      const blob = doc.output('blob');
      const arquivo = new File([blob], nomeArquivo, { type: 'application/pdf' });

      if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
        navigator.share({
          files: [arquivo],
          title: 'Recibo',
          text: 'Segue o recibo em anexo.',
        }).catch(() => doc.save(nomeArquivo));
      } else {
        doc.save(nomeArquivo);
        alert('Seu navegador não suporta compartilhamento direto. O PDF foi baixado — envie manualmente pelo WhatsApp.');
      }
    } catch (erro) {
      console.error(erro);
      alert('Ocorreu um erro ao gerar o recibo: ' + erro.message);
    }
  }

  function gerarEEnviarPDF() {
 if(!orcamentoAtual.length){alert('Adicione ao menos um item antes de gerar o PDF.');return;}
 try{
 const doc=new window.jspdf.jsPDF({unit:'mm',format:'a4'});
 const W=210,H=297,L=14,R=196,navy=[17,32,53],gold=[223,165,52],gray=[80,94,110],light=[241,245,249];
 const money=n=>Number(n).toLocaleString('pt-BR',{style:'currency',currency:'BRL'}).replace(/\u00a0/g,' ');
 const qty=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2});
 const str=v=>String(v??'').trim();
 const date=new Date().toLocaleDateString('pt-BR');
 const font=(size=10,bold=false,color=navy)=>{doc.setFont('helvetica',bold?'bold':'normal');doc.setFontSize(size);doc.setTextColor(...color);};
 const wrap=(v,w)=>doc.splitTextToSize(str(v),w);
 const line=(v,x,y,opts={})=>doc.text(str(v),x,y,opts);
 const docId=v=>{const d=str(v).replace(/\D/g,'');return d.length===11?d.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/,'$1.$2.$3-$4'):d.length===14?d.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/,'$1.$2.$3/$4-$5'):str(v);};
 const phone=v=>{const d=str(v).replace(/\D/g,'');return d.length===11?d.replace(/(\d{2})(\d{5})(\d{4})/,'($1) $2-$3'):d.length===10?d.replace(/(\d{2})(\d{4})(\d{4})/,'($1) $2-$3'):str(v);};
 let y=0;
 function header(first){
 doc.setFillColor(...navy);doc.rect(0,0,W,first?37:24,'F');doc.setFillColor(...gold);doc.rect(0,first?37:24,W,1.2,'F');
 const size=first?27:16;doc.addImage(validarLogo(perfilLogo)||LOGO_BASE64,validarLogo(perfilLogo)?'JPEG':'PNG',L,5,size,size);
 font(first?17:12,true,[255,255,255]);line('ORÇAMENTO DE SERVIÇOS',L+size+5,first?15:12);
 font(9,false,[230,235,240]);line('Emissão: '+date,L+size+5,first?23:18);
 y=first?45:32;
 }
 function ensure(h){if(y+h>274){doc.addPage();header(false);}}
 function block(title,entries){
 ensure(12);font(10,true);line(title,L,y);y+=6;
 for(const [k,v] of entries){if(!str(v))continue;font(9,false,gray);const lines=wrap(k+': '+v,178);for(const t of lines){ensure(5);line(t,L+2,y);y+=4.6;}}
 y+=4;
 }
 function tableHead(cat){ensure(16);doc.setFillColor(...navy);doc.rect(L,y,R-L,8,'F');font(9,true,[255,255,255]);line(str(cat).toUpperCase().slice(0,48),L+3,y+5.5);line('QTD.',140,y+5.5,{align:'right'});line('VALOR',R-3,y+5.5,{align:'right'});y+=8;}
 function row(desc,amount,value,cat,bold=false){
 font(9,bold);const lines=wrap(desc,101);let offset=0;
 while(offset<lines.length){if(y+9>274){doc.addPage();header(false);tableHead(cat+' (continuação)');}const count=Math.min(lines.length-offset,Math.max(1,Math.floor((274-y-4)/4.5)));const h=Math.max(9,count*4.5+4);doc.setFillColor(...light);if(bold)doc.rect(L,y,R-L,h,'F');font(9,bold);doc.text(lines.slice(offset,offset+count),L+3,y+5);if(offset===0){line(amount,140,y+5,{align:'right'});line(money(value),R-3,y+5,{align:'right'});}doc.setDrawColor(225,230,236);doc.line(L,y+h,R,y+h);y+=h;offset+=count;}
 }
 header(true);
 block('PRESTADOR DE SERVIÇOS',[['Empresa',empresaNome],['Profissional',meuNome],['CPF/CNPJ',docId(empresaCnpj)],['Telefone',phone(meuTelefone)],['E-mail',perfilEmail],['Endereço',perfilEndereco]]);
 block('CLIENTE',[['Nome',dadosCliente.nome],['Empresa',dadosCliente.empresa],['Telefone',phone(dadosCliente.telefone)],['Endereço',dadosCliente.endereco],['Observações',dadosCliente.obs]]);
 let total=0;
 for(const cat of new Set(orcamentoAtual.map(it=>it.categoria))){
 tableHead(cat);const groups=new Map();for(const it of orcamentoAtual.filter(i=>i.categoria===cat)){if(!groups.has(it.nome))groups.set(it.nome,[]);groups.get(it.nome).push(it);}
 for(const [name,items] of groups){for(const it of items){total+=Number(it.total);row(nomeExibicao(it),it.unidade?qty(it.quantidade)+' '+it.unidade:'',it.total,cat);}
 if(items.length>1){const same=items.every(i=>i.unidade===items[0].unidade);row('Subtotal - '+name,same&&items[0].unidade?qty(items.reduce((a,i)=>a+Number(i.quantidade),0))+' '+items[0].unidade:'',items.reduce((a,i)=>a+Number(i.total),0),cat,true);}}
 y+=5;
 }
 ensure(20);doc.setFillColor(...navy);doc.roundedRect(L,y,R-L,15,2,2,'F');font(11,true,[255,255,255]);line('TOTAL DO ORÇAMENTO',L+5,y+9.5);font(14,true,[255,255,255]);line(money(total),R-5,y+9.5,{align:'right'});
 y+=23;
 const c=condicoesComerciais||{};
 block('CONDIÇÕES COMERCIAIS',[['Fornecimento de materiais',({'Sim':'Inclusos','Não':'Não inclusos — somente mão de obra','Parcial':'Parcialmente inclusos'})[c.materiais]||''],['Validade da proposta',c.validade?c.validade+' dias a partir da emissão':''],['Forma de pagamento',c.pagamento]]);
 const pages=doc.internal.getNumberOfPages();for(let p=1;p<=pages;p++){doc.setPage(p);doc.setDrawColor(...gold);doc.line(L,280,R,280);font(8,false,gray);line('Help Orçamentos',L,286);line('Página '+p+' de '+pages,R,286,{align:'right'});}
 const filename='orcamento-'+(str(dadosCliente.nome)||'cliente').replace(/\s+/g,'-').toLowerCase()+'.pdf';
 const file=new File([doc.output('blob')],filename,{type:'application/pdf'});
 if(navigator.canShare&&navigator.canShare({files:[file]}))navigator.share({files:[file],title:'Orçamento',text:'Segue o orçamento em anexo.'}).catch(()=>doc.save(filename));else doc.save(filename);
 }catch(e){console.error(e);alert('Ocorreu um erro ao gerar o PDF: '+e.message);}
}
