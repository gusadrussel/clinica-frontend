import axios from "axios";

export const api = axios.create({
  baseURL: "http://localhost:3000", // Alterado para 3000 para bater com o padrão do NestJS
});