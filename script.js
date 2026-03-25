// DOM Elements
const cityInput = document.getElementById('cityInput'); 
const searchBtn = document.getElementById('searchBtn'); 
const unitToggle = document.getElementById('unitToggle'); 
const btnC = document.querySelector('.unit-c'); 
const btnF = document.querySelector('.unit-f'); 

// Current weather elements
const cityNameDisplay = document.getElementById('cityName');
const currentDateDisplay = document.getElementById('currentDate');
const currentIconDisplay = document.getElementById('currentIcon');
const currentTempDisplay = document.getElementById('currentTemp');

// Stats elements
const feelsLikeValue = document.getElementById('feelsLikeValue');
const humidityValue = document.getElementById('humidityValue');
const windValue = document.getElementById('windValue');
const precipValue = document.getElementById('precipValue');

// Lists
const hourlyList = document.getElementById('hourlyList');
const dailyList = document.getElementById('dailyList');

// App State
let isMetric = true;
let currentWeatherData = null; // 


function getWeatherIconPath(code) {
    // 0: Clear sky
    if (code === 0) return 'assets/images/icon-sunny.webp';
    // 1, 2, 3: Mainly clear, partly cloudy, and overcast
    if (code === 1 || code === 2) return 'assets/images/icon-partly-cloudy.webp';
    if (code === 3) return 'assets/images/icon-overcast.webp';
    // 45, 48: Fog and depositing rime fog
    if (code === 45 || code === 48) return 'assets/images/icon-fog.webp';
    // 51, 53, 55: Drizzle
    if (code >= 51 && code <= 55) return 'assets/images/icon-drizzle.webp';
    // 61, 63, 65, 80, 81, 82: Rain and Rain showers
    if ((code >= 61 && code <= 65) || (code >= 80 && code <= 82)) return 'assets/images/icon-rain.webp';
    // 71, 73, 75, 77, 85, 86: Snow fall, Snow grains, Snow showers
    if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return 'assets/images/icon-snow.webp';
    // 95, 96, 99: Thunderstorm
    if (code >= 95) return 'assets/images/icon-storm.webp';

    return 'assets/images/icon-sunny.webp';
}

// Convert Celsius to Fahrenheit
function celsiusToFahrenheit(celsius) {
    return (celsius * 9 / 5) + 32;
}

// Convert km/h to mph
function kmhToMph(kmh) {
    return kmh * 0.621371;
}

// Format the date like "Thursday, Aug 5, 2025"
function formatDate(date) {
    const options = { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' };
    return date.toLocaleDateString('en-US', options);
}

// Handle the unit toggle click
unitToggle.addEventListener('click', () => {
    isMetric = !isMetric;

    // Update active class on the switch
    if (isMetric) {
        btnC.classList.add('active');
        btnF.classList.remove('active');
        document.querySelector('.toggle-slider').style.transform = 'translateX(0)';
    } else {
        btnF.classList.add('active');
        btnC.classList.remove('active');
        document.querySelector('.toggle-slider').style.transform = 'translateX(100%)';
    }

    
    if (currentWeatherData) {
        renderWeather(currentWeatherData);
    }
});

// handling error message style //

function showToast(message, type = 'error') {
    const container = document.getElementById('notification-container');
    const toast = document.createElement('div');

    toast.className = `toast ${type}`;
    toast.innerText = message;

    container.appendChild(toast);
    setTimeout(() => {
        toast.classList.add('fade-out');
        setTimeout(() => toast.remove(), 400);
    }, 4000);
}




// The main function to get coordinates from a city name
async function fetchCoordinates(city) {
    try {
        const response = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`);
        const data = await response.json();

        if (data.results && data.results.length > 0) {
            return data.results[0];
        }
        else {
            throw new Error("City not found");

        }
    } catch (error) {
        console.error("Geocoding Error:", error);
        if (error.message === "City not found") {
            showToast("City not found. Please check your spelling.", "error");
        } else {
            showToast("Network error. Please check your internet connection.", "error");
        }

        return null;
    }
}

// The main function to get weather using latitude and longitude
async function fetchWeather(lat, lon, timezone) {
    try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=${encodeURIComponent(timezone || 'auto')}`;

        const response = await fetch(url);
        if (!response.ok) throw new Error("Network response was not ok");
        const data = await response.json();
        return data;
    } catch (error) {
        console.error("Weather fetch error:", error);
        if (error.message == "Network response was not ok.") {
            showToast("Network response was not ok.");
        } else {
            showToast("Could not load weather data. Check your internet connection");
        }
    }
}

// Update the UI with fetched data
function renderWeather(data) {
    if (!data.current) return;

    const tempC = Math.round(data.current.temperature_2m);
    const feelsC = Math.round(data.current.apparent_temperature);
    const windKmh = Math.round(data.current.wind_speed_10m);

    const displayTemp = isMetric ? tempC : Math.round(celsiusToFahrenheit(tempC));
    const displayFeels = isMetric ? feelsC : Math.round(celsiusToFahrenheit(feelsC));
    const displayWind = isMetric ? windKmh : Math.round(kmhToMph(windKmh));
    const windUnit = isMetric ? 'km/h' : 'mph';


    currentTempDisplay.textContent = `${displayTemp}°`;
    feelsLikeValue.textContent = `${displayFeels}°`;
    humidityValue.textContent = `${data.current.relative_humidity_2m}%`;
    windValue.textContent = `${displayWind} ${windUnit}`;
    precipValue.textContent = `${data.current.precipitation} mm`; // Using metric purely for MVP precipitation as mostly requested standard

    currentIconDisplay.src = getWeatherIconPath(data.current.weather_code);


    renderHourly(data.hourly);
    renderDaily(data.daily);
}

// Function to draw the 24 hour forecast in the sidebar
function renderHourly(hourlyData) {
    if (!hourlyData) return; 

    hourlyList.innerHTML = ''; 

    const firstTime = new Date(hourlyData.time[0]);
    const hour = firstTime.getHours();

    if (hour >= 6 && hour < 18) {
        document.body.classList.add("theme-day");
        document.body.classList.remove("theme-night");
    } else {
        document.body.classList.add("theme-night");
        document.body.classList.remove("theme-day");
    }


    for (let i = 0; i < 24; i++) {
        const timeStr = hourlyData.time[i];
        const dateObj = new Date(timeStr);

        const timeFormatted = dateObj.toLocaleTimeString('en-US', { hour: 'numeric', hour12: true });

        const tempC = Math.round(hourlyData.temperature_2m[i]);
        const displayTemp = isMetric ? tempC : Math.round(celsiusToFahrenheit(tempC));

        const li = document.createElement('li');
        li.className = 'hourly-item';
        li.innerHTML = `
            <span>${timeFormatted}</span>
            <img src="${getWeatherIconPath(hourlyData.weather_code[i])}" alt="hourly icon">
            <span>${displayTemp}°</span>
        `;

        hourlyList.appendChild(li);
    }
}

// Function to draw the 7-day forecast at the bottom
function renderDaily(dailyData) {
    if (!dailyData) return;

    dailyList.innerHTML = ''; 

    for (let i = 0; i < 7; i++) {
        const timeStr = dailyData.time[i]; 
        const dateObj = new Date(timeStr);
        dateObj.setHours(12);

        const dayFormatted = dateObj.toLocaleDateString('en-US', { weekday: 'short' });

        
        const minC = Math.round(dailyData.temperature_2m_min[i]);
        const maxC = Math.round(dailyData.temperature_2m_max[i]);

        const displayMin = isMetric ? minC : Math.round(celsiusToFahrenheit(minC));
        const displayMax = isMetric ? maxC : Math.round(celsiusToFahrenheit(maxC));

        
        const li = document.createElement('li');
        li.className = 'daily-item';
        li.innerHTML = `
            <span class="day">${dayFormatted}</span>
            <img src="${getWeatherIconPath(dailyData.weather_code[i])}" alt="daily icon">
            <div class="daily-temp-range">
                <span class="low-temp">${displayMin}°</span>
                <span class="high-temp">${displayMax}°</span>
            </div>
        `;

        dailyList.appendChild(li);
    }
}


function init() {
    currentDateDisplay.textContent = formatDate(new Date());
}

init();

// Set up the search button click listener
searchBtn.addEventListener('click', async () => {
    const city = cityInput.value.trim(); 
    cityInput.value = "";
    if (!city) return; 

    cityNameDisplay.textContent = "Loading...";

    // 1. Get location
    const location = await fetchCoordinates(city);
    if (!location) {
        cityNameDisplay.textContent = "City, Country"; 
        return;
    }


    cityNameDisplay.textContent = `${location.name}, ${location.country}`;

    // 2. Get weather based on location
    const weatherData = await fetchWeather(location.latitude, location.longitude, location.timezone);
    if (weatherData) {
        currentWeatherData = weatherData;
        renderWeather(weatherData);
    }
});


cityInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        searchBtn.click();
    }
});

// Hourly forecast toggle logic
const hourlyDaySelector = document.getElementById('hourlyDaySelector');
if (window.innerWidth < 768) {
    hourlyList.classList.add('collapsed');
}

hourlyDaySelector.addEventListener('click', () => {
    hourlyDaySelector.classList.toggle('active');
    hourlyList.classList.toggle('collapsed');
});
