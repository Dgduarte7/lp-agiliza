# AgilizaRI · Regularização de imóveis

Landing page de uma consultoria de regularização de imóveis (escritura, registro, ITBI, averbação, usucapião, inventário).

**[▶ Ver ao vivo](https://dgduarte7.github.io/lp-agiliza/)**

## Destaques
- **Cena 3D no topo**: uma quadra em wireframe onde um scanner percorre os lotes e o lote analisado fica "regular"; um rótulo HTML acompanha o lote na tela.
- Seções de serviços, processo em 4 etapas, sobre, depoimentos, perguntas frequentes e contato.
- Carrossel 3D de depoimentos (arrastável no celular), cards com inclinação 3D e entrada em cascata ao rolar.
- Formulário que monta a mensagem e abre o WhatsApp, com máscara de telefone.
- Layout responsivo e respeito à preferência do sistema por menos movimento.
- Three.js servido localmente (`vendor/`): a página funciona até sem internet para a CDN.

## Estrutura
```
index.html          conteúdo da página
style.css           visual e responsividade
script.js           interações (menu, animações ao rolar, carrossel, formulário → WhatsApp)
city.js             cena 3D do topo (Three.js)
vendor/three.min.js biblioteca Three.js
```

## Tecnologias
HTML5 · CSS3 · JavaScript · Three.js

---
Feito por **Douglas Duarte** · [Outros projetos](https://github.com/Dgduarte7)
