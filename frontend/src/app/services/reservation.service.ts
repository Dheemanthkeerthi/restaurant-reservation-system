import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError } from 'rxjs';
import { Reservation, TableAvailability } from '../models';
import { CrudService, handleError, toParams } from './crud.service';

@Injectable({ providedIn: 'root' })
export class ReservationService extends CrudService<Reservation> {
  constructor(http: HttpClient) {
    super(http, 'reservations');
  }

  availability(date: string, startTime: string, endTime: string, guests?: number,
               excludeReservationId?: number | null): Observable<TableAvailability[]> {
    const params = toParams({ date, startTime, endTime, guests, excludeReservationId });
    return this.http.get<TableAvailability[]>(`${this.url}/availability`, { params })
      .pipe(catchError(handleError));
  }

  checkIn(id: number): Observable<Reservation> {
    return this.http.put<Reservation>(`${this.url}/${id}/check-in`, {}).pipe(catchError(handleError));
  }

  complete(id: number): Observable<Reservation> {
    return this.http.put<Reservation>(`${this.url}/${id}/complete`, {}).pipe(catchError(handleError));
  }

  cancel(id: number): Observable<Reservation> {
    return this.http.put<Reservation>(`${this.url}/${id}/cancel`, {}).pipe(catchError(handleError));
  }
}
