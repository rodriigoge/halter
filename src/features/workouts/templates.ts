import type { PlanDraft } from './types';

// Ready-made programs ("Modelos prontos"). Choosing one copies its plans
// into the user's own list, where they can be edited freely.

export type Template = {
  id: string;
  name: string;
  frequency: string;
  level: string;
  description: string;
  color: string;
  plans: PlanDraft[];
};

type Item = [
  exerciseId: string,
  sets: number,
  repsMin: number,
  repsMax: number,
];

const plan = (
  letter: string,
  title: string,
  weekday: number | null,
  items: Item[],
): PlanDraft => ({
  letter,
  title,
  weekday,
  exercises: items.map(([exerciseId, sets, repsMin, repsMax]) => ({
    exerciseId,
    sets,
    repsMin,
    repsMax,
    note: null,
  })),
});

export const TEMPLATES: Template[] = [
  {
    id: 'abc',
    name: 'ABC clássico',
    frequency: '3x por semana',
    level: 'Iniciante e intermediário',
    description:
      'Um dia de pernas, um de peito e costas e um de ombros e braços.',
    color: '#E6F7A8',
    plans: [
      plan('A', 'Pernas', 1, [
        ['leg-press-45', 4, 8, 12],
        ['agachamento-maquina', 3, 8, 12],
        ['cadeira-flexora', 3, 10, 12],
        ['stiff-halteres', 3, 10, 12],
        ['cadeira-abdutora', 3, 12, 15],
        ['panturrilha-maquina', 3, 12, 15],
      ]),
      plan('B', 'Peito e costas', 3, [
        ['supino-reto-barra', 3, 8, 10],
        ['puxador-frontal', 3, 8, 10],
        ['supino-inclinado-halteres', 3, 8, 12],
        ['remada-baixa', 3, 8, 12],
        ['voador', 3, 10, 12],
        ['abdominal-declinado', 3, 12, 15],
      ]),
      plan('C', 'Ombros e braços', 5, [
        ['desenvolvimento-halteres', 3, 8, 10],
        ['elevacao-lateral', 4, 12, 15],
        ['crucifixo-inverso-maquina', 3, 12, 15],
        ['triceps-corda', 3, 10, 12],
        ['rosca-alternada', 3, 10, 12],
        ['elevacao-pernas', 3, 12, 15],
      ]),
    ],
  },
  {
    id: 'upper-lower',
    name: 'Superior / Inferior',
    frequency: '4x por semana',
    level: 'Intermediário',
    description:
      'Dois treinos de tronco e dois de pernas: cada grupo duas vezes na semana.',
    color: '#DCD6FB',
    plans: [
      plan('A', 'Superior 1', 1, [
        ['supino-reto-barra', 4, 6, 8],
        ['remada-curvada', 4, 6, 8],
        ['desenvolvimento-halteres', 3, 8, 10],
        ['puxador-frontal', 3, 8, 10],
        ['rosca-direta', 2, 10, 12],
        ['triceps-polia-barra', 2, 10, 12],
      ]),
      plan('B', 'Inferior 1', 2, [
        ['leg-press-45', 4, 8, 10],
        ['terra-romeno', 3, 8, 10],
        ['cadeira-flexora', 3, 10, 12],
        ['elevacao-pelvica', 3, 8, 12],
        ['panturrilha-maquina', 4, 10, 15],
      ]),
      plan('C', 'Superior 2', 4, [
        ['supino-inclinado-halteres', 3, 8, 12],
        ['serrote', 3, 8, 12],
        ['elevacao-lateral', 4, 12, 15],
        ['puxador-triangulo', 3, 10, 12],
        ['rosca-martelo', 3, 10, 12],
        ['triceps-corda', 3, 10, 12],
      ]),
      plan('D', 'Inferior 2', 5, [
        ['agachamento-maquina', 4, 8, 10],
        ['stiff-halteres', 3, 10, 12],
        ['mesa-flexora', 3, 10, 12],
        ['cadeira-adutora', 3, 12, 15],
        ['panturrilha-sentado', 4, 12, 15],
        ['prancha', 3, 30, 45],
      ]),
    ],
  },
  {
    id: 'full-body',
    name: 'Corpo inteiro',
    frequency: '3x por semana',
    level: 'Iniciante',
    description: 'Todos os grupos em cada treino, com poucos exercícios.',
    color: '#CDE7F7',
    plans: [
      plan('A', 'Corpo inteiro A', 1, [
        ['leg-press-45', 3, 10, 12],
        ['supino-maquina', 3, 10, 12],
        ['puxador-frontal', 3, 10, 12],
        ['desenvolvimento-maquina', 3, 10, 12],
        ['abdominal-supra', 3, 15, 20],
      ]),
      plan('B', 'Corpo inteiro B', 3, [
        ['agachamento-goblet', 3, 10, 12],
        ['remada-maquina', 3, 10, 12],
        ['supino-inclinado-halteres', 3, 10, 12],
        ['cadeira-flexora', 3, 10, 12],
        ['prancha', 3, 30, 45],
      ]),
      plan('C', 'Corpo inteiro C', 5, [
        ['elevacao-pelvica', 3, 10, 12],
        ['supino-reto-halteres', 3, 10, 12],
        ['remada-baixa', 3, 10, 12],
        ['elevacao-lateral', 3, 12, 15],
        ['elevacao-pernas', 3, 12, 15],
      ]),
    ],
  },
  {
    id: 'ppl',
    name: 'Empurrar, puxar, pernas',
    frequency: '6x por semana',
    level: 'Avançado',
    description: 'Ciclo de três treinos repetido duas vezes na semana.',
    color: '#FDDDBB',
    plans: [
      plan('A', 'Empurrar', null, [
        ['supino-reto-barra', 4, 6, 8],
        ['desenvolvimento-halteres', 3, 8, 10],
        ['supino-inclinado-halteres', 3, 8, 12],
        ['elevacao-lateral', 4, 12, 15],
        ['triceps-corda', 3, 10, 12],
        ['triceps-frances-corda', 3, 10, 12],
      ]),
      plan('B', 'Puxar', null, [
        ['barra-fixa', 4, 6, 10],
        ['remada-curvada', 4, 6, 8],
        ['puxador-triangulo', 3, 8, 12],
        ['face-pull', 3, 12, 15],
        ['rosca-direta', 3, 8, 12],
        ['rosca-martelo', 3, 10, 12],
      ]),
      plan('C', 'Pernas', null, [
        ['agachamento-maquina', 4, 6, 10],
        ['terra-romeno', 3, 8, 10],
        ['leg-press-45', 3, 10, 12],
        ['mesa-flexora', 3, 10, 12],
        ['panturrilha-maquina', 4, 10, 15],
        ['abdominal-polia', 3, 12, 15],
      ]),
    ],
  },
];
