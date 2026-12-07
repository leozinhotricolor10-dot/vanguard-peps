# Como fazer o infográfico "COMO UTILIZAR?"

São duas partes: o **ComfyUI** desenha as ilustrações (personagem, fundo, texturas dos cartões) e o
**gerar-infografico.bat** monta a imagem final com os textos e a foto real do frasco.

## 1. Gerar as ilustrações no ComfyUI

1. Abra o ComfyUI.
2. No menu **Workflows** (barra da esquerda), abra **vanguard-01-personagem**.
   Leia o quadro amarelo "LEIA ANTES".
3. Clique em **Executar** (botão azul "Run"/"Queue"). Espere terminar (alguns minutos). Saem 4 imagens.
4. Faça o mesmo com **vanguard-02-fundo-e-cartoes** (sai o fundo e as 4 texturas dos cartões).

**Quer outra variação?** No quadro **KSampler**, troque o número da **seed** (qualquer número) e clique em
Executar de novo. A mesma seed sempre dá a mesma imagem.

- A Dra. Vanguard atual é a seed **141040** (a 4ª imagem do lote).
- Não mexa em modelo, steps, cfg, sampler, tamanho nem no nome do arquivo.

As imagens ficam em `C:\Users\leona\AppData\Local\Comfy-Desktop\ComfyUI-Shared\output\vanguard\`.
A montagem usa sempre **a mais nova** de cada tipo. Gostou de uma mais antiga ou de outra do lote?
Apague dessa pasta as que vieram depois dela.

## 2. Montar o infográfico

1. Dê **duplo clique** em `gerar-infografico.bat` (nesta pasta).
2. Digite o número do produto e aperte **Enter**.
3. A pasta **saida** abre sozinha com o resultado: `<produto>-como-usar.png` e `.jpg`.

Se aparecer **ATENCAO**, algum texto não coube ou encostou em outro: encurte a frase no arquivo do produto
e rode de novo.

## 3. Criar outro produto

1. Na pasta `dados`, copie `p41.json` e renomeie (ex.: `tsm5.json`).
2. Abra com o Bloco de Notas e troque:
   - `"saida"`: nome do arquivo final (ex.: `tsm5-como-usar`)
   - `"nome"`, `"subtitulo"`, `"mg"`: título, nome da substância e dosagem
   - `"foto"`: a foto do frasco em `assets\produtos\` do site (ex.: `tsm5-v2.webp`)
   - os textos dos 4 cartões (`"titulo"`, `"subtitulo"`, `"itens"`, `"destaque"`)
3. Mantenha as aspas e vírgulas como estão. Ícones possíveis nos itens: gota, relogio, girar, termometro,
   sol, cadeado, aviso, molecula, cubo, check, escudo, etiqueta, caixa, conversa, grafico, coracao, folha.
4. Rode o `gerar-infografico.bat` e escolha o produto novo.

## Para quem mexe no código

- `python gerar_infografico.py dados/p41.json` usa as ilustrações fixas de `assets/` (sempre igual).
- `python gerar_infografico.py dados/p41.json --comfy` usa as mais novas do ComfyUI (é o que o .bat faz).
- Prompts, modelos e seeds originais: `assets/geracao.json`. Workflows: `comfyui/`.
