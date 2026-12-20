package com.inventory.demo.services;

import com.inventory.demo.DTO.*;
import com.inventory.demo.config.JwtService;
import com.inventory.demo.model.Address;
import com.inventory.demo.model.User;
import com.inventory.demo.model.UserRole;
import com.inventory.demo.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    // UserService field:
    private final JwtService jwtService;

    public List<UserResponse> fetchAllUsers() {
        List<UserResponse> users = userRepository.findAll().stream()
                .map(this::mapToUserResponse)
                .collect(Collectors.toList());
        log.debug("fetchAllUsers count={}", users.size());
        return users;
    }

    public Optional<UserResponse> fetchUser(Long id) {
        log.debug("fetchUser id={}", id);
        return userRepository.findById(id)
                .map(this::mapToUserResponse);
    }

    public void addUser(UserRequest userRequest) {
        String email = userRequest.getEmail() != null ? userRequest.getEmail().trim() : "";
        String phoneNo = userRequest.getPhoneNo() != null ? userRequest.getPhoneNo().trim() : "";
        log.debug("addUser start email={} phonePresent={}", email, !phoneNo.isEmpty());

        if (!email.isEmpty() && userRepository.existsByEmail(email)) {
            log.warn("addUser duplicate email={}", email);
            throw new IllegalArgumentException("Email is already registered");
        }
        if (!phoneNo.isEmpty() && userRepository.existsByPhoneNo(phoneNo)) {
            log.warn("addUser duplicate phoneNo={}", phoneNo);
            throw new IllegalArgumentException("Phone number is already registered");
        }

        User user = new User();
        if (user.getRole() == null) {
            user.setRole(UserRole.CUSTOMER);
        }
        updateUserFromRequest(user, userRequest, true);
        User saved = userRepository.save(user);
        log.debug("addUser saved userId={} role={}", saved.getId(), saved.getRole());
    }

    public boolean updateUser(Long id, UserRequest updateUserRequest) {
        log.debug("updateUser id={}", id);
        return userRepository.findById(id)
                .map(existingUser -> {
                    updateUserFromRequest(existingUser, updateUserRequest, false);
                    userRepository.save(existingUser);
                    log.debug("updateUser succeeded id={}", id);
                    return true;
                })
                .orElseGet(() -> {
                    log.warn("updateUser not found id={}", id);
                    return false;
                });
    }

    public Optional<UserResponse> login(LoginRequest loginRequest) {
        if (loginRequest == null || loginRequest.getIdentifier() == null || loginRequest.getPassword() == null) {
            log.warn("login missing identifier or password");
            return Optional.empty();
        }

        String identifier = loginRequest.getIdentifier().trim();
        log.debug("login attempt identifier={}", identifier);

        return userRepository.findByEmailOrPhoneNo(identifier, identifier)
                .filter(user -> {
                    boolean matches = user.getPassword() != null
                            && passwordEncoder.matches(loginRequest.getPassword(), user.getPassword());
                    if (!matches) {
                        log.warn("login password mismatch userId={}", user.getId());
                    }
                    return matches;
                })
                .map(this::mapToUserResponse);
    }

    private void updateUserFromRequest(User user, UserRequest userRequest, boolean requirePassword) {
        user.setFirstName(userRequest.getFirstName() != null ? userRequest.getFirstName().trim() : null);
        user.setLastName(userRequest.getLastName() != null ? userRequest.getLastName().trim() : null);
        user.setEmail(userRequest.getEmail() != null ? userRequest.getEmail().trim() : null);
        user.setPhoneNo(userRequest.getPhoneNo() != null ? userRequest.getPhoneNo().trim() : null);

        if (userRequest.getPassword() != null && !userRequest.getPassword().isBlank()) {
            user.setPassword(passwordEncoder.encode(userRequest.getPassword()));
        } else if (requirePassword) {
            log.warn("Missing required password on user creation");
            throw new IllegalArgumentException("Password is required");
        }

        if (userRequest.getAddress() != null) {
            Address address = user.getAddress() != null ? user.getAddress() : new Address();
            address.setStreet(userRequest.getAddress().getStreet());
            address.setCity(userRequest.getAddress().getCity());
            address.setState(userRequest.getAddress().getState());
            address.setCountry(userRequest.getAddress().getCountry());
            address.setZipCode(userRequest.getAddress().getZipCode());
            user.setAddress(address);
        }
    }

    public UserResponse mapToUserResponse(User user) {
        UserResponse response = new UserResponse();
        response.setId(String.valueOf(user.getId()));
        response.setFirstName(user.getFirstName());
        response.setLastName(user.getLastName());
        response.setEmail(user.getEmail());
        response.setPhoneNo(user.getPhoneNo());
        response.setRole(user.getRole());

        if (user.getAddress() != null) {
            AddressDTO addressDTO = new AddressDTO();
            addressDTO.setStreet(user.getAddress().getStreet());
            addressDTO.setCity(user.getAddress().getCity());
            addressDTO.setState(user.getAddress().getState());
            addressDTO.setCountry(user.getAddress().getCountry());
            addressDTO.setZipCode(user.getAddress().getZipCode());
            response.setAddress(addressDTO);
        }

        return response;
    }

    public Optional<AuthResponse> loginWithToken(LoginRequest loginRequest) {
        if (loginRequest == null || loginRequest.getIdentifier() == null || loginRequest.getPassword() == null) {
            log.warn("loginWithToken missing identifier or password");
            return Optional.empty();
        }

        String identifier = loginRequest.getIdentifier().trim();
        log.debug("loginWithToken attempt identifier={}", identifier);

        return userRepository.findByEmailOrPhoneNo(identifier, identifier)
                .filter(user -> {
                    boolean matches = user.getPassword() != null
                            && passwordEncoder.matches(loginRequest.getPassword(), user.getPassword());
                    if (!matches) {
                        log.warn("loginWithToken password mismatch userId={}", user.getId());
                    }
                    return matches;
                })
                .map(user -> {
                    String token = jwtService.generateToken(user);
                    log.debug("loginWithToken generated JWT for userId={}", user.getId());
                    return new AuthResponse(token, "Bearer", mapToUserResponse(user));
                });
    }
}