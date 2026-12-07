# Restaurant Table Reservation and Menu Management System

Angular 17 + Spring Boot 3 (Java 17) + MySQL 8 application for managing the menu, dining tables, customers and
table reservations of one restaurant location. Out of scope: online ordering, payments, delivery, POS billing,
kitchen operations and security.

## Live Deployment (Railway)
- **Live Web App (Angular 17 + Nginx):** https://frontend-production-09a44e2d.up.railway.app
- **Live REST API (Spring Boot 3.2.5):** https://backend-production-d79fed93.up.railway.app/api
- **Database:** Managed MySQL 8.0 on Railway (private internal networking, auto-seeded via `APP_SEED_DATA=true`)

```
restaurant-reservation-system/
├── backend/    Spring Boot REST API (controller -> service -> Spring Data JPA repository, Dockerfile)
├── frontend/   Angular application (standalone components, Router, reactive forms, HttpClient, Bootstrap, Dockerfile + Nginx)
├── database/   schema.sql, sample-data.sql, verify-queries.sql
├── postman/    restaurant-api.postman_collection.json
└── docs/       er-diagram.png / er-diagram.svg
```

## 1. Prerequisites
JDK 17+, Maven 3.9+ (or your IDE's Maven), MySQL 8 + MySQL Workbench, Node.js 18/20 LTS, Postman, Git.

## 2. Database
1. Open MySQL Workbench and run `database/schema.sql` (creates `restaurant_db` and 5 InnoDB tables).
   Skipping this step is fine too: the backend creates the same tables on first start (`ddl-auto=update`).
2. After the tables exist, run `database/sample-data.sql` (categories, items, tables, customers and
   reservations for today so the dashboard has data).

## 3. Backend (port 8080)
Passwords are never stored in the repository. Provide yours through environment variables:

```bash
cd backend
# Linux / macOS
export DB_USER=root
export DB_PASSWORD=your_mysql_password
mvn spring-boot:run

# Windows PowerShell
$env:DB_USER="root"; $env:DB_PASSWORD="your_mysql_password"; mvn spring-boot:run
```
In IntelliJ: Run > Edit Configurations > Environment variables: `DB_PASSWORD=your_mysql_password`.
Lombok is used, so install/enable the Lombok plugin and annotation processing in your IDE.

## 4. Frontend (port 4200)
```bash
cd frontend
npm install
npm start          # http://localhost:4200
```
The API base URL is `API_URL` in `frontend/src/app/services/crud.service.ts`.

## 5. REST API (JSON over HTTP)
| Resource | Endpoints |
|---|---|
| Menu categories | `GET /api/menu-categories?q=`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| Menu items | `GET /api/menu-items?q=&categoryId=`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| Dining tables | `GET /api/dining-tables`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| Customers | `GET /api/customers?q=`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` |
| Reservations | `GET /api/reservations?date=&status=`, `GET /{id}`, `POST`, `PUT /{id}`, `DELETE /{id}` (= cancel) |
| Availability | `GET /api/reservations/availability?date=&startTime=&endTime=&guests=&excludeReservationId=` |
| Status changes | `PUT /api/reservations/{id}/check-in`, `/complete`, `/cancel` |

Errors are JSON: `{ timestamp, status, error, message, fieldErrors }` with meaningful codes
(400 validation, 404 not found, 409 business-rule/conflict, 201 created, 204 deleted).

## 6. Business rules and documented delete/status rules
* **No overlapping reservations** for the same table and date (BOOKED / CHECKED_IN reservations block the slot,
  cancelled/completed ones do not). Checked on create and on update (the reservation itself is ignored on update).
* **Guest count must not exceed the table's seating capacity.**
* End time must be after start time; date cannot be in the past (on create / when the date is changed);
  only `ACTIVE` tables can be reserved.
* **Cancelling frees the table.** `DELETE /api/reservations/{id}` is status-based: the row is kept as `CANCELLED`.
  Flow: `BOOKED -> CHECKED_IN -> COMPLETED`, or `BOOKED/CHECKED_IN -> CANCELLED`.
* **Dining table delete:** blocked if it has future active reservations (cancel them first) or any reservation
  history (set `tableStatus = INACTIVE` instead).
* **Customer delete:** blocked if the customer has future active reservations or any reservation history.
* **Menu category delete:** blocked while it has menu items (deactivate with `active = false`); inactive
  categories cannot be chosen for a new menu item.
* Unique business identifiers: category name, item code, table number, customer phone, reservation code.

## 7. ER diagram
`docs/er-diagram.png`: five entities; MenuCategory 1-N MenuItem, Customer 1-N Reservation,
DiningTable 1-N Reservation. All foreign keys are NOT NULL, so there are no optional relationships.

## 8. Testing
Import `postman/restaurant-api.postman_collection.json` into Postman (base URL variable `baseUrl`) and run the
folders in order 1 to 5 (Collection Runner works; each request has a status-code test).

| Test case | Steps / input | Expected result |
|---|---|---|
| Create/read | POST a category/item/table/customer/reservation, open list and detail | Record persists and is displayed |
| Update | PUT an existing record | Updated value persists after refresh |
| Delete/status | DELETE a permitted record; cancel a reservation | Record removed or status becomes CANCELLED |
| Invalid input | Blank name, price 0, capacity 0, bad phone/email | 400 with field-level messages; no row saved |
| Business rule | Overlapping reservation, guests above capacity, delete table with reservations | 409 / 400 rejection |
| Cancel frees table | Cancel a reservation, book the same slot again | Second booking succeeds |

Record Pass/Fail yourself from your own runs.

## 9. Git
Do not commit passwords, tokens or personal data. `.gitignore` files are included for `backend/` and `frontend/`.
