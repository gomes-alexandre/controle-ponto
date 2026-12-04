# Controle de Ponto Pro

Aplicação web para controle de jornada e banco de horas. Roda inteiramente no navegador, sem servidor e sem instalação.

## Funcionalidades

- Registro diário de entrada, saída/retorno do almoço e saída final
- Cálculo automático de horas trabalhadas e saldo (banco de horas)
- Jornada esperada: 9h (seg a qui), 8h (sex), fins de semana contam como hora extra
- Painel com saldo total, horas positivas/negativas, dias trabalhados e meta do mês
- Gráfico de evolução do banco de horas
- Filtro por mês, edição e exclusão de registros
- Exportação para Excel (.xlsx)
- Layout responsivo (desktop e celular)

## Como usar

Abra o `index.html` no navegador, ou acesse a versão publicada:

https://gomes-alexandre.github.io/controle-ponto/

## Armazenamento de dados

Os registros ficam no `localStorage` do próprio navegador. Nenhum dado é enviado para servidores. Isso significa que:

- Os dados ficam disponíveis apenas no navegador e no computador em que foram criados
- Limpar os dados do navegador apaga os registros (use "Exportar para Excel" como backup)

## Ajustando a jornada

No início do `js/app.js`, edite o objeto `JORNADA_MINUTOS` (valores em minutos, `0` = domingo):

```js
const JORNADA_MINUTOS = { 0: 0, 1: 540, 2: 540, 3: 540, 4: 540, 5: 480, 6: 0 };
```

## Tecnologias

- HTML, CSS e JavaScript puro
- [Chart.js](https://www.chartjs.org/) (gráfico)
- [SheetJS](https://sheetjs.com/) (exportação Excel)

## Estrutura

```
index.html
css/style.css
js/app.js
```