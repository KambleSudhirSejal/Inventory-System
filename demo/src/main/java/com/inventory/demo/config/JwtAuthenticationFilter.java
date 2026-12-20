package com.inventory.demo.config;

import com.inventory.demo.model.User;
import com.inventory.demo.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Slf4j
@Component
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final UserRepository userRepository;

    public JwtAuthenticationFilter(JwtService jwtService, UserRepository userRepository) {
        this.jwtService = jwtService;
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String path = request.getRequestURI();
        String authHeader = request.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            log.debug("JWT filter skipped (no Bearer token) path={}", path);
            filterChain.doFilter(request, response);
            return;
        }

        String token = authHeader.substring(7).trim();
        try {
            String email = jwtService.extractEmail(token);
            log.debug("JWT extracted subject email={} path={}", email, path);
            if (email != null && SecurityContextHolder.getContext().getAuthentication() == null) {
                userRepository.findByEmail(email).ifPresentOrElse(
                        user -> {
                            if (jwtService.isTokenValid(token, user.getEmail())) {
                                setAuthentication(user);
                                log.debug("JWT authenticated userId={} email={} path={}",
                                        user.getId(), user.getEmail(), path);
                            } else {
                                log.warn("JWT validation failed for email={} path={}", email, path);
                            }
                        },
                        () -> log.warn("JWT subject user not found in DB email={} path={}", email, path)
                );
            }
        } catch (Exception ex) {
            log.warn("JWT parsing/validation error path={}: {}", path, ex.getMessage());
            // Invalid/expired token -> leave SecurityContext empty (401 on protected routes)
            SecurityContextHolder.clearContext();
        }

        filterChain.doFilter(request, response);
    }

    private void setAuthentication(User user) {
        String roleName = user.getRole() != null ? user.getRole().name() : "CUSTOMER";
        List<SimpleGrantedAuthority> authorities = List.of(
                new SimpleGrantedAuthority("ROLE_" + roleName)
        );
        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(user.getEmail(), null, authorities);
        SecurityContextHolder.getContext().setAuthentication(auth);
    }
}