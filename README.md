<p align="center">
  <img src="https://raw.githubusercontent.com/bandigital/bandigital/main/assets/logo.svg" width="96" alt="BAN Digital logo">
</p>

<h1 align="center">Weather App</h1>
<p align="center">Current conditions and forecast in a clean, fast interface</p>

<p align="center">
  <img src="https://img.shields.io/badge/status-live-00cfff?style=flat-square&labelColor=0f1115" alt="Status">
  <a href="https://www.bandigital.xyz"><img src="https://img.shields.io/badge/by-BAN%20Digital-00cfff?style=flat-square&labelColor=0f1115" alt="BAN Digital"></a>
</p>

<p align="center"><b>Live:</b> <a href="https://bandigital.github.io/weather-app/">https://bandigital.github.io/weather-app/</a></p>

## About

A weather app that shows current conditions, the next 24 hours and a 7-day forecast for any city. Data comes from [Open-Meteo](https://open-meteo.com/), free, no API key required.

## Features

- City search with suggestions (keyboard friendly)
- Weather at your current location
- Temperature, feels-like, humidity, wind, pressure, UV index, sunrise and sunset
- 24-hour strip and 7-day forecast with temperature range bars
- °C / °F switch, remembered between visits
- Background sky that changes with the weather and time of day
- Open a city directly: `?city=Dubai`
- Russian interface: `?lang=ru`
- Compact widget for other pages: `?embed=1` (starts with New York, city bar at the bottom)

The current-location button sends your coordinates to [BigDataCloud](https://www.bigdatacloud.com/) to look up the city name. Nothing is sent until you press it.

## Run locally

```bash
git clone https://github.com/bandigital/weather-app.git
cd weather-app
python -m http.server 8000   # then open http://localhost:8000
```

## Structure

```
index.html   layout
style.css    styles and sky themes
app.js       API calls, search, rendering
```

## Contact

**BAN Digital** · Breaking All Norms
[bandigital.xyz](https://www.bandigital.xyz) · [bandigital1@gmail.com](mailto:bandigital1@gmail.com)
