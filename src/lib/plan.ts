export type Named = { id: number; name: string };
export type Exercise = {
  name: string;
  id?: number;
  exerciseId?: number;
  sets: number;
  reps: number;
  weight?: number;
  rpe?: number;
  rir?: number;
};
export type Workout = Named & { focus: string; exercises: Exercise[] };
export type Week = Named & { workouts: Workout[] };
export type Block = Named & { weeks: Week[] };
export type Program = Named & { blocks: Block[]; summaryOnly?: boolean };

// Older guest plans stored targets separately for each set.
export function readGuestPlans(json: string | null): Program[] {
  if (!json) return samples();
  return JSON.parse(json, (key, value) => {
    if (key !== "exercises" || !Array.isArray(value)) return value;
    return value.flatMap((item) => {
      if (!Array.isArray(item.sets)) return [item];
      const rows: Exercise[] = [];
      for (const { reps, weight, rpe, rir } of item.sets) {
        const last = rows.at(-1);
        if (
          last &&
          last.reps === reps &&
          last.weight === weight &&
          last.rpe === rpe &&
          last.rir === rir
        ) {
          last.sets++;
        } else {
          rows.push({ name: item.name, sets: 1, reps, weight, rpe, rir });
        }
      }
      return rows;
    });
  });
}

export function samples(): Program[] {
  return ["Strength Foundations", "Push Pull Legs", "Full Body Reset"].map(
    (name, i) => ({
      id: 3 - i,
      name,
      blocks: Array.from({ length: [2, 3, 1][i] }, (_, b) => ({
        id: b + 1,
        name: "Block " + (b + 1),
        weeks: Array.from({ length: 4 }, (_, w) => ({
          id: w + 1,
          name: "Week " + (w + 1),
          workouts: [
            [
              ["Upper A", "Bench press", "Barbell row"],
              ["Lower A", "Squat", "Leg curl"],
              ["Upper B", "Overhead press", "Pull-up"],
              ["Lower B", "Deadlift", "Lunge"],
            ],
            [
              ["Push", "Bench press", "Overhead press"],
              ["Pull", "Pull-up", "Barbell row"],
              ["Legs", "Squat", "Leg curl"],
            ],
            [
              ["Full body A", "Squat", "Bench press"],
              ["Full body B", "Deadlift", "Pull-up"],
              ["Full body C", "Lunge", "Overhead press"],
            ],
          ][i].map(([name, ...moves], j) => ({
            id: j + 1,
            name,
            focus: "",
            exercises: moves.map((name) => ({
              name,
              sets: 3,
              reps: 8 + w,
            })),
          })),
        })),
      })),
    }),
  );
}

type Tokens = { access_token: string; refresh_token: string };
const host = import.meta.env.VITE_API_URL || "http://localhost:8082";
function remember(tokens: Tokens) {
  sessionStorage.setItem("progit.tokens", JSON.stringify(tokens));
}
export function signedIn() {
  return !!sessionStorage.getItem("progit.tokens");
}
export function logout() {
  sessionStorage.removeItem("progit.tokens");
}
export async function api<T>(
  path: string,
  body?: unknown,
  method: "GET" | "POST" | "PUT" | "DELETE" = body ? "POST" : "GET",
  retry = true,
): Promise<T> {
  const tokens: Tokens | null = JSON.parse(
    sessionStorage.getItem("progit.tokens") || "null",
  );
  const authenticated = tokens && !path.startsWith("/auth/");
  const response = await fetch(host + path, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(authenticated
        ? { Authorization: "Bearer " + tokens.access_token }
        : {}),
    },
    body: JSON.stringify(body),
  }).catch(() => {
    throw Error(
      "Cannot reach the training API. Check your connection and try again.",
    );
  });
  if (response.status === 401 && authenticated && retry) {
    try {
      remember(
        await api<Tokens>("/auth/refresh", {
          refresh_token: tokens.refresh_token,
        }),
      );
    } catch (error) {
      logout();
      throw error;
    }
    return api<T>(path, body, method, false);
  }
  if (response.status === 204) return undefined as T;
  const result = await response.json();
  if (response.status === 404 && result.code === "not_found") {
    throw Error("This item is no longer available. Reopen the program to refresh it.");
  }
  if (!response.ok) throw Error(result.error || "Request failed");
  return result;
}
export async function login(username: string, password: string) {
  remember(await api<Tokens>("/auth/login", { username, password }));
}
