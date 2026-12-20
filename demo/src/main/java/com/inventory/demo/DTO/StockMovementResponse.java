package com.inventory.demo.DTO;

import java.math.BigDecimal;

public record StockMovementResponse(
        Long id,
        String type,
        Long productId,
        String sku,
        String productName,
        Long partnerId,
        String partnerName,
        Integer quantity,
        BigDecimal unitPrice,
        BigDecimal totalAmount,
        String counterparty,
        String createdAt
) {}
