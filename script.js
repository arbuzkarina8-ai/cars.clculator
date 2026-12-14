document.addEventListener('DOMContentLoaded', () => {
    const calcBtn = document.getElementById('calculateBtn');
    const monthsResultEl = document.getElementById('monthsResult');
    const monthlyPaymentEl = document.getElementById('monthlyPayment');
    const futurePriceEl = document.getElementById('futurePrice');
    const futureSavingsEl = document.getElementById('futureSavings');

    let myChart = null;

    calcBtn.addEventListener('click', calculate);

    function calculate() {
        const carPrice = parseFloat(document.getElementById('carPrice').value) || 0;
        const initialSavings = parseFloat(document.getElementById('savings').value) || 0;
        const salary = parseFloat(document.getElementById('salary').value) || 0;
        const savePercent = parseFloat(document.getElementById('savePercent').value) || 0;
        const annualPriceGrowth = parseFloat(document.getElementById('priceGrowth').value) || 0;
        const annualDepositRate = parseFloat(document.getElementById('depositRate').value) || 0;

        if (salary <= 0 || savePercent <= 0 || savePercent > 100) {
            alert('Проверьте зарплату и процент откладывания (от 1 до 100%).');
            return;
        }

        // Сколько откладываем в месяц
        const monthlyPayment = salary * (savePercent / 100);

        // Переводим проценты в месячные
        const monthlyPriceGrowth = Math.pow(1 + annualPriceGrowth / 100, 1 / 12) - 1;
        const monthlyDepositRate = Math.pow(1 + annualDepositRate / 100, 1 / 12) - 1;

        let currentPrice = carPrice;
        let currentSavings = initialSavings;
        let months = 0;
        const maxMonths = 600; // ограничение 50 лет
        let reached = false;

        // Проверяем, не хватает ли уже сейчас
        if (currentSavings >= currentPrice) {
            reached = true;
        } else {
            while (months < maxMonths) {
                months++;
                currentPrice = currentPrice * (1 + monthlyPriceGrowth);
                currentSavings = currentSavings * (1 + monthlyDepositRate) + monthlyPayment;

                if (currentSavings >= currentPrice) {
                    reached = true;
                    break;
                }
            }
        }

        // Вывод результатов
        monthlyPaymentEl.textContent = Math.round(monthlyPayment).toLocaleString('ru-RU');
        
        if (!reached) {
            monthsResultEl.textContent = 'более 50 лет (увеличьте % или доходность)';
            futurePriceEl.textContent = Math.round(currentPrice).toLocaleString('ru-RU');
            futureSavingsEl.textContent = Math.round(currentSavings).toLocaleString('ru-RU');
            // Рисуем график хотя бы за 10 лет, чтобы было видно отставание
            updateChart(120, initialSavings, monthlyPayment, monthlyPriceGrowth, monthlyDepositRate, carPrice);
            return;
        }

        if (months === 0) {
            monthsResultEl.textContent = 'Машина уже накоплена! 🎉';
        } else {
            const years = Math.floor(months / 12);
            const remMonths = months % 12;
            let timeText = '';
            if (years > 0) timeText += `${years} г. `;
            if (remMonths > 0) timeText += `${remMonths} мес.`;
            if (years === 0 && remMonths === 0) timeText = 'менее 1 месяца';
            monthsResultEl.textContent = `${timeText} (${months} мес.)`;
        }

        futurePriceEl.textContent = Math.round(currentPrice).toLocaleString('ru-RU');
        futureSavingsEl.textContent = Math.round(currentSavings).toLocaleString('ru-RU');

        // Для графика берём чуть больше месяцев, чтобы была видна точка пересечения
        const chartMonths = Math.min(Math.max(months + 6, 12), maxMonths);
        updateChart(chartMonths, initialSavings, monthlyPayment, monthlyPriceGrowth, monthlyDepositRate, carPrice, months);
    }

    function updateChart(chartMonths, initialSavings, monthlyPayment, monthlyPriceGrowth, monthlyDepositRate, carPrice, targetMonth = null) {
        const labels = [];
        const priceData = [];
        const savingsData = [];

        let currentPrice = carPrice;
        let currentSavings = initialSavings;

        for (let i = 0; i <= chartMonths; i++) {
            labels.push(i);
            priceData.push(Math.round(currentPrice));
            savingsData.push(Math.round(currentSavings));

            currentPrice = currentPrice * (1 + monthlyPriceGrowth);
            currentSavings = currentSavings * (1 + monthlyDepositRate) + monthlyPayment;
        }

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
                                if (label) label += ': ';
                                label += new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(context.parsed.y);
                                return label;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        title: { display: true, text: 'Месяцы' }
                    },
                    y: {
                        title: { display: true, text: 'Сумма (₽)' },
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

    // Автоматический расчёт при открытии страницы
    calculate();
});
