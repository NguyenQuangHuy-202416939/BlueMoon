package com.bluemoon.common.security;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;
import org.springframework.http.HttpMethod;


import java.util.List;

@Configuration
public class SecurityConfig {

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http,
                                           JwtService jwtService,
                                           CustomUserDetailsService userDetailsService) throws Exception {
        http
            .csrf(csrf -> csrf.disable())                 // API dùng token, không dùng cookie
            .cors(Customizer.withDefaults())
            .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/auth/login").permitAll()
                .requestMatchers("/api/portal/**").hasRole("CU_DAN")
                .requestMatchers(HttpMethod.GET, "/api/resident-accounts/**")
                    .hasAnyRole("ADMIN", "QUAN_LY_DAN_CU", "TRUONG_BQT")
                .requestMatchers("/api/resident-accounts/**")
                    .hasAnyRole("ADMIN", "QUAN_LY_DAN_CU")
                .requestMatchers("/api/admin/**").hasRole("ADMIN")
                .requestMatchers(HttpMethod.GET, "/api/apartments/**", "/api/residents/**", "/api/temporary-residences/**")
                    .hasAnyRole("QUAN_LY_DAN_CU", "TRUONG_BQT")
                .requestMatchers("/api/apartments/**", "/api/residents/**", "/api/temporary-residences/**")
                    .hasRole("QUAN_LY_DAN_CU")
                .requestMatchers(HttpMethod.GET, "/api/fees/**")
                    .hasAnyRole("KE_TOAN", "TRUONG_BQT")
                .requestMatchers("/api/fees/**")
                    .hasRole("KE_TOAN")
                .requestMatchers(HttpMethod.GET, "/api/payments/**")
                    .hasAnyRole("KE_TOAN", "TRUONG_BQT")
                .requestMatchers("/api/payments/**")
                    .hasRole("KE_TOAN")
                .requestMatchers(HttpMethod.GET, "/api/statistics/**")
                    .hasAnyRole("KE_TOAN", "TRUONG_BQT")
                .requestMatchers("/api/statistics/**")
                    .hasRole("KE_TOAN")
                .anyRequest().authenticated())
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint((req, res, e) ->
                    SecurityErrorWriter.write(res, 401, "Chưa đăng nhập hoặc phiên đã hết hạn"))
                .accessDeniedHandler((req, res, e) ->
                    SecurityErrorWriter.write(res, 403, "Bạn không có quyền thực hiện thao tác này")))
            .addFilterBefore(new JwtAuthFilter(jwtService, userDetailsService),
                    UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(
            @Value("${app.cors.allowed-origin:http://localhost:5173}") String allowedOrigin) {
        CorsConfiguration cfg = new CorsConfiguration();
        cfg.setAllowedOrigins(List.of(allowedOrigin));
        cfg.setAllowedMethods(List.of("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"));
        cfg.setAllowedHeaders(List.of("Authorization", "Content-Type"));

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", cfg);
        return source;
    }
}