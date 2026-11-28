import axios from 'axios';
import type { ValidationErrors } from '../types/blog';

export function extractApiError(error: unknown): {
  message: string;
  fieldErrors: ValidationErrors;
} {
  if (axios.isAxiosError(error) && error.response) {
    const data = error.response.data as {
      message?: string;
      errors?: ValidationErrors;
    };

    return {
      message: data?.message || 'Hiba történt a kérés feldolgozása közben.',
      fieldErrors: data?.errors || {},
    };
  }

  return {
    message: 'Nem sikerült csatlakozni a szerverhez.',
    fieldErrors: {},
  };
}
