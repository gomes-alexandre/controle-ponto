/*
=========================
CONSTANTES
=========================
*/

const CHAVE_STORAGE = "registros";

// Jornada esperada em minutos, por dia da semana (0 = domingo)
const JORNADA_MINUTOS = {
    0: 0,
    1: 540,
    2: 540,
    3: 540,
    4: 540,
    5: 480,
    6: 0
};

const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

const $ = id => document.getElementById(id);

const el = {
    form: $("formPonto"),
    titulo: $("tituloFormulario"),
    btnSalvar: $("btnSalvar"),
    btnCancelar: $("btnCancelar"),
    btnExportar: $("btnExportar"),
    filtroMes: $("filtroMes"),
    tabela: $("tabelaRegistros"),
    mensagem: $("mensagem"),
    campos: {
        data: $("data"),
        entrada: $("entrada"),
        saidaAlmoco: $("saidaAlmoco"),
        retornoAlmoco: $("retornoAlmoco"),
        saidaFinal: $("saidaFinal")
    }
};

let registroEmEdicao = null;
let graficoBancoHoras = null;
let temporizadorMensagem = null;

/*
=========================
FORMATAÇÃO
=========================
*/

function horaParaMinutos(hora) {
    const [h, m] = hora.split(":").map(Number);
    return (h * 60) + m;
}

function minutosParaHora(minutos) {
    const horas = Math.floor(minutos / 60);
    const mins = minutos % 60;
    return `${String(horas).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

function minutosParaSaldo(minutos) {
    return (minutos >= 0 ? "+" : "-") + minutosParaHora(Math.abs(minutos));
}

// "T00:00:00" força data local (sem isso o JS usa UTC e erra o dia)
function dataLocal(data) {
    return new Date(data + "T00:00:00");
}

function formatarData(data) {
    const diaSemana = DIAS_SEMANA[dataLocal(data).getDay()];
    return `${diaSemana} ${data.split("-").reverse().join("/")}`;
}

function hojeISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function textoStatus(saldo) {
    if (saldo > 0) return "Extra";
    if (saldo < 0) return "Débito";
    return "Normal";
}

function classeSaldo(saldo) {
    if (saldo > 0) return "positivo";
    if (saldo < 0) return "negativo";
    return "neutro";
}

/*
=========================
MENSAGENS
=========================
*/

function mostrarMensagem(texto, tipo = "erro") {

    el.mensagem.textContent = texto;
    el.mensagem.className = `mensagem mensagem--${tipo}`;
    el.mensagem.hidden = false;

    clearTimeout(temporizadorMensagem);

    temporizadorMensagem = setTimeout(() => {
        el.mensagem.hidden = true;
    }, 4000);
}

/*
=========================
CÁLCULO
=========================
*/

function calcularSaldo(registro) {

    const entrada = horaParaMinutos(registro.entrada);
    const saidaAlmoco = horaParaMinutos(registro.saidaAlmoco);
    const retornoAlmoco = horaParaMinutos(registro.retornoAlmoco);
    const saidaFinal = horaParaMinutos(registro.saidaFinal);

    const horasTrabalhadas =
        (saidaAlmoco - entrada) +
        (saidaFinal - retornoAlmoco);

    const jornadaEsperada = JORNADA_MINUTOS[dataLocal(registro.data).getDay()];

    return {
        horasTrabalhadas,
        saldo: horasTrabalhadas - jornadaEsperada
    };
}

/*
=========================
ARMAZENAMENTO
=========================
Guarda apenas os horários digitados; horas e saldo são
recalculados ao carregar (regras novas valem para tudo).
*/

function obterRegistros() {
    try {
        const lista = JSON.parse(localStorage.getItem(CHAVE_STORAGE)) || [];
        return lista.map(r => ({ ...r, ...calcularSaldo(r) }));
    } catch (erro) {
        return [];
    }
}

function salvarRegistros(lista) {

    const limpos = lista.map(r => ({
        id: r.id,
        data: r.data,
        entrada: r.entrada,
        saidaAlmoco: r.saidaAlmoco,
        retornoAlmoco: r.retornoAlmoco,
        saidaFinal: r.saidaFinal
    }));

    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(limpos));
}

function obterRegistrosFiltrados() {

    const mes = el.filtroMes.value;

    return obterRegistros()
        .filter(r => !mes || r.data.startsWith(mes))
        .sort((a, b) => a.data.localeCompare(b.data));
}

/*
=========================
VALIDAÇÃO
=========================
*/

function validarHorarios(registro) {

    const entrada = horaParaMinutos(registro.entrada);
    const saidaAlmoco = horaParaMinutos(registro.saidaAlmoco);
    const retornoAlmoco = horaParaMinutos(registro.retornoAlmoco);
    const saidaFinal = horaParaMinutos(registro.saidaFinal);

    if (saidaAlmoco <= entrada) {
        mostrarMensagem("A saída para almoço deve ser maior que a entrada.");
        return false;
    }

    if (retornoAlmoco <= saidaAlmoco) {
        mostrarMensagem("O retorno do almoço deve ser maior que a saída para almoço.");
        return false;
    }

    if (saidaFinal <= retornoAlmoco) {
        mostrarMensagem("A saída final deve ser maior que o retorno do almoço.");
        return false;
    }

    return true;
}

/*
=========================
FORMULÁRIO
=========================
*/

function limparFormulario() {

    el.form.reset();
    el.campos.data.value = hojeISO();

    registroEmEdicao = null;

    el.titulo.textContent = "Novo Registro";
    el.btnSalvar.textContent = "Salvar Registro";
    el.btnCancelar.hidden = true;
}

function salvarRegistro(event) {

    event.preventDefault();

    const registro = {
        id: Date.now(),
        data: el.campos.data.value,
        entrada: el.campos.entrada.value,
        saidaAlmoco: el.campos.saidaAlmoco.value,
        retornoAlmoco: el.campos.retornoAlmoco.value,
        saidaFinal: el.campos.saidaFinal.value
    };

    if (!validarHorarios(registro)) {
        return;
    }

    const registros = obterRegistros();

    const duplicado = registros.some(
        r => r.data === registro.data && r.id !== registroEmEdicao
    );

    if (duplicado) {
        mostrarMensagem("Já existe um registro para esta data.");
        return;
    }

    if (registroEmEdicao) {

        const indice = registros.findIndex(r => r.id === registroEmEdicao);

        if (indice !== -1) {
            registro.id = registroEmEdicao;
            registros[indice] = registro;
        }

        mostrarMensagem("Registro atualizado.", "sucesso");

    } else {
        registros.push(registro);
        mostrarMensagem("Registro salvo.", "sucesso");
    }

    salvarRegistros(registros);
    limparFormulario();
    listarRegistros();
}

function editarRegistro(id) {

    const registro = obterRegistros().find(r => r.id === id);

    if (!registro) return;

    Object.keys(el.campos).forEach(campo => {
        el.campos[campo].value = registro[campo];
    });

    registroEmEdicao = id;

    el.titulo.textContent = "Editando Registro";
    el.btnSalvar.textContent = "Atualizar Registro";
    el.btnCancelar.hidden = false;

    listarRegistros();

    el.form.scrollIntoView({ behavior: "smooth", block: "center" });
}

function excluirRegistro(id) {

    if (!confirm("Deseja realmente excluir este registro?")) {
        return;
    }

    if (registroEmEdicao === id) {
        limparFormulario();
    }

    salvarRegistros(obterRegistros().filter(r => r.id !== id));

    listarRegistros();
    mostrarMensagem("Registro excluído.", "sucesso");
}

/*
=========================
TABELA
=========================
*/

function linhaRegistro(r) {

    const classe = classeSaldo(r.saldo);

    return `
        <tr class="${r.id === registroEmEdicao ? "linha-edicao" : ""}">
            <td data-label="Data">${formatarData(r.data)}</td>
            <td data-label="Entrada">${r.entrada}</td>
            <td data-label="Saída Almoço">${r.saidaAlmoco}</td>
            <td data-label="Retorno">${r.retornoAlmoco}</td>
            <td data-label="Saída Final">${r.saidaFinal}</td>
            <td data-label="Horas Trabalhadas">${minutosParaHora(r.horasTrabalhadas)}</td>
            <td data-label="Saldo" class="texto--${classe}">${minutosParaSaldo(r.saldo)}</td>
            <td data-label="Status"><span class="badge badge--${classe}">${textoStatus(r.saldo)}</span></td>
            <td data-label="Ações">
                <button type="button" class="btn btn--pequeno" data-acao="editar" data-id="${r.id}">Editar</button>
                <button type="button" class="btn btn--pequeno btn--perigo" data-acao="excluir" data-id="${r.id}">Excluir</button>
            </td>
        </tr>
    `;
}

function listarRegistros() {

    const registros = obterRegistrosFiltrados();

    el.tabela.innerHTML = registros.length
        ? registros.map(linhaRegistro).join("")
        : `<tr><td colspan="9" class="vazio">Nenhum registro encontrado.</td></tr>`;

    atualizarDashboard(registros);
    atualizarGrafico(registros);
}

/*
=========================
DASHBOARD
=========================
*/

function atualizarDashboard(registros) {

    let saldoTotal = 0;
    let horasPositivas = 0;
    let horasNegativas = 0;

    registros.forEach(r => {

        saldoTotal += r.saldo;

        if (r.saldo >= 0) {
            horasPositivas += r.saldo;
        } else {
            horasNegativas += Math.abs(r.saldo);
        }
    });

    $("saldoTotal").innerText = minutosParaSaldo(saldoTotal);
    $("horasPositivas").innerText = minutosParaSaldo(horasPositivas);
    $("horasNegativas").innerText = "-" + minutosParaHora(horasNegativas);
    $("diasTrabalhados").innerText = registros.length;

    atualizarMeta();
}

// Meta = dias registrados / dias úteis (seg-sex) do mês filtrado (ou do mês atual)
function atualizarMeta() {

    const referencia = el.filtroMes.value || hojeISO().slice(0, 7);
    const [ano, mes] = referencia.split("-").map(Number);
    const totalDias = new Date(ano, mes, 0).getDate();

    let diasUteis = 0;

    for (let dia = 1; dia <= totalDias; dia++) {
        const diaSemana = new Date(ano, mes - 1, dia).getDay();
        if (diaSemana !== 0 && diaSemana !== 6) diasUteis++;
    }

    const registrados = obterRegistros()
        .filter(r => r.data.startsWith(referencia))
        .length;

    const percentual = diasUteis
        ? Math.min(100, Math.round((registrados / diasUteis) * 100))
        : 0;

    $("metaMensal").innerText = percentual + "%";
}

/*
=========================
EXPORTAR EXCEL
=========================
*/

function exportarExcel() {

    const registros = obterRegistrosFiltrados();

    if (registros.length === 0) {
        mostrarMensagem("Não existem registros para exportar.");
        return;
    }

    if (typeof XLSX === "undefined") {
        mostrarMensagem("Biblioteca de Excel não carregada. Verifique a conexão.");
        return;
    }

    const dados = registros.map(r => ({
        Data: formatarData(r.data),
        Entrada: r.entrada,
        "Saída Almoço": r.saidaAlmoco,
        Retorno: r.retornoAlmoco,
        "Saída Final": r.saidaFinal,
        "Horas Trabalhadas": minutosParaHora(r.horasTrabalhadas),
        Saldo: minutosParaSaldo(r.saldo),
        Status: textoStatus(r.saldo)
    }));

    const workbook = XLSX.utils.book_new();

    XLSX.utils.book_append_sheet(
        workbook,
        XLSX.utils.json_to_sheet(dados),
        "Ponto"
    );

    XLSX.writeFile(workbook, "Controle_Ponto.xlsx");
}

/*
=========================
GRÁFICO
=========================
*/

function atualizarGrafico(registros) {

    if (typeof Chart === "undefined") return;

    const labels = [];
    const saldos = [];
    let acumulado = 0;

    registros.forEach(r => {
        labels.push(formatarData(r.data));
        acumulado += r.saldo;
        saldos.push(acumulado / 60);
    });

    if (graficoBancoHoras) {
        graficoBancoHoras.destroy();
    }

    const eixo = {
        ticks: { color: "#cbd5e1" },
        grid: { color: "rgba(255,255,255,.06)" }
    };

    graficoBancoHoras = new Chart($("graficoBancoHoras").getContext("2d"), {

        type: "line",

        data: {
            labels,
            datasets: [{
                label: "Banco de Horas (h)",
                data: saldos,
                borderColor: "#38bdf8",
                backgroundColor: "rgba(56,189,248,.2)",
                fill: true,
                tension: 0.4,
                borderWidth: 3,
                pointRadius: 5
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { labels: { color: "#fff" } }
            },
            scales: { x: eixo, y: eixo }
        }
    });
}

/*
=========================
EVENTOS
=========================
*/

el.form.addEventListener("submit", salvarRegistro);
el.btnCancelar.addEventListener("click", () => {
    limparFormulario();
    listarRegistros();
});
el.btnExportar.addEventListener("click", exportarExcel);
el.filtroMes.addEventListener("change", listarRegistros);

el.tabela.addEventListener("click", evento => {

    const botao = evento.target.closest("button[data-acao]");

    if (!botao) return;

    const id = Number(botao.dataset.id);

    if (botao.dataset.acao === "editar") {
        editarRegistro(id);
    } else {
        excluirRegistro(id);
    }
});

/*
=========================
INICIALIZAÇÃO
=========================
*/

limparFormulario();
listarRegistros();