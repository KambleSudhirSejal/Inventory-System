package com.inventory.demo.DTO;

import java.math.BigDecimal;

public record StockInRequest(
        Long productId,          // optional if sending new product details
        String sku,              // used if creating product on the fly
        String productName,      // used if creating product on the fly
        Integer quantity,
        BigDecimal unitPrice,    // purchase price / unit
        String supplier
) {}
