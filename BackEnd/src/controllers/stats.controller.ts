import { Request, Response } from "express";
import { z } from "zod";
import prisma from "../lib/prisma";

/**
 * Statistiques d'entraînement (Iron Log 2.0, étape 3) : routes en lecture seule.
 * Toutes les requêtes filtrent sur l'utilisateur connecté (req.userId, déduit du token),
 * jamais sur un identifiant reçu en paramètre.
 *
 * Regroupement des exercices : un même mouvement du catalogue (exerciseLibraryId) présent
 * dans plusieurs programmes est compté comme un seul exercice ("lib:<id>"). Un exercice
 * saisi à la main, sans catalogue, reste à part ("pe:<id de l'exercice du programme>").
 */

const DAY_MS = 24 * 60 * 60 * 1000;
// Période maximale acceptée par /me/stats (un peu plus d'un an pour couvrir une année bissextile).
const MAX_RANGE_MS = 366 * DAY_MS;
// Une séance oubliée puis clôturée bien plus tard ne doit pas gonfler le temps total :
// sa durée s'arrête à sa dernière série + ce délai.
const AFTER_LAST_SET_MS = 3 * 60 * 1000;

// Les bornes sont calculées par l'appli dans le fuseau de l'utilisateur (début de semaine / de mois).
const statsQuerySchema = z
  .object({
    from: z.iso.datetime({ offset: true, error: "Date de début invalide." }),
    to: z.iso.datetime({ offset: true, error: "Date de fin invalide." }),
  })
  .refine((q) => new Date(q.from) < new Date(q.to), { error: "La date de début doit précéder la date de fin." })
  .refine((q) => new Date(q.to).getTime() - new Date(q.from).getTime() <= MAX_RANGE_MS, {
    error: "Période trop longue (1 an maximum).",
  });

type ExerciseRef = {
  id: string;
  name: string;
  exerciseLibraryId: string | null;
  exerciseLibrary: { nameFr: string | null; bodyParts: string[] } | null;
};

// Clé de regroupement d'un exercice (voir l'en-tête du fichier).
function exerciseKey(exercise: { id: string; exerciseLibraryId: string | null }) {
  return exercise.exerciseLibraryId ? `lib:${exercise.exerciseLibraryId}` : `pe:${exercise.id}`;
}

// Nom affiché : le nom français du catalogue s'il existe, sinon le nom enregistré dans le programme.
function exerciseName(exercise: ExerciseRef) {
  return exercise.exerciseLibrary?.nameFr || exercise.name;
}

const exerciseSelect = {
  id: true,
  name: true,
  exerciseLibraryId: true,
  exerciseLibrary: { select: { nameFr: true, bodyParts: true } },
} as const;

/**
 * GET /me/stats?from=&to=
 * Séances de la période (durée, volume, séries), séries par groupe musculaire, et pour chaque
 * exercice travaillé : meilleure série de la période et meilleur poids AVANT la période
 * (pour compter les records et trouver la plus grosse progression).
 */
export async function getStats(req: Request, res: Response) {
  try {
    const userId = req.userId as string;
    const parseResult = statsQuerySchema.safeParse(req.query);
    if (!parseResult.success) {
      return res.status(400).json({ error: parseResult.error.issues[0].message });
    }
    const from = new Date(parseResult.data.from);
    const to = new Date(parseResult.data.to);

    const sessions = await prisma.workoutSession.findMany({
      where: { userId, startedAt: { gte: from, lt: to } },
      orderBy: { startedAt: "asc" },
      include: {
        sets: {
          select: { weightUsed: true, repsDone: true, createdAt: true, programExercise: { select: exerciseSelect } },
        },
      },
    });

    const sessionSummaries = [];
    const bodyPartSets: Record<string, number> = {};
    const exercises = new Map<
      string,
      { key: string; name: string; programExerciseIds: Set<string>; bestWeight: number; bestReps: number }
    >();

    for (const session of sessions) {
      // Une séance sans série (démarrée puis abandonnée) ne compte pas.
      if (session.sets.length === 0) continue;

      const lastSetAt = Math.max(...session.sets.map((set) => set.createdAt.getTime()));
      const end = Math.min(session.finishedAt?.getTime() ?? Infinity, lastSetAt + AFTER_LAST_SET_MS);
      sessionSummaries.push({
        id: session.id,
        startedAt: session.startedAt,
        durationMs: Math.max(0, end - session.startedAt.getTime()),
        volume: session.sets.reduce((sum, set) => sum + set.weightUsed * set.repsDone, 0),
        setCount: session.sets.length,
      });

      for (const set of session.sets) {
        const exercise = set.programExercise;
        // Chaque série compte pour chacun des groupes musculaires de l'exercice (sans doublon).
        const parts = new Set(exercise.exerciseLibrary?.bodyParts ?? []);
        if (parts.size === 0) parts.add("unknown"); // exercice saisi à la main
        for (const part of parts) bodyPartSets[part] = (bodyPartSets[part] ?? 0) + 1;

        const key = exerciseKey(exercise);
        const current = exercises.get(key) ?? {
          key,
          name: exerciseName(exercise),
          programExerciseIds: new Set<string>(),
          bestWeight: -1,
          bestReps: 0,
        };
        current.programExerciseIds.add(exercise.id);
        if (
          set.weightUsed > current.bestWeight ||
          (set.weightUsed === current.bestWeight && set.repsDone > current.bestReps)
        ) {
          current.bestWeight = set.weightUsed;
          current.bestReps = set.repsDone;
        }
        exercises.set(key, current);
      }
    }

    // Meilleur poids avant la période, pour les mêmes exercices (tous les programmes de
    // l'utilisateur pour un exercice du catalogue). Séances série par série + anciens WorkoutLog.
    const libraryIds = [...exercises.keys()].filter((k) => k.startsWith("lib:")).map((k) => k.slice(4));
    const manualIds = [...exercises.keys()].filter((k) => k.startsWith("pe:")).map((k) => k.slice(3));
    const relatedExercises = await prisma.programExercise.findMany({
      where: {
        programDay: { program: { userId } },
        OR: [{ exerciseLibraryId: { in: libraryIds } }, { id: { in: manualIds } }],
      },
      select: { id: true, exerciseLibraryId: true },
    });
    const keyById = new Map(relatedExercises.map((exercise) => [exercise.id, exerciseKey(exercise)]));
    const relatedIds = [...keyById.keys()];

    const [earlierSets, earlierLogs] = await Promise.all([
      prisma.workoutSet.findMany({
        where: { programExerciseId: { in: relatedIds }, session: { userId, startedAt: { lt: from } } },
        select: { programExerciseId: true, weightUsed: true },
      }),
      prisma.workoutLog.findMany({
        where: { programExerciseId: { in: relatedIds }, date: { lt: from } },
        select: { programExerciseId: true, weightUsed: true },
      }),
    ]);
    const previousBest = new Map<string, number>();
    for (const row of [...earlierSets, ...earlierLogs]) {
      const key = keyById.get(row.programExerciseId);
      if (!key) continue;
      previousBest.set(key, Math.max(previousBest.get(key) ?? -Infinity, row.weightUsed));
    }

    res.json({
      sessions: sessionSummaries,
      bodyPartSets,
      exercises: [...exercises.values()].map((exercise) => ({
        key: exercise.key,
        name: exercise.name,
        // Un exercice du programme représentatif, pour ouvrir l'écran de progression.
        programExerciseId: [...exercise.programExerciseIds][0],
        bestWeight: exercise.bestWeight,
        bestReps: exercise.bestReps,
        previousBest: previousBest.get(exercise.key) ?? null,
      })),
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erreur serveur lors du calcul des statistiques." });
  }
}

/**
 * GET /me/exercises
 * Exercices déjà travaillés par l'utilisateur connecté (au moins une série ou un ancien
 * enregistrement), regroupés comme dans /me/stats, du plus récent au plus ancien.
 */
export async function getTrainedExercises(req: Request, res: Response) {
  try {
    const userId = req.userId as string;

    const [sets, logs] = await Promise.all([
      prisma.workoutSet.findMany({
        where: { session: { userId } },
        select: { weightUsed: true, session: { select: { id: true, startedAt: true } }, programExercise: { select: exerciseSelect } },
      }),
      prisma.workoutLog.findMany({
        where: { programExercise: { programDay: { program: { userId } } } },
        select: { id: true, date: true, weightUsed: true, programExercise: { select: exerciseSelect } },
      }),
    ]);

    type Row = { entryId: string; date: Date; weight: number; exercise: ExerciseRef };
    const rows: Row[] = [
      ...sets.map((set) => ({ entryId: set.session.id, date: set.session.startedAt, weight: set.weightUsed, exercise: set.programExercise })),
      ...logs.map((log) => ({ entryId: log.id, date: log.date, weight: log.weightUsed, exercise: log.programExercise })),
    ];

    const groups = new Map<
      string,
      { key: string; name: string; programExerciseId: string; bodyParts: string[]; lastDate: Date; entries: Set<string>; bestWeight: number }
    >();
    for (const row of rows) {
      const key = exerciseKey(row.exercise);
      const group = groups.get(key) ?? {
        key,
        name: exerciseName(row.exercise),
        programExerciseId: row.exercise.id,
        bodyParts: row.exercise.exerciseLibrary?.bodyParts ?? [],
        lastDate: row.date,
        entries: new Set<string>(),
        bestWeight: row.weight,
      };
      // L'exercice du programme le plus récemment travaillé sert à ouvrir la progression.
      if (row.date >= group.lastDate) {
        group.lastDate = row.date;
        group.programExerciseId = row.exercise.id;
      }
      group.entries.add(row.entryId);
      group.bestWeight = Math.max(group.bestWeight, row.weight);
      groups.set(key, group);
    }

    res.json(
      [...groups.values()]
        .sort((a, b) => b.lastDate.getTime() - a.lastDate.getTime())
        .map((group) => ({
          key: group.key,
          name: group.name,
          programExerciseId: group.programExerciseId,
          bodyParts: group.bodyParts,
          lastDate: group.lastDate,
          sessionCount: group.entries.size,
          bestWeight: group.bestWeight,
        }))
    );
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Erreur serveur lors de la récupération des exercices." });
  }
}
