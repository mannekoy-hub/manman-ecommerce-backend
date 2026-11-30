import "dotenv/config";
import express from "express";
import cors from "cors";
import { errorHandler } from "./errorHandler/errorHandler.ts";

import authRoutes from "./routes/authRoutes.ts";
import todoRoutes from "./routes/todoRoutes.ts";
import productRoutes from "./routes/productRoutes.ts";
import orderRoutes from "./routes/orderRoutes.ts";
import cartRoutes from "./routes/cartRoutes.ts";
import categoryRoutes from "./routes/categoryRoutes.ts";

const app = express();
const PORT = Number(process.env.PORT) || 5010;

app.use(cors({ origin: "http://localhost:5173" }));        
app.use(express.json()); 

app.use("/auth", authRoutes);
app.use("/todos", todoRoutes);
app.use("/products", productRoutes);
app.use("/orders", orderRoutes);
app.use("/cart", cartRoutes)
app.use("/categories", categoryRoutes);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});