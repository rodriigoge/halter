# Halter

App pessoal de musculação para Android. Monte suas fichas de treino (A, B, C… quantas quiser) escolhendo exercícios por grupo muscular, cada um com demonstração animada, e registre cada treino com carga, repetições, RIR e dor no joelho.

É um projeto de uso próprio: não é publicado em loja e é instalado direto por APK. Usa a mesma conta (Google ou e-mail) do Ritmo e do Contta.

<table>
  <tr>
    <td><img src="docs/screenshots/inicio.png" alt="Início com a semana, o próximo treino, peso, volume e frequência" width="240"></td>
    <td><img src="docs/screenshots/montar-ficha.png" alt="Montar ficha escolhendo os grupos musculares no mapa do corpo" width="240"></td>
    <td><img src="docs/screenshots/treino.png" alt="Treino em andamento com séries, carga, RIR e dor no joelho" width="240"></td>
  </tr>
  <tr>
    <td><img src="docs/screenshots/exercicio.png" alt="Detalhe do exercício com demonstração e histórico" width="240"></td>
    <td><img src="docs/screenshots/biblioteca.png" alt="Biblioteca de exercícios com filtro de impacto no joelho" width="240"></td>
    <td><img src="docs/screenshots/evolucao.png" alt="Evolução com peso, volume e séries por grupo" width="240"></td>
  </tr>
</table>

<sub>Telas do protótipo de layout.</sub>

Layout de referência: [Halter — Layout v1](https://claude.ai/artifact/24KJt5TUAjHkvq7FZqh5rH). Especificação: [docs/SPEC.md](docs/SPEC.md).

## O que o app faz

- **Início:** próximo treino (pelo dia da semana ou pela sequência A → B → C), semana, peso, volume dos últimos 7 dias e frequência no mês.
- **Fichas:** suas fichas e modelos prontos (ABC, Superior/Inferior, Full body, Push/Pull/Legs) para usar como base.
- **Montar ficha:** grupos musculares no mapa do corpo, exercícios da biblioteca, séries e faixa de repetições, observação e ordem.
- **Exercícios:** biblioteca com busca, filtro por grupo e por impacto no joelho; cada exercício tem fotos alternadas como GIF, passo a passo, última carga, recorde e histórico.
- **Treino em andamento:** carga e reps de cada série já preenchidas com a última vez, ✓ por série, RIR e dor no joelho (0–10). Fica salvo no celular até concluir; sem timer de descanso.
- **Evolução:** peso corporal, treinos por semana, volume, séries por grupo e recordes, por período.
- **Joelho:** todo exercício tem impacto baixo, médio ou alto no joelho, com aviso na ficha e filtro na biblioteca.

## Tecnologias

| Parte      | Tecnologia                                                            |
| ---------- | --------------------------------------------------------------------- |
| App        | React Native, Expo e expo-router, em TypeScript                       |
| Dados      | Supabase (Postgres com Row Level Security), tabelas `halter_*`        |
| Exercícios | Catálogo próprio em PT-BR com fotos do [free-exercise-db] (Unlicense) |
| Acesso     | Login com Google ou e-mail                                            |
| Build      | EAS Build (APK) e EAS Update                                          |
| Testes     | Jest                                                                  |

[free-exercise-db]: https://github.com/yuhonas/free-exercise-db

As tabelas ficam no mesmo projeto Supabase do Ritmo, com o prefixo `halter_`. Salvar uma ficha e concluir um treino são feitos por funções no banco (`halter_save_plan`, `halter_finish_session`), cada uma numa transação.

## Rodando o projeto

Copie `.env.example` para `.env` e preencha com os dados do projeto Supabase e do login com Google. O login com Google usa código nativo, então o app não roda no Expo Go: é preciso um development build do EAS.

| Comando                  | O que faz                                                       |
| ------------------------ | --------------------------------------------------------------- |
| `npm start`              | Inicia o Metro para o development build                         |
| `npm run build:preview`  | Gera o APK no EAS                                               |
| `npm run update:preview` | Publica uma atualização pelo ar                                 |
| `npm run catalog:check`  | Confere o catálogo contra o free-exercise-db baixado em `data/` |
| `npm run typecheck`      | Verifica os tipos                                               |
| `npm run lint`           | ESLint                                                          |
| `npm test`               | Testes                                                          |
| `npm run format`         | Prettier                                                        |

Os ícones são gerados por `node scripts/make-icons.mjs`.

## Organização

```text
app/                         Rotas: login, abas, ficha, exercício e treino
src/design-system/           Cores, tipografia, ícones, componentes, mapa do corpo e gráficos
src/features/exercises/      Catálogo de exercícios, busca e filtros
src/features/workouts/       Fichas, treinos, estatísticas e modelos prontos
src/shared/                  Datas e cliente do Supabase
supabase/migrations/         Estrutura do banco
scripts/                     Conferência do catálogo e geração dos ícones
```
