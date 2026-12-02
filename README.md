<div align="center">

<img src="frontend/src/app/icon.svg" width="72" alt="Logotipo do Portal Transparência Cultural" />

# Portal Transparência Cultural do Brasil

**Para onde vai o dinheiro público da cultura no Maranhão: cada contrato, empresa e emenda, com link para a fonte oficial.**

Gratuito, sem cadastro e com código aberto. Um projeto da **[10Dobro Prod](https://10dobroprod.com.br)**, criado por **[Ben-Hur Real Figueiró](https://br.linkedin.com/in/ben-hur-real-figueir%C3%B3-31876258)**.

[**Acessar o portal →**](https://desdobroprod-eng.github.io/transparencia10/)

[![Deploy](https://github.com/desdobroprod-eng/transparencia10/actions/workflows/deploy.yml/badge.svg)](https://github.com/desdobroprod-eng/transparencia10/actions/workflows/deploy.yml)
[![Coleta de dados](https://github.com/desdobroprod-eng/transparencia10/actions/workflows/collect.yml/badge.svg)](https://github.com/desdobroprod-eng/transparencia10/actions/workflows/collect.yml)
[![Código: AGPL-3.0](https://img.shields.io/badge/c%C3%B3digo-AGPL--3.0-blue)](LICENSE)
[![Dados: CC BY-NC 4.0](https://img.shields.io/badge/dados-CC%20BY--NC%204.0-lightgrey)](LICENSE-CC-BY-NC)

<img src="docs/imagens/tela-visao-geral-transparencia.png" alt="Visão Geral do portal: gasto por ente, total de contratos, fornecedores e emendas" width="900" />

</div>

---

## Por que este portal existe

Os dados de gasto público com cultura já são públicos. O problema é que estão espalhados: contratos no PNCP, empenhos no portal do Estado, emendas em planilhas, sócios de empresas na Receita, sanções na CGU. Cruzar tudo isso exige tempo e conhecimento técnico que a maioria das pessoas, jornalistas e conselheiros de cultura não tem.

O portal junta essas fontes num lugar só, atualiza sozinho duas vezes por semana e mostra cada informação com o link de onde ela saiu. Quem lê pode conferir na origem.

**Não é um portal de denúncia.** Ele mostra fatos e a fonte de cada fato. Interpretar e apurar cabe ao cidadão, à imprensa e aos órgãos de controle (TCE-MA, CGU, Ministério Público).

## O que já está no ar

Números da coleta de **30/11/2026**, período de 1º/01/2024 até a data da coleta:

| | |
|---|---|
| Contratos de cultura publicados no PNCP | **1.095** · R$ 290,2 milhões |
| Empresas e entidades fornecedoras | **470**, cada uma com ficha própria |
| Emendas parlamentares para a cultura | **346** · R$ 122,8 milhões empenhados |
| Empenhado pelo Estado em cultura (Secretaria de Cultura e FUNDECMA) | **R$ 1,72 bilhão** |
| Entes acompanhados | **6** |

**Entes acompanhados:** Governo do Estado do Maranhão (Secretaria de Estado da Cultura e FUNDECMA) e as prefeituras de São Luís, São José de Ribamar, Paço do Lumiar, Raposa e Pinheiro.

## O que dá para fazer no portal

| Página | Para que serve |
|---|---|
| **[Visão Geral](https://desdobroprod-eng.github.io/transparencia10/)** | Quanto cada ente gastou com cultura, quantos contratos e fornecedores, e observações sobre a qualidade dos dados de cada prefeitura. |
| **[Contratos](https://desdobroprod-eng.github.io/transparencia10/contratos/)** | Todos os contratos, do maior para o menor valor, com busca e filtros por ente e ano. Painel com os maiores fornecedores e os valores por ano. Cada linha abre o detalhe do contrato e a ficha do fornecedor. |
| **[Empresas](https://desdobroprod-eng.github.io/transparencia10/empresas/)** | Ficha de cada fornecedor: dados da Receita, sócios e dirigentes, sanções na CGU, contratos e emendas recebidas. |
| **[Emendas](https://desdobroprod-eng.github.io/transparencia10/emendas/)** | Emendas parlamentares estaduais e federais destinadas à cultura no Maranhão, com o beneficiário e o valor empenhado. |
| **[Missão Patrimônio](https://desdobroprod-eng.github.io/transparencia10/fiscalize/)** | Piloto de fiscalização cidadã: obras de patrimônio contratadas aparecem num mapa 3D de São Luís. O cidadão vai até o local e registra o que encontrou. |
| **Coincidências de Nomes** | Sócios de fornecedores com nome igual ao de servidores públicos. Acesso restrito, por envolver dados de pessoas físicas. |
| **[Metodologia](https://desdobroprod-eng.github.io/transparencia10/metodologia/)** | Como os dados são coletados, filtrados e conferidos, e o que fica de fora. |

<table>
<tr>
<td width="50%"><img src="docs/imagens/tela-contratos-transparencia.png" alt="Página de contratos com totais, maiores fornecedores e valores por ano e por ente" /></td>
<td width="50%"><img src="docs/imagens/tela-missao-patrimonio-transparencia.png" alt="Missão Patrimônio: mapa 3D do Centro de São Luís com as obras de patrimônio contratadas" /></td>
</tr>
<tr>
<td align="center"><sub>Contratos: do maior para o menor, com painel de resumo</sub></td>
<td align="center"><sub>Missão Patrimônio: obras no endereço do contrato, sobre o mapa real da Ilha</sub></td>
</tr>
</table>

## Fontes de dados

Todas as fontes são oficiais e de acesso público.

| Fonte | O que vem dela |
|---|---|
| [PNCP](https://pncp.gov.br) (Portal Nacional de Contratações Públicas) | Contratos das secretarias e prefeituras |
| [Portal da Transparência do Maranhão](https://www.transparencia.ma.gov.br) | Empenhos do Estado em cultura, emendas parlamentares, servidores estaduais |
| [SICONFI / Tesouro Nacional](https://siconfi.tesouro.gov.br) | Despesa por função Cultura dos municípios |
| [Portal da Transparência da CGU](https://portaldatransparencia.gov.br) | Empresas sancionadas (CEIS e CNEP) |
| [TCE-MA](https://www.tce.ma.gov.br/portaltransparencia/) | Remuneração de servidores municipais |
| Receita Federal, via [BrasilAPI](https://brasilapi.com.br) | Cadastro das empresas, sócios e dirigentes (QSA) |
| [OpenStreetMap](https://www.openstreetmap.org) | Mapa de São Luís e localização das obras (Missão Patrimônio) |

## Como funciona

```mermaid
flowchart LR
    A[Fontes oficiais<br/>PNCP · Portal MA · SICONFI<br/>CGU · TCE-MA · Receita] --> B[Coletor Python<br/>2x por semana]
    B --> C{Filtro de cultura}
    C -->|descarta| X[Asfalto, iluminação,<br/>esporte, outros setores]
    C -->|mantém| D[Enriquecimento<br/>ficha CNPJ, sócios, sanções]
    D --> E[JSON públicos]
    D --> F[Dados nominais<br/>cifrados AES-256]
    E & F --> G[Site estático Next.js<br/>GitHub Pages]
```

1. **Coleta.** O coletor (`collector/run.py`) consulta as fontes oficiais. Ele roda duas vezes por semana no GitHub Actions e uma vez por semana numa máquina no Brasil, porque o portal do Estado bloqueia acessos de fora do país.
2. **Filtro de cultura.** Só entra o que é cultura de fato: contratos de secretarias de cultura, ou de secretarias mistas quando o objeto é cultural. Conservação e restauro de patrimônio tombado também entram. Contratos de asfalto, iluminação pública ou esporte são descartados, mesmo que mencionem um bairro chamado "Cultura" ou uma rua com nome de artista.
3. **Enriquecimento.** Para cada fornecedor, o coletor monta a ficha com dados da Receita, quadro societário, sanções da CGU, contratos e emendas.
4. **Proteção de dados pessoais.** Cruzamentos que citam pessoas físicas (servidores) são cifrados com AES-256-GCM antes de sair do coletor. Nunca vão para o repositório em texto aberto.
5. **Guardas contra regressão.** Se uma fonte estiver fora do ar, o coletor mantém o dado anterior em vez de zerar o portal.
6. **Publicação.** Os dados viram arquivos JSON. O site é estático (Next.js) e é publicado no GitHub Pages a cada atualização. Não há servidor nem banco de dados para manter, e o custo de hospedagem é zero.

## Princípios

- **Fato com fonte.** Toda informação tem link para o documento oficial de onde saiu.
- **Sem acusação.** O portal não classifica empresas nem pessoas como suspeitas. Mostra o dado, e quem lê tira as conclusões.
- **Dados pessoais protegidos.** Cruzamentos com nomes de servidores ficam cifrados e com acesso restrito, conforme a LGPD.
- **Transparência sobre o próprio método.** O que foi excluído manualmente, e por quê, aparece na página de Metodologia. Exemplo: um contrato com valor lançado errado e depois cancelado.
- **Limites ditos claramente.** Quando uma prefeitura não publica contratos no PNCP, o portal informa isso em vez de mostrar zero como se fosse dado.

## Limitações conhecidas

- **Estado: empenho é diferente de contrato.** O Estado publica poucos contratos no PNCP (R$ 69,8 milhões). Já o empenhado em cultura passa de R$ 1,7 bilhão, porque inclui pessoal, convênios, editais, patrocínios e eventos. Por isso o portal mostra o empenho como medida do gasto do Estado, e os dois números não devem ser somados.
- **Municípios sem contratos no PNCP.** São José de Ribamar não tem contratos de cultura publicados no PNCP no período. Paço do Lumiar e Raposa publicam poucos. As observações sobre cada ente aparecem na Visão Geral.
- **Coincidência de nome não é parentesco.** Nome igual ou sobrenomes iguais entre sócio e servidor são um fato verificável, não prova de vínculo.

## Rodando localmente

Pré-requisitos: Python 3.12 e Node.js 20.

```bash
# 1. Coletor
cd collector
pip install -r requirements.txt
python run.py                      # todos os entes
python run.py --ente sao_luis      # um ente só
```

Entes disponíveis: `maranhao_estado`, `sao_luis`, `sao_jose_ribamar`, `paco_lumiar`, `raposa`, `pinheiro`.

```bash
# 2. Site
cd frontend
npm install
npm run dev                        # http://localhost:3000/transparencia10
```

Variáveis de ambiente, num `collector/.env` que não vai para o git:

| Variável | Para que serve | Obrigatória |
|---|---|---|
| `PORTAL_TRANSPARENCIA_API_KEY` | Consulta de sanções na API da CGU ([cadastro gratuito](https://api.portaldatransparencia.gov.br/api-de-dados/cadastrar-email)) | Não; sem ela, as sanções ficam de fora |
| `PORTAL_SENHA` | Cifra os dados nominais. Sem ela, esses dados não são gravados | Só para gerar cruzamentos |

## Estrutura do repositório

```
collector/              Coletor Python: fontes, filtro de cultura, fichas CNPJ, cifragem
backend/domain/rules/   Regras de cruzamento usadas pelo coletor
frontend/               Site Next.js (exportação estática)
  public/data/          Dados publicados (JSON e .enc)
supabase/               Banco e moderação do piloto Missão Patrimônio
scripts/                Atualização semanal e geração do mapa de São Luís
.github/workflows/      Coleta automática, deploy e manutenção
```

## Como contribuir

- **Achou um dado errado?** Abra uma [issue](https://github.com/desdobroprod-eng/transparencia10/issues) com o link do contrato ou da ficha e a fonte que mostra o valor correto.
- **Quer o seu município no portal?** Abra uma issue com o nome da prefeitura. O requisito é que ela publique contratos no PNCP.
- **Código.** Pull requests são bem-vindos. Cada mudança vai num branch próprio, com uma descrição do que muda, por que muda e como foi testado.
- **Imprensa e pesquisa.** Os dados podem ser usados livremente para fins não comerciais, citando a fonte.

## Aviso legal

Todos os dados vêm de fontes oficiais e públicas e são reproduzidos como publicados. Nada neste portal constitui acusação contra pessoas ou empresas. Divergências devem ser conferidas na fonte original indicada em cada registro e, quando for o caso, levadas aos órgãos de controle: [TCE-MA](https://www.tce.ma.gov.br), [CGU](https://www.gov.br/cgu) e [Ministério Público](https://www.mpma.mp.br).

## Licença

Licenciamento duplo, com os detalhes em [LICENSING.md](LICENSING.md):

- **Código:** [GNU AGPL-3.0](LICENSE). Quem modificar e oferecer o sistema, inclusive como serviço web, precisa abrir o código das modificações. [GPL-3.0](LICENSE-GPL) como alternativa para uso fora de rede.
- **Dados e conteúdo:** [CC BY-NC 4.0](LICENSE-CC-BY-NC). Uso livre citando a fonte, proibido uso comercial.

## Quem faz

<table>
<tr>
<td width="50%" valign="top">

### Ben-Hur Real Figueiró
**Criador do portal**

Engenheiro de IA, cineasta, diretor de fotografia e produtor cultural em São Luís (MA). Fundador da 10Dobro Prod. Coordena o comitê da Lei Paulo Gustavo no Maranhão e integra o Fórum Permanente de Audiovisual do Maranhão. Melhor Direção de Fotografia no Festival Guarnicê 2024.

O portal nasceu de quem conhece o setor cultural por dentro e sabe como é difícil acompanhar para onde vai o recurso público da cultura.

[LinkedIn](https://br.linkedin.com/in/ben-hur-real-figueir%C3%B3-31876258) · [GitHub](https://github.com/desdobroprod-eng) · [X @benhur_real](https://x.com/benhur_real) · [Portfólio](https://ben-hur-real-349ktbr.gamma.site)

</td>
<td width="50%" valign="top">

### 10Dobro Prod
**Desenvolvimento e manutenção**

Empresa de São Luís, Maranhão, fundada em 2018, que une produção audiovisual e engenharia de IA: sistemas com agentes de IA, automação, dados, software sob demanda e marketing de performance.

O Portal Transparência Cultural é mantido pela 10Dobro Prod como projeto de interesse público, sem custo para quem usa.

[10dobroprod.com.br](https://10dobroprod.com.br) · [LinkedIn](https://www.linkedin.com/company/10dobroprod) · [contato@10dobroprod.com.br](mailto:contato@10dobroprod.com.br)

</td>
</tr>
</table>

---

<div align="center">

**Portal Transparência Cultural do Brasil** · criado por [Ben-Hur Real Figueiró](https://br.linkedin.com/in/ben-hur-real-figueir%C3%B3-31876258) · desenvolvido pela [10Dobro Prod](https://10dobroprod.com.br), São Luís, Maranhão

<sub>Transparência pública · gastos com cultura · Maranhão · São Luís · contratos públicos · PNCP · emendas parlamentares · fiscalização cidadã · dados abertos</sub>

</div>
