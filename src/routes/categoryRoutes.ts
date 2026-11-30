import { Router } from "express";
import prisma from "../lib/prismaClient.ts"; 

const router = Router();

// GET /categories -> [{ id, name }]
router.get("/", async (_req, res, next) => {
  try {
    const categories = await prisma.categories.findMany({
      select: { id: true, name: true }, 
      orderBy: { name: "asc" },
    });
    res.json(categories);
  } catch (err) {
    next(err); 
  }
});

export default router;