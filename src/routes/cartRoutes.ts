import express from "express";
import prisma from "../lib/prismaClient.ts";
import authMiddleware from "../middleware/authMiddleware.ts";

const router = express.Router();

// every cart route needs a valid token
router.use(authMiddleware);

const MAX_QUANTITY = 99;

// Reads the cart of one user from the database.
// Name and price always come from the products table, never from the browser.
async function getCart(userId: number) {
  const rows = await prisma.cartItem.findMany({
    where: { userId },
    include: { product: true },
    orderBy: { id: "asc" },
  });

  const items = rows.map((row) => ({
    productId: row.productId,
    name: row.product.name,
    price: Number(row.product.price),
    quantity: row.quantity,
  }));

  return { items };
}

// turns "5" or 5 into a whole number, or null if it is not one
function toInt(value: unknown): number | null {
  const n = Number(value);
  return Number.isInteger(n) ? n : null;
}

//=================== GET /cart (get my cart) =================//
router.get("/", async (req, res) => {
  try {
    res.json(await getCart(Number(req.userId)));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    res.sendStatus(500);
  }
});

//=================== POST /cart/items (add a product) =================//
router.post("/items", async (req, res) => {
  const userId = Number(req.userId);
  const productId = toInt(req.body?.productId);
  const quantity = req.body?.quantity === undefined ? 1 : toInt(req.body.quantity);

  if (productId === null || quantity === null || quantity < 1) {
    return res.status(400).json({ message: "A valid productId and quantity are required" });
  }

  try {
    const product = await prisma.products.findUnique({ where: { id: productId } });
    if (!product) {
      return res.status(404).json({ message: "Product not found" });
    }

    const existing = await prisma.cartItem.findUnique({
      where: { userId_productId: { userId, productId } },
    });
    const newQuantity = Math.min((existing?.quantity ?? 0) + quantity, MAX_QUANTITY);

    await prisma.cartItem.upsert({
      where: { userId_productId: { userId, productId } },
      update: { quantity: newQuantity },
      create: { userId, productId, quantity: newQuantity },
    });

    res.status(201).json(await getCart(userId));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    res.sendStatus(500);
  }
});

//=================== PATCH /cart/items/:productId (change quantity) =================//
router.patch("/items/:productId", async (req, res) => {
  const userId = Number(req.userId);
  const productId = toInt(req.params.productId);
  const quantity = toInt(req.body?.quantity);

  if (productId === null || quantity === null) {
    return res.status(400).json({ message: "A valid productId and quantity are required" });
  }

  try {
    if (quantity < 1) {
      // a quantity below 1 removes the item
      await prisma.cartItem.deleteMany({ where: { userId, productId } });
    } else {
      const result = await prisma.cartItem.updateMany({
        where: { userId, productId },
        data: { quantity: Math.min(quantity, MAX_QUANTITY) },
      });
      if (result.count === 0) {
        return res.status(404).json({ message: "Item not in cart" });
      }
    }

    res.json(await getCart(userId));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    res.sendStatus(500);
  }
});

//=================== DELETE /cart/items/:productId (remove one product) =================//
router.delete("/items/:productId", async (req, res) => {
  const userId = Number(req.userId);
  const productId = toInt(req.params.productId);

  if (productId === null) {
    return res.status(400).json({ message: "A valid productId is required" });
  }

  try {
    await prisma.cartItem.deleteMany({ where: { userId, productId } });
    res.json(await getCart(userId));
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    res.sendStatus(500);
  }
});

//=================== DELETE /cart (empty the cart) =================//
router.delete("/", async (req, res) => {
  const userId = Number(req.userId);

  try {
    await prisma.cartItem.deleteMany({ where: { userId } });
    res.json({ items: [] });
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    res.sendStatus(500);
  }
});

export default router;