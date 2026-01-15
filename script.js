// Referencias a elementos del DOM
const clpAmountInput = document.getElementById('clpAmount');
const currencySelect = document.getElementById('currencySelect');
const searchButton = document.getElementById('searchButton');
const resultContainer = document.getElementById('resultContainer');
const chartContainer = document.getElementById('chartContainer');
const historyChart = document.getElementById('historyChart');
const exchangeRateContainer = document.getElementById('exchangeRateContainer');

// Variable para almacenar la instancia del gráfico
let chartInstance = null;

// Mapeo de monedas para la API
const currencyMap = {
    'dolar': 'dolar',
    'euro': 'euro'
};

// Función para formatear números con separador de miles
function formatNumber(number) {
    return new Intl.NumberFormat('es-CL', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    }).format(number);
}

// Función para formatear número sin decimales (para input)
function formatNumberInput(number) {
    return new Intl.NumberFormat('es-CL', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0
    }).format(number);
}

// Función para remover formato y obtener número puro
function unformatNumber(formattedString) {
    return parseFloat(formattedString.replace(/\./g, '').replace(',', '.')) || 0;
}

// Función para formatear el input mientras se escribe
function formatInputValue(input) {
    const cursorPosition = input.selectionStart;
    const originalValue = input.value;
    const unformattedValue = unformatNumber(originalValue);
    
    if (isNaN(unformattedValue) || unformattedValue < 0) {
        input.value = '';
        return;
    }
    
    const formattedValue = formatNumberInput(unformattedValue);
    input.value = formattedValue;
    
    // Ajustar posición del cursor
    const diff = formattedValue.length - originalValue.length;
    const newPosition = cursorPosition + diff;
    input.setSelectionRange(newPosition, newPosition);
}

// Función para obtener el tipo de cambio actual
async function getCurrentExchangeRate(currency) {
    try {
        const response = await fetch(`https://mindicador.cl/api/${currency}`);
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data || !data.serie || data.serie.length === 0) {
            throw new Error('No se encontraron datos de tipo de cambio');
        }
        
        // El primer elemento de la serie es el más reciente
        const currentRate = data.serie[0].valor;
        return currentRate;
    } catch (error) {
        throw error;
    }
}

// Función para obtener el historial de los últimos 10 días
async function getHistoryExchangeRate(currency) {
    try {
        const response = await fetch(`https://mindicador.cl/api/${currency}`);
        
        if (!response.ok) {
            throw new Error(`Error HTTP: ${response.status}`);
        }
        
        const data = await response.json();
        
        if (!data || !data.serie || data.serie.length === 0) {
            throw new Error('No se encontraron datos históricos');
        }
        
        // Obtener los últimos 10 días (o los disponibles si son menos)
        const history = data.serie.slice(0, 10).reverse();
        
        return history.map(item => ({
            date: new Date(item.fecha),
            value: item.valor
        }));
    } catch (error) {
        throw error;
    }
}

// Función para calcular la conversión
function calculateConversion(clpAmount, exchangeRate) {
    return clpAmount / exchangeRate;
}

// Función para mostrar el tipo de cambio actual
function displayExchangeRate(exchangeRate, currency) {
    const currencyName = currency === 'dolar' ? 'Dólar' : 'Euro';
    const symbol = currency === 'dolar' ? 'USD' : 'EUR';
    
    exchangeRateContainer.innerHTML = `
        <div class="exchange-rate-label">Tipo de cambio actual:</div>
        <div class="exchange-rate-value">1 ${symbol} = $${formatNumber(exchangeRate)} CLP</div>
    `;
    exchangeRateContainer.classList.add('visible');
}

// Función para ocultar el tipo de cambio
function hideExchangeRate() {
    exchangeRateContainer.classList.remove('visible');
    exchangeRateContainer.innerHTML = '';
}

// Función para mostrar el resultado
function displayResult(clpAmount, convertedAmount, currency) {
    const currencyName = currency === 'dolar' ? 'Dólar' : 'Euro';
    const symbol = currency === 'dolar' ? '$' : '€';
    
    resultContainer.innerHTML = `
        <div class="result">
            Resultado: ${symbol}${formatNumber(convertedAmount)}
        </div>
    `;
}

// Función para mostrar errores
function displayError(errorMessage) {
    resultContainer.innerHTML = `
        <div class="error">
            Error: ${errorMessage}
        </div>
    `;
}

// Función para mostrar estado de carga
function displayLoading() {
    resultContainer.innerHTML = `
        <div class="loading">Cargando...</div>
    `;
}

// Función para crear o actualizar el gráfico
function createChart(historyData, currency) {
    const currencyName = currency === 'dolar' ? 'Dólar' : 'Euro';
    
    // Destruir gráfico anterior si existe
    if (chartInstance) {
        chartInstance.destroy();
    }
    
    // Preparar datos para el gráfico
    const labels = historyData.map(item => {
        const date = item.date;
        return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    });
    
    const values = historyData.map(item => item.value);
    
    // Crear nuevo gráfico
    const ctx = historyChart.getContext('2d');
    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: `Historial últimos 10 días - ${currencyName}`,
                data: values,
                borderColor: 'rgb(255, 0, 0)',
                backgroundColor: 'rgba(255, 0, 0, 0.1)',
                borderWidth: 2,
                fill: true,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                title: {
                    display: true,
                    text: 'Historial últimos 10 días',
                    color: '#333333',
                    font: {
                        size: 16,
                        weight: 'bold'
                    }
                },
                legend: {
                    display: false
                }
            },
            scales: {
                y: {
                    beginAtZero: false,
                    ticks: {
                        color: '#333333'
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    }
                },
                x: {
                    ticks: {
                        color: '#333333'
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.1)'
                    }
                }
            }
        }
    });
    
    // Mostrar el contenedor del gráfico
    chartContainer.classList.add('visible');
}

// Función para cargar y mostrar el tipo de cambio cuando se selecciona una moneda
async function loadExchangeRate() {
    const selectedCurrency = currencySelect.value;
    if (!selectedCurrency || !currencyMap[selectedCurrency]) {
        hideExchangeRate();
        return;
    }
    
    try {
        const exchangeRate = await getCurrentExchangeRate(currencyMap[selectedCurrency]);
        displayExchangeRate(exchangeRate, selectedCurrency);
    } catch (error) {
        console.error('Error al obtener tipo de cambio:', error);
        hideExchangeRate();
    }
}

// Función principal para procesar la conversión
async function processConversion() {
    // Validar que se haya ingresado un monto
    const clpAmountValue = unformatNumber(clpAmountInput.value);
    if (isNaN(clpAmountValue) || clpAmountValue <= 0) {
        displayError('Por favor, ingrese un monto válido en CLP');
        return;
    }
    
    // Validar que se haya seleccionado una moneda
    const selectedCurrency = currencySelect.value;
    if (!selectedCurrency || !currencyMap[selectedCurrency]) {
        displayError('Por favor, seleccione una moneda');
        return;
    }
    
    // Deshabilitar el botón durante la consulta
    searchButton.disabled = true;
    displayLoading();
    
    try {
        // Obtener tipo de cambio actual
        const exchangeRate = await getCurrentExchangeRate(currencyMap[selectedCurrency]);
        
        // Mostrar tipo de cambio si no está visible
        displayExchangeRate(exchangeRate, selectedCurrency);
        
        // Calcular conversión
        const convertedAmount = calculateConversion(clpAmountValue, exchangeRate);
        
        // Mostrar resultado
        displayResult(clpAmountValue, convertedAmount, selectedCurrency);
        
        // Obtener historial y crear gráfico
        try {
            const historyData = await getHistoryExchangeRate(currencyMap[selectedCurrency]);
            createChart(historyData, selectedCurrency);
        } catch (historyError) {
            console.error('Error al obtener historial:', historyError);
            // No mostramos error del historial, solo del tipo de cambio principal
        }
        
    } catch (error) {
        console.error('Error en la conversión:', error);
        displayError(error.message || 'Error al obtener el tipo de cambio. Por favor, intente nuevamente.');
        chartContainer.classList.remove('visible');
        hideExchangeRate();
    } finally {
        // Rehabilitar el botón
        searchButton.disabled = false;
    }
}

// Event listeners
searchButton.addEventListener('click', processConversion);

// Formatear input mientras se escribe
clpAmountInput.addEventListener('input', (e) => {
    formatInputValue(e.target);
});

// Permitir solo números y algunos caracteres de control
clpAmountInput.addEventListener('keydown', (e) => {
    // Permitir: backspace, delete, tab, escape, enter, punto, coma
    if ([8, 9, 27, 13, 46, 110, 190, 188].indexOf(e.keyCode) !== -1 ||
        // Permitir: Ctrl+A, Ctrl+C, Ctrl+V, Ctrl+X
        (e.keyCode === 65 && e.ctrlKey === true) ||
        (e.keyCode === 67 && e.ctrlKey === true) ||
        (e.keyCode === 86 && e.ctrlKey === true) ||
        (e.keyCode === 88 && e.ctrlKey === true) ||
        // Permitir: home, end, left, right
        (e.keyCode >= 35 && e.keyCode <= 39)) {
        return;
    }
    // Asegurar que es un número
    if ((e.shiftKey || (e.keyCode < 48 || e.keyCode > 57)) && (e.keyCode < 96 || e.keyCode > 105)) {
        e.preventDefault();
    }
});

// Permitir búsqueda con Enter
clpAmountInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        processConversion();
    }
});

// Cargar tipo de cambio cuando se selecciona una moneda
currencySelect.addEventListener('change', loadExchangeRate);

currencySelect.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        processConversion();
    }
});

