package com.springmentor.service;

import com.springmentor.dto.HibernatePracticeResponse;
import com.springmentor.entity.practice.Customer;
import com.springmentor.entity.practice.Product;
import com.springmentor.entity.practice.PurchaseOrder;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.*;

@Service
public class PracticeService {

    @PersistenceContext
    private EntityManager entityManager;

    @Transactional(readOnly = true)
    public HibernatePracticeResponse executeJpql(String jpql) {
        long start = System.currentTimeMillis();
        try {
            List<?> resultList = entityManager.createQuery(jpql).getResultList();
            long time = System.currentTimeMillis() - start;

            List<String> columns = new ArrayList<>();
            List<Map<String, Object>> rows = new ArrayList<>();

            if (resultList == null || resultList.isEmpty()) {
                columns.add("Message");
                rows.add(Map.of("Message", "Query executed successfully. No rows returned."));
                return HibernatePracticeResponse.builder()
                        .success(true)
                        .columns(columns)
                        .rows(rows)
                        .error("")
                        .executionTimeMs(time)
                        .build();
            }

            Object first = resultList.get(0);
            if (first instanceof Object[]) {
                Object[] arr = (Object[]) first;
                for (int i = 0; i < arr.length; i++) {
                    columns.add("Column " + (i + 1));
                }
                for (Object item : resultList) {
                    Object[] rowArr = (Object[]) item;
                    Map<String, Object> row = new LinkedHashMap<>();
                    for (int i = 0; i < rowArr.length; i++) {
                        row.put("Column " + (i + 1), rowArr[i] != null ? rowArr[i] : "null");
                    }
                    rows.add(row);
                }
            } else if (first instanceof Customer) {
                columns.addAll(List.of("ID", "Name", "Email", "City"));
                for (Object item : resultList) {
                    Customer c = (Customer) item;
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("ID", c.getId());
                    row.put("Name", c.getName());
                    row.put("Email", c.getEmail());
                    row.put("City", c.getCity());
                    rows.add(row);
                }
            } else if (first instanceof Product) {
                columns.addAll(List.of("ID", "Name", "Price", "Category"));
                for (Object item : resultList) {
                    Product p = (Product) item;
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("ID", p.getId());
                    row.put("Name", p.getName());
                    row.put("Price", p.getPrice());
                    row.put("Category", p.getCategory());
                    rows.add(row);
                }
            } else if (first instanceof PurchaseOrder) {
                columns.addAll(List.of("ID", "Customer Name", "Order Date", "Amount"));
                for (Object item : resultList) {
                    PurchaseOrder o = (PurchaseOrder) item;
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("ID", o.getId());
                    row.put("Customer Name", o.getCustomer() != null ? o.getCustomer().getName() : "null");
                    row.put("Order Date", o.getOrderDate().toString());
                    row.put("Amount", o.getAmount());
                    rows.add(row);
                }
            } else {
                columns.add("Result");
                for (Object item : resultList) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("Result", item != null ? item : "null");
                    rows.add(row);
                }
            }

            return HibernatePracticeResponse.builder()
                    .success(true)
                    .columns(columns)
                    .rows(rows)
                    .error("")
                    .executionTimeMs(time)
                    .build();
        } catch (Exception e) {
            return HibernatePracticeResponse.builder()
                    .success(false)
                    .error(e.getMessage())
                    .columns(Collections.emptyList())
                    .rows(Collections.emptyList())
                    .executionTimeMs(System.currentTimeMillis() - start)
                    .build();
        }
    }
}
