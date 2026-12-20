package com.inventory.demo.DTO;

public record AuthResponse(
        String token,
        String tokenType,
        UserResponse user
) {}