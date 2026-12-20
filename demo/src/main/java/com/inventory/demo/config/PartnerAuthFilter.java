package com.inventory.demo.config;

import com.inventory.demo.repository.UserRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.List;

@Slf4j
@Component
public class PartnerAuthFilter extends OncePerRequestFilter {

    private final UserRepository userRepository;

    public PartnerAuthFilter(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {

        String path = request.getRequestURI();
        String userIdHeader = request.getHeader("X-User-Id");
        if (userIdHeader != null && SecurityContextHolder.getContext().getAuthentication() == null) {
            try {
                Long userId = Long.parseLong(userIdHeader.trim());
                log.debug("PartnerAuthFilter checking X-User-Id={} path={}", userId, path);
                userRepository.findById(userId).ifPresentOrElse(
                        user -> {
                            var auth = new UsernamePasswordAuthenticationToken(
                                    user.getEmail(), // matches InventoryService.getUserByEmail(...)
                                    null,
                                    List.of()
                            );
                            SecurityContextHolder.getContext().setAuthentication(auth);
                            log.debug("PartnerAuthFilter authenticated userId={} email={}",
                                    user.getId(), user.getEmail());
                        },
                        () -> log.warn("PartnerAuthFilter user not found X-User-Id={}", userId)
                );
            } catch (NumberFormatException ex) {
                log.warn("PartnerAuthFilter invalid X-User-Id header='{}' path={}", userIdHeader, path);
                // Invalid header -> stays unauthenticated (401)
            }
        }

        filterChain.doFilter(request, response);
    }
}