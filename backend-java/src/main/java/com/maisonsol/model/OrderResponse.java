package com.maisonsol.model;

import java.util.List;

public record OrderResponse(
        String orderNumber,
        String placedAt,
        String customerName,
        String email,
        String shippingAddress,
        String paymentMethod,
        List<ConfirmedItem> items,
        OrderSummary summary,
        String estimatedDelivery
) {
    public record ConfirmedItem(
            String id,
            Product product,
            String size,
            int quantity
    ) {}

    public record OrderSummary(
            double subtotal,
            double shipping,
            double tax,
            double total,
            int totalItems,
            double amountToFreeShipping,
            double freeShippingThreshold
    ) {}
}
