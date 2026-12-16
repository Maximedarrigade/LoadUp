import { Router } from "express";
import { authMiddleware } from "../middlewares/auth.middleware";
import {
  startSession,
  getCurrentSession,
  saveWorkoutSet,
  deleteWorkoutSet,
  finishSession,
} from "../controllers/workoutSession.controller";

const router = Router();

router.use(authMiddleware);

router.post("/", startSession);
router.get("/current", getCurrentSession);
router.post("/:sessionId/sets", saveWorkoutSet);
// Annulation d'une série validée (séance en cours uniquement).
router.delete("/:sessionId/sets/:programExerciseId/:setIndex", deleteWorkoutSet);
router.post("/:sessionId/finish", finishSession);

export default router;
