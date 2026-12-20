package com.inventory.demo.model;

import jakarta.persistence.*;
import lombok.Data;

import java.math.BigDecimal;
import java.time.Instant;

@Data
@Entity
@Table(name="products")
public class Product {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false,unique = true,length = 60)
    private String sku;

    @Column(nullable = false , length = 140)
    private String name;

    @Column(precision = 12 , scale= 2)
    private String category;

    @Column(precision = 12, scale = 2)
    private BigDecimal defaultCostPrice = BigDecimal.ZERO;

    @Column(precision = 12, scale = 2)
    private BigDecimal defaultSellingPrice = BigDecimal.ZERO;



    @Column(nullable = false)
    private Integer lowStockThreshold = 5;

    @Column(nullable = false, updatable = false)
    private Instant createdAt = Instant.now();

}
