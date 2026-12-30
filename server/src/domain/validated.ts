export interface Rejection {
  isValid: false;
  message: string;
  responseData: Record<string, unknown>;
}

export type Accepted<T> = { isValid: true } & T;

export type Validated<T> = Accepted<T> | Rejection;
