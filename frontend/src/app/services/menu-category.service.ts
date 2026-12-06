import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { MenuCategory } from '../models';
import { CrudService } from './crud.service';

@Injectable({ providedIn: 'root' })
export class MenuCategoryService extends CrudService<MenuCategory> {
  constructor(http: HttpClient) {
    super(http, 'menu-categories');
  }
}
