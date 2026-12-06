import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { DiningTable } from '../models';
import { CrudService } from './crud.service';

@Injectable({ providedIn: 'root' })
export class DiningTableService extends CrudService<DiningTable> {
  constructor(http: HttpClient) {
    super(http, 'dining-tables');
  }
}
