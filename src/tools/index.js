import {
  getCurrentWeather,
  getCurrentWeatherDeclaration,
} from "./get-current-weather.js";

// o que vai para a LLM
export const toolDeclarations = [
  getCurrentWeatherDeclaration,
  searchDocumentsDeclaration,
];

// o que o seu código executa
export const toolFunctions = {
  getCurrentWeather,
  searchDocuments: searchDocumentsTool,
};
