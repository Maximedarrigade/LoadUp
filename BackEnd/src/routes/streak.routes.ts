import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import { getStreak } from "../controllers/streak.controller";
import { getWeekSummary } from "../controllers/weekSummary.controller";
import { getStats, getTrainedExercises } from "../controllers/stats.controller";

const router = Router();

router.use(authMiddleware);

router.get("/streak", getStreak);
router.get("/week-summary", getWeekSummary);
// Statistiques Iron Log 2.0 (lecture seule, données de l'utilisateur connecté uniquement).
router.get("/stats", getStats);
router.get("/exercises", getTrainedExercises);

export default router;
