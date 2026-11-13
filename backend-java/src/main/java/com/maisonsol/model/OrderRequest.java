package com.maisonsol.model;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public record OrderRequest(
        @Valid CustomerInfo customer,
        @NotEmpty List<OrderLineItem> items
) {
    public record CustomerInfo(
            @NotBlank String fullName,
            @NotBlank @Email String email,
            @NotBlank String phone,
            @NotBlank String address,
            @NotBlank String city,
            @NotBlank String postalCode,
            @NotBlank String country,
            @NotBlank String paymentMethod,
            String cardLastFour
    ) {}

    public record OrderLineItem(
            @NotBlank String productId,
            @NotBlank String size,
            @Min(1) int quantity
    ) {}
}
