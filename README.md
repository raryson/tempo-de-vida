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

Os valores iniciais são exemplos editáveis. A leitura pode falhar com reflexos, imagens desfocadas ou vários preços na mesma imagem.

## Extensão para Chrome e Edge

O botão “Baixar extensão” no app fornece um ZIP. Extraia o arquivo, abra a página de extensões do navegador, ative o modo de desenvolvedor e selecione “Carregar sem compactação”. Escolha a pasta extraída. Abra o ícone da extensão para informar salário mensal e horas semanais.

A extensão mostra um relógio ao lado dos preços em reais encontrados em texto nas páginas. Passe o mouse ou selecione o relógio para ver o tempo estimado. Os dados ficam no armazenamento local da extensão e são configurados separadamente do app. Preços em imagens ou divididos entre elementos da página podem não ser reconhecidos.

Para gerar o ZIP manualmente, execute `npm run package:extension`. O comando também é executado antes da compilação. A instalação pelo ZIP destina-se a navegadores de desktop com suporte a extensões Chromium.
