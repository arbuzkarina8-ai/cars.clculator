// Ждём загрузки DOM
document.addEventListener('DOMContentLoaded', () => {
    const calcBtn = document.getElementById('calculateBtn');
    const resultDiv = document.getElementById('result');
    const monthlyPaymentEl = document.getElementById('monthlyPayment');
    const futurePriceEl = document.getElementById('futurePrice');
    const futureSavingsEl = document.getElementById('futureSavings');

    let myChart = null; // Переменная для хранения экземпляра графика

    calcBtn.addEventListener('click', calculate);

    function calculate() {
        // 1. Получаем значения из полей ввода
        const carPrice = parseFloat(document.getElementById('carPrice').value) || 0;
        const initialSavings = parseFloat(document.getElementById('savings').value) || 0;
        const months = parseFloat(document.getElementById('months').value) || 0;
        const annualPriceGrowth = parseFloat(document.getElementById('priceGrowth').value) || 0;
        const annualDepositRate = parseFloat(document.getElementById('depositRate').value) || 0;

        // Валидация
        if (months <= 0) {
            alert('Срок накопления должен быть больше 0 месяцев.');
            return;
        }

        // 2. Приводим годовые проценты к месячным
        const monthlyPriceGrowth = Math.pow(1 + annualPriceGrowth / 100, 1 / 12) - 1;
        const monthlyDepositRate = Math.pow(1 + annualDepositRate / 100, 1 / 12) - 1;

        // 3. Считаем будущую цену машины (с учётом роста цен)
        const futureCarPrice = carPrice * Math.pow(1 + monthlyPriceGrowth, months);

        // 4. Считаем, сколько нужно откладывать в месяц
        let monthlyPayment;
        if (monthlyDepositRate === 0) {
            // Если доходность нулевая, формула проще
            monthlyPayment = (futureCarPrice - initialSavings) / months;
        } else {
            // Формула аннуитета с учётом сложного процента
            const compoundFactor = Math.pow(1 + monthlyDepositRate, months);
            monthlyPayment = (futureCarPrice - initialSavings * compoundFactor) * monthlyDepositRate / (compoundFactor - 1);
        }

        // Если уже накоплено больше, чем нужно
        if (monthlyPayment < 0) {
            monthlyPayment = 0;
        }

        // 5. Считаем, сколько накопится к сроку с учётом процентов на вклад
        let futureSavingsValue;
        if (monthlyDepositRate === 0) {
            futureSavingsValue = initialSavings + monthlyPayment * months;
        } else {
            const compoundFactor = Math.pow(1 + monthlyDepositRate, months);
            futureSavingsValue = initialSavings * compoundFactor + monthlyPayment * (compoundFactor - 1) / monthlyDepositRate;
        }

        // 6. Выводим результаты на экран
        monthlyPaymentEl.textContent = Math.round(monthlyPayment).toLocaleString('ru-RU');
        futurePriceEl.textContent = Math.round(futureCarPrice).toLocaleString('ru-RU');
        futureSavingsEl.textContent = Math.round(futureSavingsValue).toLocaleString('ru-RU');

        // 7. Строим или обновляем график
        updateChart(months, initialSavings, monthlyPayment, monthlyPriceGrowth, monthlyDepositRate, carPrice);
    }

    function updateChart(months, initialSavings, monthlyPayment, monthlyPriceGrowth, monthlyDepositRate, carPrice) {
        const labels = [];
        const priceData = [];
        const savingsData = [];

        let currentPrice = carPrice;
        let currentSavings = initialSavings;

        // Рассчитываем данные для каждой точки (каждый месяц)
        for (let i = 0; i <= months; i++) {
            labels.push(i);
            priceData.push(Math.round(currentPrice));
            savingsData.push(Math.round(currentSavings));

            // Обновляем значения для следующего месяца
            currentPrice = currentPrice * (1 + monthlyPriceGrowth);
            currentSavings = currentSavings * (1 + monthlyDepositRate) + monthlyPayment;
        }

        // Если график уже существует, удаляем его
        if (myChart) {
            myChart.destroy();
        }

        const ctx = document.getElementById('myChart').getContext('2d');
        myChart = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Цена машины',
                        data: priceData,
                        borderColor: '#ef4444',
                        backgroundColor: 'rgba(239, 68, 68, 0.1)',
                        fill: false,
                        tension: 0.1
                    },
                    {
                        label: 'Ваши накопления',
                        data: savingsData,
                        borderColor: '#4f46e5',
                        backgroundColor: 'rgba(79, 70, 229, 0.1)',
                        fill: false,
                        tension: 0.1
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                let label = context.dataset.label || '';
                                if (label) {
                                    label += ': ';
                                }
                                label += new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(context.parsed.y);
                                return label;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        title: {
                            display: true,
                            text: 'Месяцы'
                        }
                    },
                    y: {
                        title: {
                            display: true,
                            text: 'Сумма (₽)'
                        },
                        ticks: {
                            callback: function(value) {
                                return new Intl.NumberFormat('ru-RU', { notation: 'compact' }).format(value);
                            }
                        }
                    }
                }
            }
        });
    }
});
