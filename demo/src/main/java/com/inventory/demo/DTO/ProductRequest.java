package com.inventory.demo.DTO;
import java.math.BigDecimal;


public record ProductRequest(
        String sku,
        String name,
        String category,
        BigDecimal defaultCostPrice,
        BigDecimal defaultSellingPrice,
        Integer lowStockThreshold
) {}
