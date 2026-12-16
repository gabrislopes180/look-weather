import express from "express";
import promptRoutes from "./src/routes/prompt.routes.js";
import chatRoutes from "./src/routes/chat.routes.js";

const app = express();
app.use(express.json());

app.get("/health", (req, res) => {
  res.json({ ok: true, message: "servidor iniciado" });
});

app.use(promptRoutes);
app.use(chatRoutes);

app.listen(8000, () => {
  console.log("servidor iniciado");
});
