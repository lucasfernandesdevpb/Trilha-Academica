# Indicadores — definições (Etapa 4)

Toda métrica tem **procedência** explícita, mostrada ao aluno:

| Procedência | Significado |
|---|---|
| **Oficial** | Impresso no histórico. Nunca recalculado nem arredondado na exibição. |
| **Calculado** | Contagem ou conta direta e exata sobre os dados lidos. |
| **Estimativa** | Depende de uma suposição explícita (fórmula ou projeção). Nunca é apresentado como oficial. |

Quando um indicador não pode ser obtido, ele aparece como **indisponível, com o motivo**; nunca com valor inventado.

## Conceitos básicos

- **Resultado final**: situação aprovada ou reprovada (por nota, por frequência, ou por ambas).
- **Tentativa**: cada matrícula com resultado final. Uma disciplina cursada duas vezes conta duas vezes.
- **Nota final**: nota numérica de uma tentativa. Trancadas, em andamento, pendentes e dispensadas não têm nota final.

## CRA

1. **Oficial sempre que o histórico informar.** As casas decimais impressas são preservadas.
2. Sem CRA oficial, há uma **estimativa**:
   - **Regra do documento**, quando o histórico descreve a sua (ex.: UFPB: "serão consideradas ... Aprovado, Dispensado,
     Reprovado e Falta" e "CRA = SUM( Média * CH Individual ) / CH Total");
   - **senão, regra genérica**: `Σ(nota × CH) / Σ CH` nas tentativas aprovadas e reprovadas com nota.
   - Disciplinas sem nota (ex.: dispensadas) ou sem peso (CH/créditos) não entram.
   - Créditos são usados como peso só se a fórmula do documento falar em créditos.
3. **Consistência**: com CRA oficial disponível, também recalculamos pela regra e mostramos a diferença ao aluno.

> **Evidência (histórico real usado nos testes):** aplicando literalmente a fórmula impressa no próprio documento, o
> recálculo ficou cerca de **0,1 ponto acima** do CRA oficial. Uma busca sistemática em 352 combinações de critérios
> (datas de corte, inclusão de reprovações por falta, equivalentes, dispensadas e trancadas no denominador) não
> encontrou nenhuma explicação consistente com a regra impressa. Conclusão: **o SIGAA usa critérios que não aparecem no
> documento**. Por isso o oficial tem prioridade absoluta e o "CRA acumulado por período" é rotulado como aproximado.

## Contagens

| Indicador | Definição |
|---|---|
| Aprovações | Tentativas com situação "aprovada". |
| Reprovações por nota | Situação "reprovada por nota/média". |
| Reprovações por frequência | Situação "reprovada por falta" **ou** "por nota e falta". |
| Em andamento | Matriculadas no momento. |
| Pendentes listadas | Componentes que o histórico lista como pendentes. Não representa toda a CH pendente (veja Carga horária). |
| Trancadas / Dispensadas | Situações correspondentes. |

## Médias e taxas

- **Média simples**: média aritmética das notas finais.
- **Média ponderada**: `Σ(nota × CH) / Σ CH` das notas finais.
- **Taxa de aprovação / reprovação**: aprovações (ou reprovações) ÷ tentativas. Somam 100%.

## Carga horária e progresso

- **Exigida, integralizada, pendente**: os totais **oficiais** do histórico. Sem eles:
  - integralizada **calculada** = soma da CH das aprovadas e dispensadas, sem equivalentes e extracurriculares (regra
    validada contra o total oficial do histórico real);
  - pendente = exigida − integralizada (quando houver exigida);
  - sem CH exigida, o progresso fica indisponível (não supomos o tamanho do curso).
- **Progresso no curso** = integralizada ÷ exigida, limitado a 100%.

## Por período

Para cada período letivo (ordem cronológica):

- **Média** do período: média das notas finais ponderada pela CH. A média simples também é calculada.
- **CRA acumulado (estimativa)**: a regra do CRA aplicada a todas as disciplinas até o período, inclusive.
- Aprovações, reprovações, trancadas, em andamento e CH aprovada.

## Tendência

- Reta de mínimos quadrados sobre as médias ponderadas dos períodos com notas (exige **≥ 3 períodos**).
- Inclinação arredondada a 2 casas (o valor exibido). **Estável** se |inclinação| ≤ **0,15 ponto por período**;
  acima disso, **em alta** ou **em queda**. A classificação usa o valor exibido para nunca contradizê-lo.
- **Início × recente**: média do terço inicial e do terço final dos períodos (ao menos 1 período cada).

## Quedas significativas

Queda da média ponderada de **≥ 1,5 ponto** entre dois períodos consecutivos com notas.

## Destaques e reprovações

- **Maiores / menores notas**: as 3 maiores e as 3 menores notas finais, sem repetir disciplinas entre as listas.
  Em caso de empate, aparece primeiro o período mais antigo.
- **Disciplinas com reprovação**: agrupadas por código, com número de reprovações, tentativas e situação atual
  (aprovada depois, cursando novamente ou ainda não aprovada).

## Ritmo de integralização (estimativa)

- Períodos concluídos = período atual − 1, se houver disciplina em andamento; senão, o período atual.
- Horas por período = integralizada ÷ períodos concluídos.
- Períodos restantes = ⌈pendente ÷ horas por período⌉. Conclusão projetada = concluídos + restantes.
- Classificação: **até o mínimo** / **entre o mínimo e o máximo** / **além do máximo** (prazos informados pelo
  histórico).
- **Não considera** pré-requisitos, oferta de turmas nem regras de estágio/TCC.

Os parâmetros (0,15; 1,5; 3; 3) estão em `src/core/analysis/constants.ts`.
