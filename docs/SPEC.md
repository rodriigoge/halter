# Halter — especificação (rascunho v0.1)

App de musculação para montar a própria **Ficha de Treino** a partir de uma biblioteca de exercícios ilustrados, registrar cargas na academia e acompanhar a evolução. Irmão do Ritmo e do Contta: mesma stack, mesma organização de código.

## Decisões fechadas

| Tema | Decisão |
| --- | --- |
| Nome | **Halter** |
| Escopo | Ficha + registro do treino (séries, reps, carga, RIR, dor no joelho) |
| Fichas | A/B/C por padrão, mas o usuário cria quantas quiser (D, E, "Pernas 2"…) |
| Biblioteca | free-exercise-db (licença livre, ~800 exercícios, 2 fotos início/fim animadas), nomes traduzidos para PT-BR, embarcada no app (funciona offline) |
| Modelos prontos | Sim: ABC hipertrofia, Upper/Lower, Full body etc. — copiar e ajustar |
| Durante o treino | Mostra a carga da última vez; **sem timer** de descanso |
| Evolução | Entra no MVP: carga por exercício, volume semanal por grupo, recordes |
| Joelho (LCA) | Etiqueta de impacto no joelho por exercício (baixo/médio/alto) + filtro; campo de dor 0–10 no registro |
| Backend | Supabase novo (projeto próprio), login e-mail + Google, RLS |
| Histórico | Importar as 160 séries do diário-fitness (`diario.series_treino`) |
| Ficha inicial | O A-B-C atual já vem cadastrado como primeira ficha |

## Categorias (grupos musculares)

Peito · Costas · Ombros · Bíceps · Tríceps · Abdômen · Quadríceps · Posterior · Glúteos · Panturrilha
(Pernas = Quadríceps + Posterior + Glúteos + Panturrilha, usado como agrupador na UI.)

## Stack (igual a Ritmo/Contta)

Expo SDK 57 (development build) · React Native 0.86 · TypeScript · Expo Router com rotas protegidas · Supabase (Auth + Postgres + RLS) · Google Sign-In nativo · react-native-svg · expo-sqlite (cache/biblioteca local) · expo-haptics · EAS Build/Update · Jest + RNTL. Estrutura `src/design-system`, `src/features/*`, `src/shared`, `supabase/migrations`.

## Telas

1. **Onboarding + login** (padrão Ritmo).
2. **Início** — grade de cards (ref. 01): próxima ficha do dia com anel de progresso, peso corporal, calendário de pontos dos meses com dias treinados, volume levantado nos últimos 7 dias, card "+" para nova ficha. Faixa de semana no topo (ref. 03).
3. **Fichas** — lista das fichas (A, B, C…), cada uma com dia da semana opcional e grupos trabalhados.
4. **Montar ficha** — escolher grupos no **mapa do corpo** frente/costas (refs. 02 e 04) ou em chips; para cada grupo, abrir a biblioteca filtrada e escolher exercícios; definir séries × faixa de reps; reordenar arrastando; lista numerada (ref. 05).
5. **Biblioteca** — busca, filtro por grupo, equipamento e impacto no joelho; card com animação de 2 quadros.
6. **Detalhe do exercício** — animação grande, músculos principais/secundários destacados no mapa, instruções em PT-BR, histórico de cargas e recorde.
7. **Treino em andamento** — exercício por exercício: séries com reps, carga (pré-preenchida com a última), RIR, dor no joelho; marcar série feita com háptico.
8. **Evolução** — gráfico de carga por exercício, volume semanal por grupo, recordes.
9. **Perfil** — dados, peso, tema, exportar/importar, excluir conta. Tab bar em pílula (ref. 07).

## Direção visual (a confirmar)

- Base escura com acento **lima/amarelo-limão** (refs. 02, 03, 05) — botões primários em pílula, números grandes.
- Tema claro com cards em **tons pastel** por grupo muscular (refs. 06, 08).
- Cards de cantos bem arredondados, números grandes e unidades em cinza (ref. 01).
- Mapa do corpo como ilustração SVG própria (desenhada para o Halter, não copiada das referências).

## Modelo de dados (rascunho)

- `exercises` (biblioteca, embarcada + espelho opcional): id, nome_pt, nome_en, grupo_principal, grupos_secundarios[], equipamento, impacto_joelho, imagens[], instrucoes_pt.
- `plans` (fichas): id, user_id, nome ("A"), titulo ("Pernas"), dia_semana?, ordem.
- `plan_exercises`: plan_id, exercise_id (ou custom), ordem, series, reps_min, reps_max, observacao.
- `sessions` (treino feito): id, user_id, plan_id, data, inicio, fim.
- `sets`: session_id, exercise_id, serie, reps, carga_kg, rir, dor_joelho, observacao.
- `body_weights`: user_id, data, peso_kg.
- Exercícios personalizados (ex.: "Cadeira extensora unilateral, amplitude parcial") quando não houver equivalente na biblioteca.

## Referências e layout

- Referências: [docs/references](references/).
- Layout v1 (canvas, mesmo formato do Contta): https://claude.ai/artifact/24KJt5TUAjHkvq7FZqh5rH
