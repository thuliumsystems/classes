# ESB Trainer — v1.1

**Status:** escopo fechado pra implementação. Nada implementado ainda.
**Prazo:** ESB, fevereiro de 2027.
**Escopo:** ferramenta pessoal, usuário único, acesso privado pelo PC e pelo iPhone.

## 1. Objetivo

Plataforma pessoal de estudo pro ESB: módulos por categoria, quizzes, exercícios, referências e progresso. O 3D é só um recurso entre outros: cada módulo usa o formato que funciona melhor (texto, imagem, mapa ou 3D).

- **Weapons (M240B, M17, M249):** nomenclatura, segurança, referências oficiais e treino 3D de **disassembly/reassembly de operador** (field strip), no nível dos grupos principais do manual do operador.
- **Manuseio** (carregar, engatilhar, function check): fica em vídeo real, não em 3D.
- **Vídeos:** são referência do mundo real, pra mostrar que o passo existe e como é o manuseio. Não substituem a instrução oficial.

## 2. Princípios

- KISS, sem UI amadora.
- UI em inglês, responsiva, touch-first, testada no Safari iOS.
- Sem build por padrão (ES Modules + `importmap` local). Build, backend ou banco só entram se resolverem um problema real.
- Three.js e assets 3D carregam sob demanda (`import()` dinâmico), só quando abre um módulo 3D.
- Módulos novos entram pelo `catalog.json`, sem mexer no código central.

## 3. Deploy

- **VPS:** Nginx + HTTPS + auth (basic auth basta) na **árvore inteira**, não só no `index.html`.
- **Proxmox:** acesso só pela VPN existente.
- Caminhos relativos (funciona em subdiretório ou subdomínio).
- No Nginx:
  - MIME: `model/gltf-binary glb;` e `.js` como `text/javascript`.
  - Headers: `X-Content-Type-Options: nosniff` e `Referrer-Policy: no-referrer`.
- O Wiki aponta pra plataforma com link direto, sem iframe.

## 4. Stack

| Item | Uso |
|---|---|
| HTML / CSS / JS vanilla | UI, roteamento por `type` |
| Three.js (versão fixa em `vendor/three/`) | Viewer, OrbitControls, GLTFLoader, Raycaster, CSS2DRenderer, RoomEnvironment |
| Blender | Modelos e animações genéricas |
| GLB / JSON | Assets e conteúdo |
| LocalStorage | Progresso (MVP) |
| Nginx | Estático + proxy (se vier API) |
| Node + SQLite (WAL) | **Só se** o sync PC ↔ iPhone fizer falta depois do MVP. Sem Docker. |

## 5. Catálogo

```json
{
  "id": "m240b-ext",
  "category": "weapons",
  "title": "M240B — External ID",
  "type": "viewer3d",
  "dataFile": "data/modules/m240b-ext.json",
  "asset": "models/m240b_ext.glb",
  "source": "url / licença",
  "references": ["..."]
}
```

O `type` pode ser:
- `viewer3d`
- `sequence`: exercício de ordem de passos. Funciona com ou sem 3D: sem asset, vira uma lista de cards pra ordenar ou tocar na sequência.
- `quiz`
- `reference`

O `app.js` lê o `type` e carrega só o controller dele dentro de `<main id="workspace">`. Nada de framework próprio.

O JSON é validado no load, e o erro aparece de forma legível na UI.

### Categorias

- Weapons
- Medical Lane
- Land Navigation
- Communications
- Demais tarefas, conforme a lista oficial do evento (a confirmar)

## 6. Funcionalidades

### Viewer 3D
- Rotacionar, zoom, pan e reset, por mouse, toque e teclado.
- Seleção com destaque laranja, labels, painel contextual e isolamento visual.
- Fidelidade: grupos principais e as travas/pinos que o operador mexe, igual às figuras do manual. Sem mecanismo interno além disso.

### Sequence (3D ou 2D)

Fluxo 3D (ex.: M240B):
1. **Inspect:** a arma montada no tripé, com 360° livre.
2. **Disassembly:** toca na peça (ou no pino/trava) do passo atual.
   - Certo: a peça anima saindo e vai pra uma bandeja lateral.
   - Errado: flash vermelho e não avança.
3. **Desmontada:** os grupos principais ficam separados na bandeja, com nomes.
4. **Reassembly:** toca na peça certa da bandeja, ela anima encaixando no lugar (o mesmo movimento ao contrário). No fim, a arma está montada.

Regras:
- **Study:** destaque laranja da próxima peça, instrução do passo e botão "See it real", que abre o vídeo no timestamp do passo.
- **Test:** sem destaque nem dica. Conta erros e tempo de disassembly e de reassembly separados.
- Reinício e histórico.
- **Movimento:**
  - Padrão: tween declarado em JSON (`move`/`rotate`, espaço local do pai). O reverso é o mesmo tween ao contrário.
  - Clipe GLB só pra movimento composto (ex.: pino girando + peça saindo).

```json
{
  "model": "models/m240b_tripod.glb",
  "disassembly": [
    { "id": "step_01", "part": "part_xxx", "prompt": "...",
      "move": [0, 0.1, 0], "durationMs": 500,
      "ref": { "url": "https://youtu.be/...", "t": 95 },
      "source": "TM ..., para X" }
  ]
}
```

- O `reassembly` é derivado automaticamente: a mesma lista em ordem inversa. Só vale declarar separado se o manual tiver uma ordem diferente.
- O conteúdo dos passos sai do manual do operador. O vídeo é só o `ref`.

### Quiz e progresso
- `js/progress.js` com interface `async` desde o MVP.
- Grava no LocalStorage com `schemaVersion`.
- Export/import de JSON como backup (o Safari pode limpar o storage em certas condições).
- Se a API vier, ela pluga atrás da mesma interface sem mexer em quiz e sequence.

## 7. Visual e performance (Safari iOS)

- Um perfil padrão: PBR com `RoomEnvironment`, texturas até 2048² e sombra simples ou nenhuma.
- Toggle manual **Low** (sem sombra, texturas 1024²) se pesar.
- Sem limite rígido de MB: medir download, memória e FPS no iPhone real.
- Renderizar sob demanda: loop só durante interação ou animação. Medir o FPS só nesses momentos.
- `setPixelRatio(Math.min(devicePixelRatio, 2))`.
- `touch-action: none` no canvas e `pointer-events: none` nos labels. Tap só vale com menos de 5px de arraste, e multitouch nunca seleciona.
- Clonar material pra destaque, restaurar e dar `dispose` no clone.
- `dispose()` em geometrias, materiais e texturas ao trocar de modelo.
- `webglcontextlost`: mostrar uma mensagem e um botão de recarregar. Nada mais elaborado.
- `?debug=1` mostra FPS e `renderer.info.memory`, pra pegar vazamento.
- Testar sempre por HTTPS no iPhone.

## 8. Estrutura

```text
esb-trainer/
├── index.html
├── css/style.css
├── js/
│   ├── app.js        # roteador por type + import() dinâmico
│   ├── viewer.js     # sob demanda
│   ├── sequence.js
│   ├── quiz.js
│   └── progress.js
├── vendor/three/
├── models/
├── data/
│   ├── catalog.json
│   └── modules/
├── references/
└── README.md
```

`server/` e `audio/` só se forem adotados.

## 9. Roadmap

1. **Base:** shell da UI, `catalog.json`, roteador e `progress.js` (LocalStorage + backup).
2. **Quiz + Sequence 2D**, com o primeiro conteúdo real.
3. **Engine 3D:** blocos de teste. Seleção, tween de ida e volta, bandeja, Study/Test, `?debug=1`. Testar no iPhone.
4. **M240B:** modelo no tripé (dos arquivos Blender, com licença verificada), peças nomeadas, `sequence.json` a partir do manual e refs de vídeo.
5. **Conteúdo:** M17, M249 e demais categorias; confirmar a lista oficial de tarefas.
6. **Deploy privado** + link no Wiki.
7. **Opcional:** API SQLite, SFX, polimento visual.

## 10. Pronto quando

- Abre no desktop e no iPhone sem instalar nada.
- Módulo não 3D abre sem baixar o Three.js.
- Trocar de modelo várias vezes não faz o `renderer.info.memory` crescer sem parar.
- Toque não conflita com seleção nem com a rolagem.
- Módulo novo (3D ou não) entra só pelo `catalog.json`.
- Quiz e sequence registram resultado, o progresso sobrevive ao reload e o backup funciona.
- A M240B desmonta por toque até ficar toda separada e remonta até ficar completa. Peça errada pisca vermelho.
- App, assets e dados ficam todos atrás de auth ou VPN.

## 11. Fora do escopo

Comercial, multiusuário, app nativo, editor 3D, IA em runtime, física, CAD de engenharia, narração, Docker, perfis gráficos automáticos.

## 12. Histórico

- **v0.1–v0.4:** viewer estático, seleção, labels, catálogo, Safari.
- **v0.5:** exercícios interativos, Study/Test, low-poly, SFX.
- **v0.6–v0.7:** vira plataforma ESB; sem Cloudflare; dynamic import; `progress.js` async; auth na árvore toda; `?debug=1`.
- **v1.0:** fechamento.
  - Corte de overengineering: Docker, perfil High/4096², downgrade automático de FPS.
  - `sequence` vira tipo próprio e funciona sem 3D.
  - Roadmap reordenado: base, quiz e conteúdo antes do 3D.
  - Exemplo do contrato do catálogo e `webglcontextlost` simplificado.
- **v1.1:** volta o disassembly/reassembly 3D de operador para as armas.
  - Fluxo: inspect 360° no tripé → disassembly por toque → bandeja → reassembly por toque.
  - Fidelidade no nível dos grupos principais do manual.
  - Vídeo vira `ref` por passo ("See it real").
  - Manuseio fica só em vídeo.

**Pendente:** confirmar a lista oficial de tarefas do evento, as licenças dos assets e o local de hospedagem (VPS ou Proxmox).
