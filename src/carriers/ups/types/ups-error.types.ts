export interface UpsErrorResponse {
  response: {
    errors: UpsApiError[];
  };
}

export interface UpsApiError {
  code: string;
  message: string;
}
