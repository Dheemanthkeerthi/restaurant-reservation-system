import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { ApiError } from '../models';

function resolveApiUrl(): string {
  const configured = (globalThis as any)?.__env?.apiUrl;
  const raw = typeof configured === 'string' && configured.trim()
    ? configured.trim()
    : 'http://localhost:8080/api';
  const cleaned = raw.replace(/\/+$/, '');
  return cleaned.endsWith('/api') ? cleaned : `${cleaned}/api`;
}

export const API_URL = resolveApiUrl();

/** Converts any HTTP failure into an ApiError the pages can display. */
export function handleError(err: HttpErrorResponse): Observable<never> {
  let apiError: ApiError;
  if (err.status === 0) {
    apiError = { message: `Cannot reach the API server (${API_URL}). Please check that the Spring Boot backend is running.` };
  } else {
    apiError = {
      status: err.status,
      message: err.error?.message || err.message || 'Unexpected error',
      fieldErrors: err.error?.fieldErrors
    };
  }
  return throwError(() => apiError);
}

export function toParams(params?: Record<string, any>): HttpParams {
  let p = new HttpParams();
  Object.entries(params ?? {}).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') {
      p = p.set(k, String(v));
    }
  });
  return p;
}

/** Typed GET / POST / PUT / DELETE methods shared by every resource service. */
export abstract class CrudService<T> {
  constructor(protected http: HttpClient, protected resource: string) {}

  protected get url(): string {
    return `${API_URL}/${this.resource}`;
  }

  getAll(params?: Record<string, any>): Observable<T[]> {
    return this.http.get<T[]>(this.url, { params: toParams(params) }).pipe(catchError(handleError));
  }

  getById(id: number): Observable<T> {
    return this.http.get<T>(`${this.url}/${id}`).pipe(catchError(handleError));
  }

  create(item: T): Observable<T> {
    return this.http.post<T>(this.url, item).pipe(catchError(handleError));
  }

  update(id: number, item: T): Observable<T> {
    return this.http.put<T>(`${this.url}/${id}`, item).pipe(catchError(handleError));
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`).pipe(catchError(handleError));
  }
}
