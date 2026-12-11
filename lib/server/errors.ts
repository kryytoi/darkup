export class Fault extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function requireRule(
  test: unknown,
  message: string,
  status = 400,
): asserts test {
  if (!test) throw new Fault(message, status);
}
