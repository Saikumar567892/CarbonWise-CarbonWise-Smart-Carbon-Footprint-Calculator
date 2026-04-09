/* app.js */
document.addEventListener('DOMContentLoaded', () => {

    // --- HELPER FUNCTION ---
    const byId = (id) => document.getElementById(id);

    // --- GLOBAL VARIABLES ---
    const body = document.body;
    let footprintChart = null; // Chart instance for results page

    // --- DARK MODE ---
    const darkModeToggle = byId('dark-mode-toggle');
    if (localStorage.getItem('theme') === 'dark') {
        body.classList.add('dark-mode');
        if (darkModeToggle) darkModeToggle.textContent = '☀️';
    }
    if (darkModeToggle) {
        darkModeToggle.addEventListener('click', () => {
            body.classList.toggle('dark-mode');
            const isDarkMode = body.classList.contains('dark-mode');
            localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
            darkModeToggle.textContent = isDarkMode ? '☀️' : '🌙';
        });
    }

    // --- ECO QUOTES (Homepage - index.html) ---
    const ecoQuoteElement = byId('eco-quote');
    if (ecoQuoteElement) {
        const quotes = [
            "The Earth is what we all have in common.",
            "We don't inherit the earth from our ancestors, we borrow it from our children.",
            "The best time to plant a tree was 20 years ago. The second best time is now.",
            "Small acts, when multiplied by millions of people, can transform the world."
        ];
        ecoQuoteElement.textContent = `"${quotes[Math.floor(Math.random() * quotes.length)]}"`;
    }

    // --- EMISSION FACTORS (kg CO2e per unit) ---
    // (Expand these as needed for more accuracy)
    const EF = {
        // General
        electricity_grid: 0.45, // kgCO2e/kWh
        // Personal
        car_petrol_km: 0.17,    // kgCO2e/km (average petrol car)
        car_diesel_km: 0.19,    // kgCO2e/km (average diesel car)
        car_electric_km: 0.05, // kgCO2e/km (depends heavily on grid mix)
        bus_km: 0.10,           // kgCO2e/km (average passenger)
        bike_km: 0.02,          // kgCO2e/km (motorbike/scooter)
        lpg_cylinder_kg: 14.2,  // kg/cylinder
        lpg_kg: 3.0,            // kgCO2e/kg LPG
        meat_meal_weekly_annual: 50,   // kgCO2e/year per weekly red meat meal (HIGHLY variable estimate)
        dairy_serving_daily_annual: 100,// kgCO2e/year per daily serving (HIGHLY variable estimate)
        waste_kg: 0.6,          // kgCO2e/kg household waste (landfill estimate)
        // Transport
        train_km: 0.04,         // kgCO2e/km (average passenger)
        flight_short_km: 0.25,  // kgCO2e/km (<3h)
        flight_long_km: 0.15,   // kgCO2e/km (>3h)
        ferry_km: 0.12,         // kgCO2e/km (passenger ferry estimate)
        // Industrial
        natural_gas_m3: 2.0,    // kgCO2e/m³
        diesel_litre: 2.68,     // kgCO2e/litre
        coal_tonne: 2800,       // kgCO2e/tonne (approx)
        vehicle_fuel_litre: 2.5 // kgCO2e/litre (average petrol/diesel)
        // refrigerant_leak_annual_kg: 500 // Example for simplified refrigerant estimate
    };

    // --- CALCULATOR PAGE SPECIFIC LOGIC ---

    // PERSONAL Calculation
    const personalForm = byId('personal-form');
    if (personalForm) {
        personalForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const kwh = parseFloat(byId('p-kwh').value) || 0; // Monthly
            const lpgCyl = parseFloat(byId('p-lpg').value) || 0; // Monthly
            const carKmW = parseFloat(byId('p-car').value) || 0; // Weekly
            const busKmW = parseFloat(byId('p-bus').value) || 0; // Weekly
            const bikeKmW = parseFloat(byId('p-bike').value) || 0; // Weekly
            const meatMealsW = parseFloat(byId('p-meat').value) || 0; // Weekly
            const dairyServingsD = parseFloat(byId('p-dairy').value) || 0; // Daily
            const wasteKgW = parseFloat(byId('p-waste').value) || 0; // Weekly

            const lpgKgM = lpgCyl * EF.lpg_cylinder_kg;

            // Calculate ANNUAL emissions
            const breakdown = {
                'Electricity': kwh * EF.electricity_grid * 12,
                'Car Travel': carKmW * EF.car_petrol_km * 52, // Assume petrol for simplicity here
                'Bus Travel': busKmW * EF.bus_km * 52,
                'Bike Travel': bikeKmW * EF.bike_km * 52,
                'Cooking (LPG)': lpgKgM * EF.lpg_kg * 12,
                'Diet (Meat)': meatMealsW * EF.meat_meal_weekly_annual, // Already annualized estimate
                'Diet (Dairy)': dairyServingsD * EF.dairy_serving_daily_annual, // Already annualized estimate
                'Waste': wasteKgW * EF.waste_kg * 52
            };
            storeAndRedirect(breakdown);
        });
    }

    // TRANSPORT Calculation
    const transportForm = byId('transport-form');
    if (transportForm) {
        transportForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const carDist = parseFloat(byId('t-car-dist').value) || 0;
            const carFuel = byId('t-car-fuel').value;
            const busKm = parseFloat(byId('t-bus').value) || 0;
            const trainKm = parseFloat(byId('t-train').value) || 0;
            const flightShort = parseFloat(byId('t-flight-short').value) || 0;
            const flightLong = parseFloat(byId('t-flight-long').value) || 0;
            const ferryKm = parseFloat(byId('t-ferry').value) || 0;

            let carFactor = EF.car_petrol_km;
            if (carFuel === 'diesel') carFactor = EF.car_diesel_km;
            if (carFuel === 'electric') carFactor = EF.car_electric_km;

            // These are typically PER TRIP, so calculate directly (not annual)
            // If intended as annual, multiply accordingly outside this scope
            const breakdown = {
                'Car': carDist * carFactor,
                'Bus': busKm * EF.bus_km,
                'Train': trainKm * EF.train_km,
                'Short Flight': flightShort * EF.flight_short_km,
                'Long Flight': flightLong * EF.flight_long_km,
                'Ferry': ferryKm * EF.ferry_km
            };
            // Note: Transport results are per trip/period entered, not necessarily annual
            storeAndRedirect(breakdown, true); // Pass flag indicating not annual yet
        });
    }

    // INDUSTRIAL Calculation
    const industrialForm = byId('industrial-form');
    if (industrialForm) {
        industrialForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const kwh = parseFloat(byId('i-kwh').value) || 0; // Monthly
            const gas = parseFloat(byId('i-gas').value) || 0; // Monthly
            const diesel = parseFloat(byId('i-diesel').value) || 0; // Monthly
            const coal = parseFloat(byId('i-coal').value) || 0; // Monthly
            const vehicleFuel = parseFloat(byId('i-vehicle-fuel').value) || 0; // Monthly
            // const refrigerant = parseFloat(byId('i-refrigerant').value) || 0; // Annual estimate

            // Calculate ANNUAL emissions
            const breakdown = {
                'Electricity (Scope 2)': kwh * EF.electricity_grid * 12,
                'Natural Gas (Scope 1)': gas * EF.natural_gas_m3 * 12,
                'Diesel (Scope 1)': diesel * EF.diesel_litre * 12,
                'Coal (Scope 1)': coal * EF.coal_tonne * 12,
                'Vehicles (Scope 1)': vehicleFuel * EF.vehicle_fuel_litre * 12,
                // 'Refrigerants (Scope 1)': refrigerant
            };
            storeAndRedirect(breakdown);
        });
    }

    // --- Function to store results and redirect ---
    // Added 'isPerTrip' flag for transport
    function storeAndRedirect(breakdown, isPerTrip = false) {
        const total = Object.values(breakdown).reduce((sum, val) => sum + val, 0);
        const resultsData = {
            total: total,
            breakdown: breakdown,
            isPerTrip: isPerTrip, // Store the flag
            timestamp: new Date().toISOString()
        };
        // Use sessionStorage to store data only for the current browser session
        sessionStorage.setItem('carbonResults', JSON.stringify(resultsData));
        window.location.href = 'results.html'; // Redirect to results page
    }


    // --- RESULTS PAGE SPECIFIC LOGIC ---
    const resultsPage = byId('results-page');
    if (resultsPage) {
        // Try to get results from sessionStorage
        const resultsDataString = sessionStorage.getItem('carbonResults');
        const errorDisplay = byId('error-display');
        const resultsDisplay = byId('results-display');


        if (resultsDataString) {
            try {
                const results = JSON.parse(resultsDataString);
                displayResultsOnPage(results);
                // Optional: Clear storage after displaying so refresh doesn't show old data
                 // sessionStorage.removeItem('carbonResults');
            } catch (e) {
                console.error("Error parsing results data:", e);
                showResultsError();
            }
        } else {
            // No results found in storage
            showResultsError();
        }

        function showResultsError() {
             if(resultsDisplay) resultsDisplay.style.display = 'none';
             if(errorDisplay) errorDisplay.style.display = 'block';
        }

        function displayResultsOnPage(results) {
            const { total, breakdown, isPerTrip } = results; // Get the flag

            // Update total display based on whether it's annual or per trip
            const timeUnit = isPerTrip ? 'per trip/period' : '/ year';
            byId('results-total').textContent = `${total.toFixed(0)} kg CO₂e ${timeUnit}`;

            // Only show progress bar for annual results
            const progressContainer = document.querySelector('.progress-container');
            if (isPerTrip && progressContainer) {
                 progressContainer.style.display = 'none'; // Hide progress bar for trip data
            } else if (progressContainer) {
                 progressContainer.style.display = 'block'; // Show it otherwise
                 updateProgressBar(total);
            }

            renderChart(breakdown);
            generateSuggestions(breakdown, total); // Pass total for context
        }

        function updateProgressBar(total) {
            const target = 2000; // Annual target
            const percentage = Math.min((total / target) * 100, 100);
            byId('results-progress-bar').style.width = `${percentage}%`;
            byId('results-progress-text').textContent = `You are at ${Math.round(percentage)}% of the 2-ton annual global target.`;
        }

        function renderChart(breakdown) {
            const ctx = byId('results-chart').getContext('2d');
            if (footprintChart) {
                footprintChart.destroy(); // Clear old chart if exists
            }
            footprintChart = new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: Object.keys(breakdown),
                    datasets: [{
                        data: Object.values(breakdown),
                        backgroundColor: ['#2ecc71', '#3498db', '#f1c40f', '#e74c3c', '#9b59b6', '#f39c12', '#1abc9c'], // Added more colors
                        borderColor: body.classList.contains('dark-mode') ? '#2c2c2c' : '#ffffff',
                        borderWidth: 4
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false, // Allows chart to resize better
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                color: body.classList.contains('dark-mode') ? '#ecf0f1' : '#34495e'
                            }
                        }
                    }
                }
            });
        }

        function generateSuggestions(breakdown, total) {
            const suggestionsList = byId('results-suggestions');
            suggestionsList.innerHTML = ''; // Clear default text
            const suggestions = [];
            // Find the source with the highest emission value
            const highestSource = Object.keys(breakdown).reduce((a, b) => breakdown[a] > breakdown[b] ? a : b, '');

            // Ensure total is not zero before proceeding with suggestions based on highest source
            if (total === 0 && Object.keys(breakdown).length > 0){
                 suggestions.push("Your calculated footprint is zero. Please ensure you entered some values in the calculator fields.");
            } else if (highestSource) { // Only generate suggestions if there's a highest source (i.e., total > 0)
                 if (highestSource.includes('Electricity')) {
                    suggestions.push("Electricity is a major factor. Switch to LED bulbs, unplug devices not in use, and consider energy-efficient appliances.");
                 }
                 if (highestSource.includes('Car') || highestSource.includes('Vehicle')) {
                    suggestions.push("Transportation is your top area. Try combining errands, using public transport, carpooling, or cycling/walking more often.");
                 }
                  if (highestSource.includes('Flight')) {
                    suggestions.push("Air travel has a high impact. For shorter trips, prioritize train or bus. Opt for direct flights when flying is necessary.");
                 }
                 if (highestSource.includes('Diesel') || highestSource.includes('Gas') || highestSource.includes('Coal')) {
                    suggestions.push("For facilities: conduct an energy audit to identify leaks and inefficiencies. Explore switching to cleaner fuels or investing in renewable energy.");
                 }
                  if (highestSource.includes('Diet')) {
                    suggestions.push("Diet significantly impacts your footprint. Reducing red meat consumption (beef, lamb) can make a big difference. Explore more plant-based meals.");
                 }
                  if (highestSource.includes('Waste')) {
                    suggestions.push("Waste generation adds up. Focus on reducing consumption (buy less!), reusing items, recycling correctly, and composting food scraps if possible.");
                 }
                 if (highestSource.includes('LPG')) {
                     suggestions.push("Consider using an induction cooktop or solar cooker as alternatives to LPG where feasible.")
                 }
                 // Generic suggestions added regardless of highest source, if total > 0
                 suggestions.push("Consider switching to a green energy provider if available in your area.");
                 suggestions.push("Support businesses committed to sustainability and reducing their own footprints.");
            } else { // Handle case where breakdown might be empty or all values are zero explicitly
                 suggestions.push("Enter data in one of the calculators to get personalized suggestions!");
            }

            // Populate the suggestions list in the HTML
            suggestions.forEach(text => {
                const li = document.createElement('li');
                li.textContent = text;
                suggestionsList.appendChild(li);
            });
        }
    } // End of resultsPage logic

}); // End DOMContentLoaded

