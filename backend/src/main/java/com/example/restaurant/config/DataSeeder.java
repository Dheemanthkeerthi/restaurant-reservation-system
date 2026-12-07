package com.example.restaurant.config;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import com.example.restaurant.model.Customer;
import com.example.restaurant.model.DiningTable;
import com.example.restaurant.model.MenuCategory;
import com.example.restaurant.model.MenuItem;
import com.example.restaurant.model.Reservation;
import com.example.restaurant.repository.CustomerRepository;
import com.example.restaurant.repository.DiningTableRepository;
import com.example.restaurant.repository.MenuCategoryRepository;
import com.example.restaurant.repository.MenuItemRepository;
import com.example.restaurant.repository.ReservationRepository;

import lombok.RequiredArgsConstructor;

/**
 * Optionally seeds sample restaurant data on startup when APP_SEED_DATA=true
 * and the database has no existing records.
 */
@Component
@RequiredArgsConstructor
public class DataSeeder implements CommandLineRunner {

    private final MenuCategoryRepository categoryRepository;
    private final MenuItemRepository itemRepository;
    private final DiningTableRepository tableRepository;
    private final CustomerRepository customerRepository;
    private final ReservationRepository reservationRepository;

    @Value("${app.seed-data:false}")
    private boolean seedData;

    @Override
    @Transactional
    public void run(String... args) {
        if (!seedData) {
            return;
        }
        if (categoryRepository.count() > 0 || tableRepository.count() > 0 || customerRepository.count() > 0) {
            return;
        }

        MenuCategory starters = saveCategory("Starters", "Light bites to begin the meal", true);
        MenuCategory mainCourse = saveCategory("Main Course", "Rice, breads and curries", true);
        MenuCategory desserts = saveCategory("Desserts", "Sweet endings", true);
        MenuCategory beverages = saveCategory("Beverages", "Hot and cold drinks", true);

        saveItem("ST-001", "Paneer Tikka", starters, "220.00", "VEG", "AVAILABLE");
        saveItem("ST-002", "Chicken 65", starters, "260.00", "NON_VEG", "AVAILABLE");
        saveItem("MC-001", "Veg Biryani", mainCourse, "240.00", "VEG", "AVAILABLE");
        saveItem("MC-002", "Butter Chicken", mainCourse, "320.00", "NON_VEG", "AVAILABLE");
        saveItem("MC-003", "Dal Tadka", mainCourse, "180.00", "VEG", "UNAVAILABLE");
        saveItem("DS-001", "Gulab Jamun", desserts, "90.00", "VEG", "AVAILABLE");
        saveItem("BV-001", "Masala Chai", beverages, "40.00", "VEG", "AVAILABLE");
        saveItem("BV-002", "Fresh Lime Soda", beverages, "70.00", "VEGAN", "AVAILABLE");

        DiningTable t1 = saveTable(1, 2, "Indoor", "ACTIVE");
        DiningTable t2 = saveTable(2, 4, "Indoor", "ACTIVE");
        DiningTable t3 = saveTable(3, 4, "Window", "ACTIVE");
        DiningTable t4 = saveTable(4, 6, "Patio", "ACTIVE");
        DiningTable t5 = saveTable(5, 8, "Private", "ACTIVE");
        saveTable(6, 4, "Patio", "MAINTENANCE");

        Customer c1 = saveCustomer("Anita Rao", "9876543210", "anita.rao@example.com", "Prefers window seating");
        Customer c2 = saveCustomer("Karthik Iyer", "9123456780", "karthik@example.com", null);
        Customer c3 = saveCustomer("Meera Nair", "9988776655", null, "Vegetarian");
        Customer c4 = saveCustomer("Rahul Shah", "9090909090", "rahul.shah@example.com", "Birthday celebrations");

        LocalDate today = LocalDate.now();
        String datePart = today.format(DateTimeFormatter.BASIC_ISO_DATE);

        saveReservation("RES-" + datePart + "-0001", c1, t1, today, "12:00", "13:30", 2, Reservation.COMPLETED, null);
        saveReservation("RES-" + datePart + "-0002", c2, t2, today, "19:00", "20:30", 4, Reservation.BOOKED, "Quiet corner please");
        saveReservation("RES-" + datePart + "-0003", c3, t4, today, "20:00", "21:30", 5, Reservation.BOOKED, null);
        saveReservation("RES-" + datePart + "-0004", c4, t5, today, "18:00", "19:30", 8, Reservation.CHECKED_IN, "Birthday cake arrangement");
        saveReservation("RES-" + datePart + "-0005", c1, t3, today, "21:00", "22:00", 3, Reservation.CANCELLED, null);
    }

    private MenuCategory saveCategory(String name, String description, boolean active) {
        MenuCategory c = new MenuCategory();
        c.setCategoryName(name);
        c.setDescription(description);
        c.setActive(active);
        return categoryRepository.save(c);
    }

    private void saveItem(String code, String name, MenuCategory category, String price, String diet, String status) {
        MenuItem item = new MenuItem();
        item.setItemCode(code);
        item.setItemName(name);
        item.setCategory(category);
        item.setPrice(new BigDecimal(price));
        item.setDietaryLabel(diet);
        item.setAvailabilityStatus(status);
        itemRepository.save(item);
    }

    private DiningTable saveTable(int number, int capacity, String section, String status) {
        DiningTable t = new DiningTable();
        t.setTableNumber(number);
        t.setSeatingCapacity(capacity);
        t.setSectionName(section);
        t.setTableStatus(status);
        return tableRepository.save(t);
    }

    private Customer saveCustomer(String name, String phone, String email, String notes) {
        Customer c = new Customer();
        c.setCustomerName(name);
        c.setPhone(phone);
        c.setEmail(email);
        c.setNotes(notes);
        return customerRepository.save(c);
    }

    private void saveReservation(String code, Customer customer, DiningTable table, LocalDate date,
                                 String start, String end, int guests, String status, String request) {
        Reservation r = new Reservation();
        r.setReservationCode(code);
        r.setCustomer(customer);
        r.setDiningTable(table);
        r.setReservationDate(date);
        r.setStartTime(LocalTime.parse(start));
        r.setEndTime(LocalTime.parse(end));
        r.setGuestCount(guests);
        r.setStatus(status);
        r.setSpecialRequest(request);
        reservationRepository.save(r);
    }
}
