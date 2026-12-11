const currencies = {
    BRL: { name: "Real brasileiro", icon: "./imgs/Real.png" },
    USD: { name: "Dólar americano", icon: "./imgs/dolar.png" },
    EUR: { name: "Euro", icon: "./imgs/Euro.png" },
    GBP: { name: "Libra esterlina", icon: "./imgs/libra.png" },
    BTC: { name: "Bitcoin", icon: "./imgs/bitcoin.png" }
};

const sourceSelect = document.querySelector("#currency-from");
const targetSelect = document.querySelector("#currency-to");
const amountInput = document.querySelector("#amount");
const convertButton = document.querySelector(".convert-button");
const sourceIcon = document.querySelector(".source-icon");
const targetIcon = document.querySelector(".target-icon");
const sourceName = document.querySelector(".source-name");
const targetName = document.querySelector(".target-name");
const sourceValue = document.querySelector(".currency-value-to-convert");
const targetValue = document.querySelector(".currency-value");
const statusMessage = document.querySelector(".status");
const ratesCache = new Map();
let activeRequest = 0;

function formatCurrency(value, currency) {
    if (currency === "BTC") {
        return `₿ ${value.toLocaleString("en-US", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 8
        })}`;
    }

    return value.toLocaleString("pt-BR", {
        style: "currency",
        currency
    });
}

function updateCurrencyDetails() {
    const source = currencies[sourceSelect.value];
    const target = currencies[targetSelect.value];

    sourceIcon.src = source.icon;
    sourceIcon.alt = source.name;
    sourceName.textContent = source.name;
    targetIcon.src = target.icon;
    targetIcon.alt = target.name;
    targetName.textContent = target.name;

    if (!amountInput.value) {
        sourceValue.textContent = formatCurrency(0, sourceSelect.value);
        targetValue.textContent = formatCurrency(0, targetSelect.value);
    }
}

async function getRates(baseCurrency) {
    if (!ratesCache.has(baseCurrency)) {
        const request = fetch(`https://api.coinbase.com/v2/exchange-rates?currency=${baseCurrency}`)
            .then(response => {
                if (!response.ok) {
                    throw new Error("Não foi possível carregar as cotações.");
                }
                return response.json();
            })
            .then(result => {
                if (!result.data || !result.data.rates) {
                    throw new Error("A resposta de cotações está inválida.");
                }
                return result.data.rates;
            })
            .catch(error => {
                ratesCache.delete(baseCurrency);
                throw error;
            });

        ratesCache.set(baseCurrency, request);
    }

    return ratesCache.get(baseCurrency);
}

async function convertCurrency() {
    const requestId = ++activeRequest;
    const rawAmount = amountInput.value.trim();

    statusMessage.textContent = "";
    if (!rawAmount) {
        statusMessage.textContent = "Digite um valor para converter.";
        amountInput.focus();
        return;
    }

    const amount = Number(rawAmount);
    if (!Number.isFinite(amount) || amount < 0) {
        statusMessage.textContent = "Digite um valor válido.";
        amountInput.focus();
        return;
    }

    const sourceCurrency = sourceSelect.value;
    const targetCurrency = targetSelect.value;
    sourceValue.textContent = formatCurrency(amount, sourceCurrency);
    statusMessage.textContent = "Buscando cotação...";

    try {
        const rates = await getRates(sourceCurrency);
        if (requestId !== activeRequest) return;

        const rate = Number(rates[targetCurrency]);
        if (!Number.isFinite(rate) || rate <= 0) {
            throw new Error(`Cotação indisponível para ${targetCurrency}.`);
        }

        targetValue.textContent = formatCurrency(amount * rate, targetCurrency);
        statusMessage.textContent = "";
    } catch (error) {
        if (requestId !== activeRequest) return;
        statusMessage.textContent = "Não foi possível obter a cotação. Confira sua conexão e tente novamente.";
        console.error(error);
    }
}

sourceSelect.addEventListener("change", () => {
    updateCurrencyDetails();
    if (amountInput.value) convertCurrency();
});

targetSelect.addEventListener("change", () => {
    updateCurrencyDetails();
    if (amountInput.value) convertCurrency();
});

amountInput.addEventListener("input", convertCurrency);
convertButton.addEventListener("click", convertCurrency);

updateCurrencyDetails();
