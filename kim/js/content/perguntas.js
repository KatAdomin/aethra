// QUIZ DE MATEMÁTICA — 1º ano do ensino médio.
// A cada aula o jogo sorteia uma pergunta de cada grupo. certa = posição da alternativa correta (0 a 3).
export const GRUPOS = [
  [ // função do 1º grau
    { pergunta: 'Se f(x) = 2x + 3, quanto vale f(5)?', lousa: 'f(x) = 2x + 3', opcoes: ['10', '13', '16', '25'], certa: 1 },
    { pergunta: 'Se f(x) = 3x − 4, quanto vale f(6)?', lousa: 'f(x) = 3x − 4', opcoes: ['14', '18', '22', '5'], certa: 0 },
    { pergunta: 'Para qual valor de x a função f(x) = 2x − 8 é igual a zero?', lousa: 'f(x) = 2x − 8', opcoes: ['x = 2', 'x = −4', 'x = 4', 'x = 8'], certa: 2 },
  ],
  [ // equação do 2º grau
    { pergunta: 'Quais são as raízes da equação x² − 5x + 6 = 0?', lousa: 'x² − 5x + 6 = 0', opcoes: ['1 e 6', '−2 e −3', '2 e 3', '5 e 6'], certa: 2 },
    { pergunta: 'Quais são as raízes da equação x² − 9 = 0?', lousa: 'x² − 9 = 0', opcoes: ['3 e −3', 'só 3', '9 e −9', '0 e 9'], certa: 0 },
    { pergunta: 'Na equação x² − 6x + 5 = 0, qual é o valor de Δ (delta)?', lousa: 'Δ = b² − 4ac', opcoes: ['56', '4', '36', '16'], certa: 3 },
  ],
  [ // progressão aritmética e Pitágoras
    { pergunta: 'Na sequência 3, 7, 11, 15…, qual é o 10º termo?', lousa: 'aₙ = a₁ + (n − 1)·r', opcoes: ['36', '39', '40', '43'], certa: 1 },
    { pergunta: 'Num triângulo retângulo com catetos 6 e 8, quanto mede a hipotenusa?', lousa: 'a² = b² + c²', opcoes: ['14', '12', '10', '9'], certa: 2 },
    { pergunta: 'Uma PA tem primeiro termo 2 e razão 5. Qual é o 6º termo?', lousa: 'aₙ = a₁ + (n − 1)·r', opcoes: ['27', '32', '30', '25'], certa: 0 },
  ],
];
