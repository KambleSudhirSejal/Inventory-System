package com.inventory.demo.model;

import jakarta.persistence.*;
import lombok.Data;


import java.math.BigDecimal;
import java.time.Instant;

@Data
@Entity
@Table(name = "stock_movements")
public class StockMovement {

    // Getters & Setters
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 10)
    private MovementType type; // IN or OUT

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "partner_id", nullable = false)
    private User partner; // Logged-in user who did IN or OUT

    @Column(nullable = false)
    private Integer quantity; // positive for IN, negative for OUT

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal unitPrice; // purchase price for IN, selling price for OUT

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal totalAmount;

    @Column(length = 160)
    private String counterparty; // Supplier (for IN) or Customer (for OUT)

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

}