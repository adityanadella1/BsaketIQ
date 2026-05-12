import { Router } from "express";
import { compareController, compareQueryController, checkoutController, searchController } from "../controllers/compareController.js";

export const compareRouter = Router();

compareRouter.get("/search", searchController);
compareRouter.get("/compare", compareQueryController);
compareRouter.post("/compare", compareController);
compareRouter.post("/checkout", checkoutController);
