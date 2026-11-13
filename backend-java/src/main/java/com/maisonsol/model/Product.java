package com.maisonsol.model;

import java.util.List;

public record Product(
        String id,
        String sku,
        String name,
        String gender,
        String category,
        double price,
        String color,
        String description,
        String fabricDetails,
        String careInstructions,
        String fitNote,
        List<String> images,
        List<String> sizes,
        boolean isNewArrival,
        boolean isFeatured,
        boolean isTrending,
        String tag
) {}
