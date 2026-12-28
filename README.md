# Tempo de Compra

PWA em React e JavaScript que converte preços em tempo de trabalho e percentual da renda mensal.

## Executar

```sh
npm install
npm run dev
```

Abra o endereço exibido pelo Vite. Para gerar e testar a versão instalável:

```sh
npm run build
npm run preview
```

O acesso à câmera exige HTTPS ou localhost e permissão do navegador. Em um celular acessando o computador pela rede, publique a aplicação com HTTPS. A leitura ao vivo processa quadros periodicamente, conforme a velocidade do dispositivo. Posicione o preço na área indicada e confira o valor reconhecido.

O reconhecimento usa Tesseract.js localmente. Após a primeira visita à versão de produção e a conclusão da instalação do service worker, os arquivos ficam disponíveis offline. Os valores são armazenados no localStorage do navegador.

## Cálculo

Horas mensais estimadas = horas semanais × 52 ÷ 12. Valor por hora = salário mensal ÷ horas mensais. Tempo da compra = preço ÷ valor por hora. Percentual = preço ÷ salário × 100.

O campo de horas por dia define a duração de um dia de trabalho. Com uma jornada de 8 horas, por exemplo, 17 horas e 20 minutos equivalem a 2 dias e 1 hora e 20 minutos de trabalho.

O simulador de custo de oportunidade projeta o preço da compra com juros compostos anuais. A taxa e o prazo personalizado ficam salvos localmente. Os resultados são nominais e desconsideram inflação, impostos, taxas e aportes adicionais.

## Comparação internacional

A comparação aplica o múltiplo do salário mínimo brasileiro ao piso de referência de cada país e converte o preço em reais usando o câmbio. O salário informado é tratado como bruto na simulação, com opção de informar um valor bruto separado. A jornada semanal e diária é mantida nos cenários. O resultado não representa uma pesquisa de preços locais nem o salário médio da população.

Os pisos de referência são de 2026. Estados Unidos usa o piso federal por hora, China usa Xangai e Paraguai usa o piso para atividades gerais. As fontes oficiais estão vinculadas no app. É possível editar os pisos no app. A cotação inicial é de 28/12/2026 e pode ser atualizada mediante clique pelo serviço ExchangeRate-API. A extensão usa o conjunto de referências inicial e informa a data na tooltip.

As mensagens divertidas usam faixas ilustrativas de jornada. Uma referência sobre a percepção econômica do tempo é [DeVoe e Pfeffer, 2007](https://doi.org/10.1016/j.obhdp.2006.05.003), que não estabelece um limite ideal para compras.

Os valores iniciais são exemplos editáveis. A leitura pode falhar com reflexos, imagens desfocadas ou vários preços na mesma imagem.

## Extensão para Chrome e Edge

O botão “Baixar extensão” no app fornece um ZIP. Extraia o arquivo, abra a página de extensões do navegador, ative o modo de desenvolvedor e selecione “Carregar sem compactação”. Escolha a pasta extraída. Abra o ícone da extensão para informar salário mensal e horas semanais.

A extensão mostra o tempo ao lado dos preços em reais em uma lista inicial de 20 domínios de lojas. Em “Sites onde mostrar”, é possível desativar lojas ou adicionar outros domínios. A inclusão de um site adicional solicita acesso ao domínio escolhido. Recarregue a página após adicioná-lo.

Passe o mouse ou selecione o indicador para ver a jornada diária usada. Os dados ficam no armazenamento local da extensão e são configurados separadamente do app. Preços em imagens ou divididos entre elementos da página podem não ser reconhecidos.

A tooltip também mostra o valor futuro estimado da compra em 20 e 30 anos e no prazo personalizado. Em “Projeção de investimento”, configure a taxa anual hipotética e o prazo. A simulação considera um aporte único com juros compostos anuais e desconsidera inflação, impostos e taxas.

A seleção inicial considera marketplaces e varejistas brasileiros, com referência nos levantamentos da [Conversion](https://www.conversion.com.br/blog/o-que-e-ecommerce) e da [Nuvemshop](https://www.nuvemshop.com.br/blog/empresas-de-ecommerce/). A lista de domínios está em `extension/sites.js`.

Para gerar o ZIP manualmente, execute `npm run package:extension`. O comando também é executado antes da compilação. A instalação pelo ZIP destina-se a navegadores de desktop com suporte a extensões Chromium.
