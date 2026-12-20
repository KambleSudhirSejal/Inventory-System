package com.inventory.demo.DTO;

public record PartnerStockResponse(
        Long stockId,
        Long productId,
        String sku,
        String productName,
        Long partnerId,
        String partnerName,
        Integer quantity
) {}
