# Watch & Learn Mandarin · 看视频学中文

Aprenda mandarim assistindo a vídeos do YouTube. Enquanto o vídeo toca, a legenda aparece embaixo, palavra por palavra, com pinyin (com tons) em cima e os caracteres embaixo. Pronomes e o verbo 是 ficam coloridos.

## Como usar (no Windows, pelo Chrome ou Edge)

1. Abra o site do app.
2. Cole o link do vídeo do YouTube e clique em **Load video**.
3. Carregue a legenda em chinês de um destes jeitos:
   - **Botão de favoritos (o mais fácil)**: arraste o botão vermelho **字 Send to Mandarin app** do app para a barra de favoritos (uma vez só). No YouTube, ligue a legenda em chinês no botão CC, espere 2 segundos e clique no favorito. O app abre com o vídeo e a legenda prontos. O botão usa um recurso interno do YouTube, então pode parar de funcionar se o YouTube mudar. Nesse caso, use os jeitos abaixo.
   - **Abrir arquivo** `.srt` ou `.vtt`; ou
   - **Copiar a transcrição do YouTube**: no YouTube, abaixo do vídeo, clique em "...mais" e depois em **Mostrar transcrição**. Escolha a legenda em chinês, selecione todo o texto do painel, copie (Ctrl+C), cole na caixa do app (Ctrl+V) e clique em **Use this text**.
4. Dê play. A legenda acompanha a fala.

Para testar sem vídeo, clique em **Try the demo**.

## Editar as cores e as listas de palavras

As listas ficam na pasta [`rules/`](rules/). Cada arquivo é uma categoria:

| Arquivo | O que tem |
|---|---|
| `pronouns.json` | pronomes pessoais (我, 你, 他们…) |
| `to-be.json` | 是 e 不是 |
| `time-markers.json` | 了, 过, 在, 正在, 着, 会, 将, 要 (ativado na etapa 2) |
| `negations.json` | 不, 没 (opcional) |
| `segmentation.json` | ajustes na separação das palavras |

Para mudar uma cor, troque o valor de `color` (modo claro) ou `colorDark` (modo escuro). Para ligar ou desligar uma categoria, use `"enabled": true` ou `false`.

## Para quem programa

```bash
npm install
npm run dev     # abre o app em http://localhost:5173
npm test        # testes de legenda, segmentação, pinyin e destaque
npm run build   # gera a pasta dist/
```

Tecnologia: Vite + TypeScript, API oficial do player do YouTube, [pinyin-pro](https://github.com/zh-lx/pinyin-pro) para o pinyin, e `Intl.Segmenter` do navegador para separar as palavras.
