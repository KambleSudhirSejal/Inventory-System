package com.inventory.demo.repository;

import com.inventory.demo.model.MovementType;
import com.inventory.demo.model.StockMovement;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface StockMovementRepository extends JpaRepository<StockMovement, Long> {
    List<StockMovement> findByPartnerIdOrderByCreatedAtDesc(Long partnerId);
    List<StockMovement> findByPartnerIdAndTypeOrderByCreatedAtDesc(Long partnerId, MovementType type);
    List<StockMovement> findAllByOrderByCreatedAtDesc();
}