export async function post<T>(path: string, data: unknown): Promise<T> {
  const response = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await response
    .json()
    .catch(() => ({ error: "Сервер не ответил. Повторите запрос." }));
  if (!response.ok)
    throw Error(result.error ?? "Не удалось выполнить действие.");
  return result as T;
}
export const command = <T>(data: unknown) => post<T>("/api/play", data);
export const errorText = (e: unknown) =>
  e instanceof Error ? e.message : "Не удалось выполнить действие.";
