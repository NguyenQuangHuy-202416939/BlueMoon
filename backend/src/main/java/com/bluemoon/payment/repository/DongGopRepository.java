package com.bluemoon.payment.repository;

import com.bluemoon.payment.entity.DongGop;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DongGopRepository extends JpaRepository<DongGop, Long> {
        java.util.List<DongGop> findByMaTT(String maTT);
}