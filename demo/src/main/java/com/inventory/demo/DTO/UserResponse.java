package com.inventory.demo.DTO;




import com.inventory.demo.model.UserRole;
import lombok.Data;

@Data
public class UserResponse {
    private String id ;
    private String firstName;
    private String lastName;
    private String email;
    private String phoneNo;
    private UserRole role;

    private AddressDTO address;

}

