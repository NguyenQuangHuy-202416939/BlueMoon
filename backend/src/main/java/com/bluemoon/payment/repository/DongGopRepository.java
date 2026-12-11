package com.bluemoon.payment.repository;

import com.bluemoon.payment.entity.DongGop;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;

public interface DongGopRepository extends JpaRepository<DongGop, Long> {
    List<DongGop> findByMaTT(String maTT);
    List<DongGop> findByMaTTIn(Collection<String> maTTs);
}