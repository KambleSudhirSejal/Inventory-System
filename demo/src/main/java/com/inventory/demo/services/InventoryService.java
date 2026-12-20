package com.inventory.demo.services;

import com.inventory.demo.DTO.*;
import com.inventory.demo.model.*;
import com.inventory.demo.repository.*;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Slf4j
@Service
public class InventoryService {

    private final ProductRepository productRepository;
    private final PartnerStockRepository partnerStockRepository;
    private final StockMovementRepository stockMovementRepository;
    private final UserRepository userRepository;

    public InventoryService(
            ProductRepository productRepository,
            PartnerStockRepository partnerStockRepository,
            StockMovementRepository stockMovementRepository,
            UserRepository userRepository
    ) {
        this.productRepository = productRepository;
        this.partnerStockRepository = partnerStockRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.userRepository = userRepository;
    }

    private User getUserByEmail(String email) {
        log.debug("Looking up partner by email={}", email);
        return userRepository.findByEmail(email) // adjust method name if your UserRepository uses findByUsername
                .orElseThrow(() -> {
                    log.warn("Authenticated user not found for email={}", email);
                    return new IllegalArgumentException("Authenticated user not found");
                });
    }

    @Transactional
    public Product createProduct(ProductRequest req) {
        log.debug("createProduct sku={} name={}", req.sku(), req.name());
        productRepository.findBySkuIgnoreCase(req.sku()).ifPresent(p -> {
            log.warn("Duplicate SKU rejected: {}", req.sku());
            throw new IllegalArgumentException("Product SKU already exists: " + req.sku());
        });

        Product p = new Product();
        p.setSku(req.sku().trim());
        p.setName(req.name().trim());
        p.setCategory(req.category());
        p.setDefaultCostPrice(req.defaultCostPrice() != null ? req.defaultCostPrice() : BigDecimal.ZERO);
        p.setDefaultSellingPrice(req.defaultSellingPrice() != null ? req.defaultSellingPrice() : BigDecimal.ZERO);
        p.setLowStockThreshold(req.lowStockThreshold() != null ? req.lowStockThreshold() : 5);
        Product saved = productRepository.save(p);
        log.debug("Saved product id={} sku={}", saved.getId(), saved.getSku());
        return saved;
    }

    public List<Product> getAllProducts() {
        List<Product> products = productRepository.findAll();
        log.debug("Fetched {} products", products.size());
        return products;
    }

    @Transactional
    public StockMovementResponse stockIn(String userEmail, StockInRequest req) {
        log.debug("stockIn start userEmail={} productId={} sku={} qty={} unitPrice={}",
                userEmail, req.productId(), req.sku(), req.quantity(), req.unitPrice());
        if (req.quantity() == null || req.quantity() <= 0) {
            log.warn("stockIn invalid quantity={}", req.quantity());
            throw new IllegalArgumentException("Quantity must be greater than 0");
        }
        if (req.unitPrice() == null || req.unitPrice().compareTo(BigDecimal.ZERO) < 0) {
            log.warn("stockIn invalid unitPrice={}", req.unitPrice());
            throw new IllegalArgumentException("Unit price must be 0 or greater");
        }

        User partner = getUserByEmail(userEmail);
        Product product = resolveOrCreateProductForStockIn(req);

        PartnerStock stock = partnerStockRepository.findByProductAndPartner(product, partner)
                .orElseGet(() -> {
                    log.debug("Creating new PartnerStock record productId={} partnerId={}",
                            product.getId(), partner.getId());
                    PartnerStock ns = new PartnerStock();
                    ns.setProduct(product);
                    ns.setPartner(partner);
                    ns.setQuantity(0);
                    return ns;
                });

        int beforeQty = stock.getQuantity();
        stock.setQuantity(beforeQty + req.quantity());
        partnerStockRepository.save(stock);
        log.debug("stockIn updated PartnerStock id={} beforeQty={} afterQty={}",
                stock.getId(), beforeQty, stock.getQuantity());

        BigDecimal total = req.unitPrice().multiply(BigDecimal.valueOf(req.quantity()));

        StockMovement movement = new StockMovement();
        movement.setType(MovementType.IN);
        movement.setProduct(product);
        movement.setPartner(partner);
        movement.setQuantity(req.quantity());
        movement.setUnitPrice(req.unitPrice());
        movement.setTotalAmount(total);
        movement.setCounterparty(req.supplier());

        StockMovement saved = stockMovementRepository.save(movement);
        log.debug("stockIn saved movement id={} total={}", saved.getId(), total);
        return toMovementResponse(saved);
    }

    @Transactional
    public StockMovementResponse stockOut(String userEmail, StockOutRequest req) {
        log.debug("stockOut start userEmail={} productId={} qty={} unitPrice={}",
                userEmail, req.productId(), req.quantity(), req.unitPrice());
        if (req.quantity() == null || req.quantity() <= 0) {
            log.warn("stockOut invalid quantity={}", req.quantity());
            throw new IllegalArgumentException("Quantity must be greater than 0");
        }
        if (req.unitPrice() == null || req.unitPrice().compareTo(BigDecimal.ZERO) < 0) {
            log.warn("stockOut invalid unitPrice={}", req.unitPrice());
            throw new IllegalArgumentException("Unit price must be 0 or greater");
        }

        User partner = getUserByEmail(userEmail);
        Product product = productRepository.findById(req.productId())
                .orElseThrow(() -> {
                    log.warn("stockOut product not found id={}", req.productId());
                    return new IllegalArgumentException("Product not found");
                });

        PartnerStock stock = partnerStockRepository.findByProductAndPartner(product, partner)
                .orElseThrow(() -> {
                    log.warn("stockOut no stock holding productId={} partnerId={}",
                            product.getId(), partner.getId());
                    return new IllegalArgumentException("You do not hold stock for this product");
                });

        if (stock.getQuantity() < req.quantity()) {
            log.warn("stockOut insufficient stock productId={} partnerId={} available={} requested={}",
                    product.getId(), partner.getId(), stock.getQuantity(), req.quantity());
            throw new IllegalArgumentException(
                    "Insufficient stock. Available: " + stock.getQuantity()
            );
        }

        int beforeQty = stock.getQuantity();
        stock.setQuantity(beforeQty - req.quantity());
        partnerStockRepository.save(stock);
        log.debug("stockOut updated PartnerStock id={} beforeQty={} afterQty={}",
                stock.getId(), beforeQty, stock.getQuantity());

        BigDecimal total = req.unitPrice().multiply(BigDecimal.valueOf(req.quantity()));

        StockMovement movement = new StockMovement();
        movement.setType(MovementType.OUT);
        movement.setProduct(product);
        movement.setPartner(partner);
        movement.setQuantity(-req.quantity());
        movement.setUnitPrice(req.unitPrice());
        movement.setTotalAmount(total);
        movement.setCounterparty(req.customer());

        StockMovement saved = stockMovementRepository.save(movement);
        log.debug("stockOut saved movement id={} total={}", saved.getId(), total);
        return toMovementResponse(saved);
    }

    public List<PartnerStockResponse> getMyStock(String userEmail) {
        User partner = getUserByEmail(userEmail);
        List<PartnerStockResponse> list = partnerStockRepository.findByPartnerId(partner.getId())
                .stream()
                .map(this::toStockResponse)
                .toList();
        log.debug("getMyStock partnerId={} rows={}", partner.getId(), list.size());
        return list;
    }

    public List<PartnerStockResponse> getAllPartnersStock() {
        List<PartnerStockResponse> list = partnerStockRepository.findAllByOrderByProductNameAsc()
                .stream()
                .map(this::toStockResponse)
                .toList();
        log.debug("getAllPartnersStock rows={}", list.size());
        return list;
    }

    public List<StockMovementResponse> getMyMovements(String userEmail, MovementType type) {
        User partner = getUserByEmail(userEmail);
        List<StockMovement> rows = (type == null)
                ? stockMovementRepository.findByPartnerIdOrderByCreatedAtDesc(partner.getId())
                : stockMovementRepository.findByPartnerIdAndTypeOrderByCreatedAtDesc(partner.getId(), type);
        log.debug("getMyMovements partnerId={} type={} rows={}", partner.getId(), type, rows.size());
        return rows.stream().map(this::toMovementResponse).toList();
    }

    public List<StockMovementResponse> getAllPartnersMovements() {
        List<StockMovement> rows = stockMovementRepository.findAllByOrderByCreatedAtDesc();
        log.debug("getAllPartnersMovements rows={}", rows.size());
        return rows.stream().map(this::toMovementResponse).toList();
    }

    private Product resolveOrCreateProductForStockIn(StockInRequest req) {
        if (req.productId() != null) {
            log.debug("Resolving product by id={}", req.productId());
            return productRepository.findById(req.productId())
                    .orElseThrow(() -> {
                        log.warn("Product not found for stockIn id={}", req.productId());
                        return new IllegalArgumentException("Product not found");
                    });
        }
        if (req.sku() == null || req.sku().isBlank() || req.productName() == null || req.productName().isBlank()) {
            log.warn("Missing sku/productName for new product stockIn");
            throw new IllegalArgumentException("Provide productId, or sku + productName to add a new product");
        }
        String trimmedSku = req.sku().trim();
        return productRepository.findBySkuIgnoreCase(trimmedSku)
                .orElseGet(() -> {
                    log.debug("Auto-creating product during stockIn sku={}", trimmedSku);
                    Product p = new Product();
                    p.setSku(trimmedSku);
                    p.setName(req.productName().trim());
                    p.setDefaultCostPrice(req.unitPrice());
                    return productRepository.save(p);
                });
    }

    private PartnerStockResponse toStockResponse(PartnerStock s) {
        String partnerName = (s.getPartner().getFirstName() + " " +
                (s.getPartner().getLastName() != null ? s.getPartner().getLastName() : "")).trim();
        return new PartnerStockResponse(
                s.getId(),
                s.getProduct().getId(),
                s.getProduct().getSku(),
                s.getProduct().getName(),
                s.getPartner().getId(),
                partnerName,
                s.getQuantity()
        );
    }

    private StockMovementResponse toMovementResponse(StockMovement m) {
        String partnerName = (m.getPartner().getFirstName() + " " +
                (m.getPartner().getLastName() != null ? m.getPartner().getLastName() : "")).trim();
        return new StockMovementResponse(
                m.getId(),
                m.getType().name(),
                m.getProduct().getId(),
                m.getProduct().getSku(),
                m.getProduct().getName(),
                m.getPartner().getId(),
                partnerName,
                m.getQuantity(),
                m.getUnitPrice(),
                m.getTotalAmount(),
                m.getCounterparty(),
                m.getCreatedAt().toString()
        );
    }
}