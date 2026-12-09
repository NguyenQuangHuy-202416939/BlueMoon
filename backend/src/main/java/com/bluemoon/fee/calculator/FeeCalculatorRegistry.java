package com.bluemoon.fee.calculator;

import org.springframework.stereotype.Component;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
public class FeeCalculatorRegistry {
    private final Map<String, FeeCalculator> byCachTinh;

    public FeeCalculatorRegistry(List<FeeCalculator> calculators) {
        this.byCachTinh = calculators.stream()
                .collect(Collectors.toMap(FeeCalculator::cachTinh, Function.identity()));
    }

    /** Chưa có calculator (vd THEO_PHUONG_TIEN ở v1.0) thì trả rỗng, nơi gọi bỏ qua */
    public Optional<FeeCalculator> find(String cachTinh) {
        return Optional.ofNullable(byCachTinh.get(cachTinh));
    }
}