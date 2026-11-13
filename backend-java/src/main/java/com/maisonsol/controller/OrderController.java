package com.maisonsol.controller;

import com.maisonsol.model.OrderRequest;
import com.maisonsol.model.OrderResponse;
import com.maisonsol.model.Product;
import com.maisonsol.repository.ProductRepository;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/orders")
public class OrderController {
    private static final double FREE_SHIPPING_THRESHOLD = 4500.0;
    private static final double STANDARD_SHIPPING = 299.0;
    private static final double TAX_RATE = 0.12;

    private final ProductRepository productRepository;
    private final AtomicInteger orderSequence = new AtomicInteger(1042);

    public OrderController(ProductRepository productRepository) {
        this.productRepository = productRepository;
    }

    @PostMapping
    public ResponseEntity<OrderResponse> createOrder(@Valid @RequestBody OrderRequest request) {
        List<OrderResponse.ConfirmedItem> confirmedItems = new ArrayList<>();
        double subtotal = 0.0;
        int totalItems = 0;

        for (OrderRequest.OrderLineItem line : request.items()) {
            Product product = productRepository.findById(line.productId()).orElse(null);
            if (product == null) {
                return ResponseEntity.badRequest().build();
            }
            confirmedItems.add(new OrderResponse.ConfirmedItem(
                    product.id() + "__" + line.size(),
                    product,
                    line.size(),
                    line.quantity()
            ));
            subtotal += product.price() * line.quantity();
            totalItems += line.quantity();
        }

        double shipping = subtotal >= FREE_SHIPPING_THRESHOLD ? 0.0 : STANDARD_SHIPPING;
        double tax = Math.round(subtotal * TAX_RATE * 100.0) / 100.0;
        double total = Math.round((subtotal + shipping + tax) * 100.0) / 100.0;
        double toFreeShipping = Math.max(0.0, FREE_SHIPPING_THRESHOLD - subtotal);

        var c = request.customer();
        String fullAddress = String.format("%s, %s %s, %s",
                c.address().trim(), c.city().trim(), c.postalCode().trim(), c.country().trim());

        OrderResponse response = new OrderResponse(
                "NW-" + orderSequence.incrementAndGet(),
                LocalDate.now().format(DateTimeFormatter.ofPattern("MMM d, yyyy")),
                c.fullName().trim(),
                c.email().trim(),
                fullAddress,
                c.paymentMethod(),
                confirmedItems,
                new OrderResponse.OrderSummary(
                        subtotal,
                        shipping,
                        tax,
                        total,
                        totalItems,
                        toFreeShipping,
                        FREE_SHIPPING_THRESHOLD
                ),
                "3–5 business days"
        );
        return ResponseEntity.ok(response);
    }
}
