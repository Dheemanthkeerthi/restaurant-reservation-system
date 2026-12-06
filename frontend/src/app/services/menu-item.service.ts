import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MenuItem } from '../models';
import { CrudService } from './crud.service';

@Injectable({ providedIn: 'root' })
export class MenuItemService extends CrudService<MenuItem> {
  constructor(http: HttpClient) {
    super(http, 'menu-items');
  }
}
