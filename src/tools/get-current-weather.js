// src/tools/get-current-weather.js
import { Type } from "@google/genai";
import { withRetry } from "../utils/with-retry.js";

// Parte 1: a DECLARAÇÃO, que vai para a LLM.
export const getCurrentWeatherDeclaration = {
  name: "getCurrentWeather",
  description:
    "Busca o clima atual de uma cidade: temperatura, chuva e vento. " +
    "Use quando o usuário perguntar sobre o tempo agora ou hoje em algum lugar.",
  parameters: {
    type: Type.OBJECT,
    properties: {
      city: {
        type: Type.STRING,
        description: "Nome da cidade, ex: 'Bauru' ou 'São Paulo'",
      },
    },
    required: ["city"],
  },
};

export async function fetchJson(url) {
  const res = await fetch(url);

  if (!res.ok) {
    const error = new Error(`HTTP ${res.status} em ${url}`);
    error.status = res.status;
    throw error;
  }

  return res.json();
}

// Parte 2: a IMPLEMENTAÇÃO, que roda no seu servidor.
export async function getCurrentWeather({ city }) {
  // 1. nome da cidade -> coordenadas
  const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=pt`;
  const geoData = await withRetry(() => fetchJson(geoUrl), {
    label: "geocoding",
  });

  if (!geoData.results?.length) {
    return { error: `Cidade '${city}' não encontrada` };
  }

  const { latitude, longitude, name, country } = geoData.results[0];

  // 2. coordenadas -> clima atual
  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
    `&current=temperature_2m,precipitation,wind_speed_10m,relative_humidity_2m` +
    `&timezone=auto`; // NOVO: horário no fuso da cidade
  const weatherData = await withRetry(() => fetchJson(weatherUrl), {
    label: "forecast",
  });
  const current = weatherData.current;

  // NOVO: nomes claros, com a unidade no próprio nome
  return {
    cidade: name,
    pais: country,
    horarioLocal: current.time,
    temperaturaC: current.temperature_2m,
    precipitacaoMm: current.precipitation,
    ventoKmh: current.wind_speed_10m,
    umidadePercent: current.relative_humidity_2m,
  };
}
