import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Customer } from '../models';
import { CrudService } from './crud.service';

@Injectable({ providedIn: 'root' })
export class CustomerService extends CrudService<Customer> {
  constructor(http: HttpClient) {
    super(http, 'customers');
  }
}
