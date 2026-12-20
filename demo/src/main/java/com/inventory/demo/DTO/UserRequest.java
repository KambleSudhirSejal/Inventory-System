package com.inventory.demo.DTO;



import com.inventory.demo.model.UserRole;
import lombok.Data;

@Data
public class UserRequest {

    private String firstName;
    private String lastName;
    private String email;
    private String phoneNo;
    private UserRole role;
    private String password;

    private AddressDTO address;
}

