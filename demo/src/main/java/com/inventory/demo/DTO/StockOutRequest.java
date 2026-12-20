package com.inventory.demo.DTO;

import java.math.BigDecimal;

public record StockOutRequest(
        Long productId,
        Integer quantity,
        BigDecimal unitPrice,    // selling price / unit
        String customer
) {}
