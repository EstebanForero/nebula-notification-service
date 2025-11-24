import { config } from "dotenv";

config();

process.env.NODE_ENV = process.env.NODE_ENV || "integration";
