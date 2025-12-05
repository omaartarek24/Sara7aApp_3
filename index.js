import express from "express";
import bootstrap from "./src/app.controller.js";
import dotenv from "dotenv";
import { resolve } from "node:path";
dotenv.config({path: "./src/config/.env.dev"});
const app = express()
const port = process.env.PORT || 5000;
await bootstrap(app, express);
app.listen(port, () => console.log(chalk.bgGreen(chalk.black(`Server is running http://localhost:${port}`))));