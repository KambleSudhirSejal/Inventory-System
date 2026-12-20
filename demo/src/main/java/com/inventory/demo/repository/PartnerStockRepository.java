package com.inventory.demo.repository;

import com.inventory.demo.model.PartnerStock;
import com.inventory.demo.model.Product;
import com.inventory.demo.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface PartnerStockRepository extends JpaRepository<PartnerStock , Long> {

    Optional<PartnerStock> findByProductAndPartner(Product product, User partner);
    List<PartnerStock> findByPartnerId(Long partnerId);
    List<PartnerStock> findAllByOrderByProductNameAsc();
}
