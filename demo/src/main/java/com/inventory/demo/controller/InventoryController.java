package com.inventory.demo.controller;

import com.inventory.demo.DTO.*;
import com.inventory.demo.model.MovementType;
import com.inventory.demo.model.Product;
import com.inventory.demo.services.InventoryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/inventory")
public class InventoryController {

    private final InventoryService inventoryService;

    // Products
    @PostMapping("/products")
    public ResponseEntity<Product> createProduct(@RequestBody ProductRequest request) {
        log.debug("POST /api/inventory/products request={}", request);
        Product created = inventoryService.createProduct(request);
        log.debug("POST /api/inventory/products created id={}", created.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @GetMapping("/products")
    public ResponseEntity<List<Product>> getProducts() {
        log.debug("GET /api/inventory/products");
        List<Product> products = inventoryService.getAllProducts();
        log.debug("GET /api/inventory/products returned count={}", products.size());
        return ResponseEntity.ok(products);
    }

    // Stock In (POST) -> adds to logged-in user's partner stock
    @PostMapping("/stock-in")
    public ResponseEntity<StockMovementResponse> stockIn(
            Authentication authentication,
            @RequestBody StockInRequest request
    ) {
        String user = authentication != null ? authentication.getName() : "anonymous";
        log.debug("POST /api/inventory/stock-in user={} request={}", user, request);
        StockMovementResponse response = inventoryService.stockIn(authentication.getName(), request);
        log.debug("POST /api/inventory/stock-in completed response={}", response);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Stock Out (POST) -> deducts from logged-in user's partner stock
    @PostMapping("/stock-out")
    public ResponseEntity<StockMovementResponse> stockOut(
            Authentication authentication,
            @RequestBody StockOutRequest request
    ) {
        String user = authentication != null ? authentication.getName() : "anonymous";
        log.debug("POST /api/inventory/stock-out user={} request={}", user, request);
        StockMovementResponse response = inventoryService.stockOut(authentication.getName(), request);
        log.debug("POST /api/inventory/stock-out completed response={}", response);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // Logged-in user's stock & movements
    @GetMapping("/my-stock")
    public ResponseEntity<List<PartnerStockResponse>> myStock(Authentication authentication) {
        String user = authentication != null ? authentication.getName() : "anonymous";
        log.debug("GET /api/inventory/my-stock user={}", user);
        List<PartnerStockResponse> stock = inventoryService.getMyStock(authentication.getName());
        log.debug("GET /api/inventory/my-stock user={} count={}", user, stock.size());
        return ResponseEntity.ok(stock);
    }

    @GetMapping("/my-movements")
    public ResponseEntity<List<StockMovementResponse>> myMovements(
            Authentication authentication,
            @RequestParam(required = false) MovementType type
    ) {
        String user = authentication != null ? authentication.getName() : "anonymous";
        log.debug("GET /api/inventory/my-movements user={} type={}", user, type);
        List<StockMovementResponse> movements = inventoryService.getMyMovements(authentication.getName(), type);
        log.debug("GET /api/inventory/my-movements user={} type={} count={}", user, type, movements.size());
        return ResponseEntity.ok(movements);
    }

    // All 3 partners' combined stock & movements
    @GetMapping("/partners/stock")
    public ResponseEntity<List<PartnerStockResponse>> allPartnersStock() {
        log.debug("GET /api/inventory/partners/stock");
        List<PartnerStockResponse> stock = inventoryService.getAllPartnersStock();
        log.debug("GET /api/inventory/partners/stock count={}", stock.size());
        return ResponseEntity.ok(stock);
    }

    @GetMapping("/partners/movements")
    public ResponseEntity<List<StockMovementResponse>> allPartnersMovements() {
        log.debug("GET /api/inventory/partners/movements");
        List<StockMovementResponse> movements = inventoryService.getAllPartnersMovements();
        log.debug("GET /api/inventory/partners/movements count={}", movements.size());
        return ResponseEntity.ok(movements);
    }
}