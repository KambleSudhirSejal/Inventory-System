package com.inventory.demo.controller;

import com.inventory.demo.DTO.LoginRequest;
import com.inventory.demo.DTO.UserRequest;
import com.inventory.demo.DTO.UserResponse;
import com.inventory.demo.services.UserService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@Slf4j
@CrossOrigin(origins = "*")
@RestController
@RequiredArgsConstructor
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    @GetMapping
    public ResponseEntity<List<UserResponse>> getAllUsers() {
        log.debug("GET /api/users");
        List<UserResponse> users = userService.fetchAllUsers();
        log.debug("GET /api/users returned count={}", users.size());
        return new ResponseEntity<>(users, HttpStatus.OK);
    }

    @GetMapping("/{id}")
    public ResponseEntity<UserResponse> getUser(@PathVariable Long id) {
        log.debug("GET /api/users/{}", id);
        return userService.fetchUser(id)
                .map(user -> {
                    log.debug("GET /api/users/{} found", id);
                    return ResponseEntity.ok(user);
                })
                .orElseGet(() -> {
                    log.debug("GET /api/users/{} not found", id);
                    return ResponseEntity.notFound().build();
                });
    }

    @PostMapping
    public ResponseEntity<String> createUsers(@RequestBody UserRequest userRequest) {
        log.debug("POST /api/users email={}", userRequest.getEmail());
        try {
            userService.addUser(userRequest);
            log.debug("POST /api/users created email={}", userRequest.getEmail());
            return ResponseEntity.ok("user added successfully");
        } catch (IllegalArgumentException ex) {
            log.warn("POST /api/users validation failed: {}", ex.getMessage());
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody LoginRequest loginRequest) {
        log.debug("POST /api/users/login attempt");
        return userService.loginWithToken(loginRequest)
                .<ResponseEntity<?>>map(tokenResponse -> {
                    log.debug("POST /api/users/login succeeded");
                    return ResponseEntity.ok(tokenResponse);
                })
                .orElseGet(() -> {
                    log.warn("POST /api/users/login unauthorized");
                    return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                            .body("Invalid email/phone number or password");
                });
    }

    @PutMapping("/{id}")
    public ResponseEntity<String> editUser(@PathVariable Long id, @RequestBody UserRequest updatedUserRequest) {
        log.debug("PUT /api/users/{}", id);
        try {
            boolean updated = userService.updateUser(id, updatedUserRequest);
            if (updated) {
                log.debug("PUT /api/users/{} updated", id);
                return ResponseEntity.ok("user updated successfully");
            }
            log.debug("PUT /api/users/{} not found", id);
            return ResponseEntity.notFound().build();
        } catch (IllegalArgumentException ex) {
            log.warn("PUT /api/users/{} validation failed: {}", id, ex.getMessage());
            return ResponseEntity.badRequest().body(ex.getMessage());
        }
    }
}