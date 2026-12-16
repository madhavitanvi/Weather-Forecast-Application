// ========================================
// WEATHERPRO - WEATHER FORECAST APPLICATION
// ========================================

// HTML Elements

const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const locationBtn = document.getElementById("locationBtn");
const unitToggle = document.getElementById("unitToggle");
const themeToggle = document.getElementById("themeToggle");

const errorMessage = document.getElementById("errorMessage");
const cityName = document.getElementById("cityName");
const weatherDescription = document.getElementById("weatherDescription");
const temperature = document.getElementById("temperature");
const feelsLike = document.getElementById("feelsLike");
const weatherIcon = document.getElementById("weatherIcon");

const humidity = document.getElementById("humidity");
const windSpeed = document.getElementById("windSpeed");
const pressure = document.getElementById("pressure");
const uvIndex = document.getElementById("uvIndex");

const hourlyForecast = document.getElementById("hourlyForecast");
const weeklyForecast = document.getElementById("weeklyForecast");
const recentSearches = document.getElementById("recentSearches");
const currentDate = document.getElementById("currentDate");

// Application Variables

let currentUnit = "celsius";
let currentLocation = null;
let recentCities = JSON.parse(
    localStorage.getItem("recentCities") || "[]"
);

// ========================================
// 1. CURRENT DATE
// ========================================

function displayDate() {
    const today = new Date();

    currentDate.textContent = today.toLocaleDateString("en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}

displayDate();

// ========================================
// 2. WEATHER CONDITION INFORMATION
// ========================================

function getWeatherInfo(code) {

    const conditions = {
        0: ["Clear Sky", "☀️"],
        1: ["Mainly Clear", "🌤️"],
        2: ["Partly Cloudy", "⛅"],
        3: ["Overcast", "☁️"],
        45: ["Foggy", "🌫️"],
        48: ["Foggy", "🌫️"],
        51: ["Light Drizzle", "🌦️"],
        53: ["Drizzle", "🌦️"],
        55: ["Heavy Drizzle", "🌧️"],
        61: ["Light Rain", "🌧️"],
        63: ["Moderate Rain", "🌧️"],
        65: ["Heavy Rain", "🌧️"],
        71: ["Light Snow", "🌨️"],
        73: ["Snow", "❄️"],
        75: ["Heavy Snow", "❄️"],
        80: ["Rain Showers", "🌦️"],
        81: ["Moderate Showers", "🌧️"],
        82: ["Heavy Showers", "⛈️"],
        95: ["Thunderstorm", "⛈️"],
        96: ["Thunderstorm with Hail", "⛈️"],
        99: ["Heavy Thunderstorm", "⛈️"]
    };

    return conditions[code] || ["Unknown Weather", "🌡️"];
}

// ========================================
// 3. GET CITY COORDINATES
// ========================================

async function getCityCoordinates(city) {

    const url =
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to search for this city.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
        throw new Error("City not found. Please enter another city.");
    }

    return data.results[0];
}

// ========================================
// 4. FETCH WEATHER DATA
// ========================================

async function getWeather(latitude, longitude) {

    const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,pressure_msl,wind_speed_10m` +
        `&hourly=temperature_2m,precipitation_probability,weather_code` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset,uv_index_max` +
        `&temperature_unit=${currentUnit}&timezone=auto&forecast_days=7`;

    const response = await fetch(url);

    if (!response.ok) {
        throw new Error("Unable to fetch weather information.");
    }

    return await response.json();
}

// ========================================
// 5. DISPLAY CURRENT WEATHER
// ========================================

function displayCurrentWeather(location, data) {

    const current = data.current;
    const daily = data.daily;

    const unit = currentUnit === "celsius" ? "°C" : "°F";

    const [description, icon] =
        getWeatherInfo(current.weather_code);

    cityName.textContent =
        `${location.name}${location.country ? ", " + location.country : ""}`;

    weatherDescription.textContent = description;

    temperature.textContent =
        `${Math.round(current.temperature_2m)}${unit}`;

    feelsLike.textContent =
        `${Math.round(current.apparent_temperature)}${unit}`;

    weatherIcon.textContent = icon;

    humidity.textContent =
        `${current.relative_humidity_2m}%`;

    windSpeed.textContent =
        `${current.wind_speed_10m} km/h`;

    pressure.textContent =
        `${Math.round(current.pressure_msl)} hPa`;

    uvIndex.textContent =
        daily.uv_index_max?.[0] ?? "--";
}

// ========================================
// 6. HOURLY FORECAST
// ========================================

function displayHourlyForecast(data) {

    hourlyForecast.innerHTML = "";

    const hourly = data.hourly;
    const unit = currentUnit === "celsius" ? "°C" : "°F";

    const currentTime = new Date(data.current.time).getTime();

    let startIndex = hourly.time.findIndex(time =>
        new Date(time).getTime() >= currentTime
    );

    if (startIndex === -1) startIndex = 0;

    for (let i = startIndex; i < startIndex + 8; i++) {

        if (i >= hourly.time.length) break;

        const time = new Date(hourly.time[i]);

        const timeText = time.toLocaleTimeString("en-IN", {
            hour: "numeric",
            minute: "2-digit"
        });

        const [description, icon] =
            getWeatherInfo(hourly.weather_code[i]);

        const card = document.createElement("div");
        card.className = "hourly-card";
        card.title = description;

        const timeElement = document.createElement("p");
        timeElement.textContent = timeText;

        const iconElement = document.createElement("span");
        iconElement.textContent = icon;

        const tempElement = document.createElement("h3");
        tempElement.textContent =
            `${Math.round(hourly.temperature_2m[i])}${unit}`;

        const rainElement = document.createElement("p");
        rainElement.textContent =
            `${hourly.precipitation_probability[i] ?? 0}% rain`;

        card.append(
            timeElement,
            iconElement,
            tempElement,
            rainElement
        );

        hourlyForecast.appendChild(card);
    }
}

// ========================================
// 7. WEEKLY FORECAST
// ========================================

function displayWeeklyForecast(data) {

    weeklyForecast.innerHTML = "";

    const daily = data.daily;
    const unit = currentUnit === "celsius" ? "°C" : "°F";

    for (let i = 0; i < daily.time.length; i++) {

        const date = new Date(daily.time[i] + "T00:00:00");

        const dayName = date.toLocaleDateString("en-IN", {
            weekday: "short"
        });

        const [description, icon] =
            getWeatherInfo(daily.weather_code[i]);

        const row = document.createElement("div");
        row.className = "weekly-row";

        const day = document.createElement("span");
        day.textContent = dayName;

        const condition = document.createElement("span");
        condition.textContent = `${icon} ${description}`;

        const minTemp = document.createElement("span");
        minTemp.textContent =
            `${Math.round(daily.temperature_2m_min[i])}${unit}`;

        const maxTemp = document.createElement("strong");
        maxTemp.textContent =
            `${Math.round(daily.temperature_2m_max[i])}${unit}`;

        row.append(day, condition, minTemp, maxTemp);

        weeklyForecast.appendChild(row);
    }
}

// ========================================
// 8. RECENT SEARCHES
// ========================================

function saveRecentCity(city) {

    recentCities = recentCities.filter(
        item => item.toLowerCase() !== city.toLowerCase()
    );

    recentCities.unshift(city);

    recentCities = recentCities.slice(0, 5);

    localStorage.setItem(
        "recentCities",
        JSON.stringify(recentCities)
    );

    displayRecentCities();
}

function displayRecentCities() {

    recentSearches.innerHTML = "";

    if (recentCities.length === 0) {
        recentSearches.textContent = "No recent searches yet.";
        return;
    }

    recentCities.forEach(city => {

        const button = document.createElement("button");

        button.textContent = city;
        button.className = "recent-city";

        button.addEventListener("click", () => {
            cityInput.value = city;
            searchWeather();
        });

        recentSearches.appendChild(button);
    });
}

displayRecentCities();

// ========================================
// 9. LOAD WEATHER FOR A LOCATION
// ========================================

async function loadWeather(location) {

    const data = await getWeather(
        location.latitude,
        location.longitude
    );

    currentLocation = location;

    displayCurrentWeather(location, data);
    displayHourlyForecast(data);
    displayWeeklyForecast(data);
}

// ========================================
// 10. SEARCH WEATHER
// ========================================

async function searchWeather() {

    const city = cityInput.value.trim();

    if (!city) {
        errorMessage.textContent =
            "Please enter a city name.";
        return;
    }

    errorMessage.textContent = "";

    searchBtn.disabled = true;
    searchBtn.textContent = "Loading...";

    try {

        const location = await getCityCoordinates(city);

        await loadWeather(location);

        saveRecentCity(location.name);

    } catch (error) {

        errorMessage.textContent = error.message;

    } finally {

        searchBtn.disabled = false;
        searchBtn.textContent = "Search";
    }
}

// ========================================
// 11. SEARCH BUTTON AND ENTER KEY
// ========================================

searchBtn.addEventListener("click", searchWeather);

cityInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        searchWeather();
    }

});

// ========================================
// 12. CELSIUS / FAHRENHEIT CONVERTER
// ========================================

unitToggle.addEventListener("click", async () => {

    if (!currentLocation) return;

    currentUnit =
        currentUnit === "celsius" ? "fahrenheit" : "celsius";

    unitToggle.textContent =
        currentUnit === "celsius"
            ? "Switch to °F"
            : "Switch to °C";

    try {

        await loadWeather(currentLocation);

    } catch (error) {

        errorMessage.textContent =
            "Unable to update temperature unit.";

    }

});

// ========================================
// 13. CURRENT LOCATION WEATHER
// ========================================

locationBtn.addEventListener("click", () => {

    if (!navigator.geolocation) {

        errorMessage.textContent =
            "Geolocation is not supported by your browser.";

        return;
    }

    locationBtn.disabled = true;
    locationBtn.textContent = "Getting Location...";

    navigator.geolocation.getCurrentPosition(

        async position => {

            try {

                const location = {
                    latitude: position.coords.latitude,
                    longitude: position.coords.longitude,
                    name: "Your Location",
                    country: ""
                };

                cityInput.value = "";

                await loadWeather(location);

                errorMessage.textContent = "";

            } catch (error) {

                errorMessage.textContent =
                    "Unable to get weather for your location.";

            } finally {

                locationBtn.disabled = false;
                locationBtn.textContent = "📍 Use My Location";

            }

        },

        () => {

            errorMessage.textContent =
                "Location permission denied or unavailable.";

            locationBtn.disabled = false;
            locationBtn.textContent = "📍 Use My Location";

        }

    );

});

// ========================================
// 14. DARK / LIGHT MODE
// ========================================

function setTheme(isDark) {

    document.body.classList.toggle("dark", isDark);

    themeToggle.textContent = isDark ? "☀️" : "🌙";

    localStorage.setItem("darkMode", isDark);
}

const savedTheme =
    localStorage.getItem("darkMode") === "true";

setTheme(savedTheme);

themeToggle.addEventListener("click", () => {

    const isDark =
        !document.body.classList.contains("dark");

    setTheme(isDark);

});

// ========================================
// 15. INITIAL WEATHER
// ========================================

cityInput.value = "Mumbai";
searchWeather();