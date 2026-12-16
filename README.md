<p align="center">
  <img src="public/icon/128.png" alt="ClaimWolf" width="128">
</p>

<h1 align="center">ClaimWolf</h1>
<p align="center"><b>Discover. Claim. Play.</b></p>

<p align="center">
  Extensão para Edge e Chrome que resgata automaticamente jogos grátis da Steam, Epic Games, GOG, IndieGala e Prime Gaming. Basta ficar logado nas lojas.
</p>

---

## ✨ Recursos

- **Resgate automático** de jogos que ficam grátis por tempo limitado na Steam, Epic, GOG, IndieGala e Prime Gaming.
- **Verificação em vários intervalos:** a cada minuto, 5 minutos, 10 minutos, de hora em hora ou uma vez por dia.
- **Aba "Jogos grátis":** o que está de graça agora, em cada loja.
- **Aba "Jogos resgatados":** histórico de tudo o que a extensão resgatou para você.
- **Aba "Free-to-play":** lista dos jogos free-to-play da Steam em alta e dos mais novos, só para você escolher e instalar.
- **Itch.io:** lista de jogos do itch.io com 100% de desconto.
- **Modo "Só listar":** mostra os jogos grátis e deixa você resgatar manualmente.
- **Filtro de avaliação** da Steam: só resgata jogos acima da nota que você escolher.
- **Interface preta** com a identidade do ClaimWolf.
- Sem coleta de dados: nada é enviado para servidores do autor.

## 📥 Instalação (Edge / Chrome)

1. Baixe a versão compilada ou gere a sua (veja abaixo) e **descompacte** numa pasta que você não vá apagar.
2. Abra `edge://extensions` (ou `chrome://extensions`).
3. Ative o **Modo do desenvolvedor**.
4. Clique em **Carregar sem pacote** e escolha a pasta descompactada.
5. Fique logado na Steam, Epic e nas outras lojas. O resto é automático.

## 🛠️ Compilar a partir do código

Requer [Node.js](https://nodejs.org) 22 ou mais novo.

```bash
npm ci
npm run build
```

A extensão compilada sai em `.output/chrome-mv3` (ou `dist/chrome-mv3`, conforme a versão do WXT). Carregue essa pasta no navegador como acima.

## 🔒 Privacidade

A extensão age dentro das suas contas já logadas nas lojas e guarda tudo (configurações e histórico) apenas no seu navegador. Permissões extras de lojas só são pedidas quando você ativa a loja correspondente.

## ⚠️ Sobre os jogos free-to-play da Steam

Jogos sempre gratuitos da Steam (como Dota 2 ou CS2) **não podem ser adicionados à biblioteca pela loja**: a Steam só os adiciona quando você os abre ou instala. Por isso o ClaimWolf os lista na aba "Free-to-play", mas não os resgata sozinho.

## 💬 Comunidade e contato

- GitHub: [KinquilhariaNerd](https://github.com/KinquilhariaNerd)
- Discord: [grupo Dog Soldiers](https://discord.gg/n2edYHScw)

## 📄 Licença e créditos

Este projeto é uma versão modificada do [Free Game Claimer](https://github.com/spin311/epic-free-games-claim), de **spin311**, e segue a mesma licença, **GPL-3.0**. Veja o arquivo [LICENSE](LICENSE).

As alterações incluem: novo nome e visual, intervalos de verificação curtos, histórico de jogos resgatados, listas de free-to-play e itch.io, e remoção de coleta de dados e de links do projeto original.
